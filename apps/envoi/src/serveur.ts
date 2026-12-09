import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import nodemailer from 'nodemailer';
import { adresseRetour, domaineExpediteur, jetonValide, validerDemande } from './message';
import { configuration } from './configuration';

/**
 * Serveur d'envoi de la prospection (D97). Écoute en local (Caddy le publie en HTTPS) :
 * `POST /envoyer` (jeton du site) signe l'email avec la clé DKIM du domaine expéditeur et le remet
 * à Postfix, qui se charge de la remise, des nouvelles tentatives et des avis de non-remise.
 * Ne garde aucun contenu ; le jeton n'apparaît jamais dans les journaux.
 */
const config = configuration();
const SELECTEUR = 'portail';
const TAILLE_MAX = 2 * 1024 * 1024;

const postfix = nodemailer.createTransport({
  host: '127.0.0.1',
  port: config.portSmtp,
  secure: false,
  ignoreTLS: true,
  pool: true,
  maxConnections: 2,
});

function cleDkim(domaine: string): string | null {
  try {
    return readFileSync(`${config.dossierDkim}/${domaine}.pem`, 'utf8');
  } catch {
    return null;
  }
}

function lireCorps(req: IncomingMessage): Promise<string> {
  return new Promise((ok, ko) => {
    let taille = 0;
    const morceaux: Buffer[] = [];
    req.on('data', (m: Buffer) => {
      taille += m.length;
      if (taille > TAILLE_MAX) {
        ko(new Error('trop gros'));
        req.destroy();
      } else morceaux.push(m);
    });
    req.on('end', () => ok(Buffer.concat(morceaux).toString('utf8')));
    req.on('error', ko);
  });
}

const json = (statut: number, corps: unknown) => ({ statut, corps: JSON.stringify(corps) });

async function traiter(req: IncomingMessage): Promise<{ statut: number; corps: string }> {
  if (req.method === 'GET' && req.url === '/sante') return json(200, { statut: 'ok' });
  if (req.method !== 'POST' || req.url !== '/envoyer') return json(404, { erreur: 'introuvable' });
  if (!jetonValide(req.headers.authorization, config.jeton))
    return json(401, { erreur: 'non autorisé' });
  let brut: unknown;
  try {
    brut = JSON.parse(await lireCorps(req));
  } catch {
    return json(400, { erreur: 'corps illisible' });
  }
  const v = validerDemande(brut);
  if (!v.ok) return json(400, { erreur: v.erreur });
  const d = v.demande;
  const domaine = domaineExpediteur(d.from)!;
  const cle = cleDkim(domaine);
  // Jamais d'email non signé : un domaine sans clé est refusé (le site remet l'email en file).
  if (!cle) return json(422, { erreur: `domaine ${domaine} non configuré sur ce serveur` });
  const id = randomBytes(12).toString('hex');
  await postfix.sendMail({
    from: d.from,
    to: d.to,
    subject: d.subject,
    html: d.html,
    text: d.text,
    ...(d.replyTo ? { replyTo: d.replyTo } : {}),
    messageId: `<${id}@${domaine}>`,
    headers: { ...d.headers, 'X-Envoi-Id': id },
    envelope: { from: adresseRetour(id, domaine), to: d.to },
    dkim: { domainName: domaine, keySelector: SELECTEUR, privateKey: cle },
  });
  console.log(`envoyé ${id} via ${domaine}`);
  return json(200, { id });
}

createServer((req, res) => {
  traiter(req)
    .catch((e: unknown) => {
      console.error('échec', (e as Error).message);
      return json(502, { erreur: 'remise impossible' });
    })
    .then(({ statut, corps }) => {
      res.writeHead(statut, { 'content-type': 'application/json' });
      res.end(corps);
    });
}).listen(config.port, '127.0.0.1', () => {
  console.log(`serveur d'envoi à l'écoute sur 127.0.0.1:${config.port}`);
});
