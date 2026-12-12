/**
 * Prospection : cherche l'adresse professionnelle des entreprises sans email, sur leur propre site.
 *
 *   pnpm prospection:emails-sites [--departement 33] [--limite 500] [--avec-ei] [--seulement-ei]
 *
 * Pour chaque entreprise : essaie les adresses de site que son nom laisse deviner (ou son site
 * connu), lit l'accueil, les mentions légales et la page contact, et ne retient un email que si le
 * SIREN de l'entreprise figure sur le site (preuve que c'est bien le sien).
 *
 * Très poli, exprès : robots.txt respecté, 4 pages au plus par site, jamais deux requêtes en même
 * temps sur le même site, pages limitées à 400 Ko. Aucun moteur de recherche n'est interrogé.
 * Entrepreneurs individuels : `--avec-ei` les ajoute, `--seulement-ei` ne traite qu'eux (cœur de cible du propriétaire, 08/12/2026 ; D96 à valider par un juriste).
 *
 * Produit `.prospection/emails-sites.jsonl` (une ligne par entreprise essayée, reprise possible).
 * Fichiers locaux seulement.
 */
import { appendFileSync, createReadStream, existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import {
  NOM_ROBOT,
  domainesCandidats,
  emailsDansPage,
  liensUtiles,
  robotsAutorise,
  sirenDansPage,
  type EntrepriseListe,
} from '@ph/core/prospection';

const ENTREPRISES = '.prospection/entreprises.jsonl';
const VERIFICATIONS = [
  '.prospection/verification-rge.jsonl',
  '.prospection/verification-emails.jsonl',
  '.prospection/verification-tous.jsonl',
];
const SORTIE = '.prospection/emails-sites.jsonl';
const EN_PARALLELE = 8;
const DELAI_MS = 8_000;
const TAILLE_MAX = 400_000;

const arg = (nom: string) => {
  const i = process.argv.indexOf(`--${nom}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const DEPARTEMENT = arg('departement');
const LIMITE = Number(arg('limite') ?? Infinity);
// Une connexion qui se ferme mal (bogue connu de la bibliothèque réseau de Node) ne doit pas arrêter toute la recherche : on l'ignore, la fiche sera simplement comptée « sans résultat ».
process.on('uncaughtException', (e) => {
  if ((e as { code?: string }).code === 'ERR_ASSERTION') return;
  console.error(e);
  process.exit(1);
});
const SEULEMENT_EI = process.argv.includes('--seulement-ei');
const AVEC_EI = process.argv.includes('--avec-ei') || SEULEMENT_EI;

type Issue = 'trouve' | 'site_sans_email' | 'aucun_site';
interface Ligne {
  siret: string;
  issue: Issue;
  site?: string;
  email?: string;
  autres?: string[];
}

async function lire(url: string): Promise<{ html: string; url: string } | null> {
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': `${NOM_ROBOT}/1.0`, Accept: 'text/html,text/plain' },
      signal: AbortSignal.timeout(DELAI_MS),
      redirect: 'follow',
    });
    if (!r.ok || !r.body || !/text\/(html|plain)/.test(r.headers.get('content-type') ?? '')) {
      // Réponse non lue : la fermer, sinon elle reste en mémoire.
      await r.body?.cancel().catch(() => undefined);
      return null;
    }
    // Lecture bornée : jamais plus de `TAILLE_MAX` octets, quelle que soit la taille de la page.
    const lecteur = r.body.getReader();
    const morceaux: Uint8Array[] = [];
    let recu = 0;
    while (recu < TAILLE_MAX) {
      const { done, value } = await lecteur.read();
      if (done) break;
      morceaux.push(value);
      recu += value.length;
    }
    await lecteur.cancel().catch(() => undefined);
    return { html: Buffer.concat(morceaux).toString('utf8'), url: r.url };
  } catch {
    return null;
  }
}

/** Un site : accueil, puis mentions légales et contact. `null` si ce n'est pas celui de l'entreprise. */
async function explorer(
  depart: string,
  siren: string,
): Promise<{ site: string; emails: string[] } | null> {
  const accueil = await lire(depart);
  if (!accueil) return null;
  const base = new URL(accueil.url);
  const robots = (await lire(`${base.origin}/robots.txt`))?.html ?? '';
  // Une page d'erreur servie à la place de robots.txt n'est pas une interdiction.
  const regles = /<html/i.test(robots) ? '' : robots;
  if (!robotsAutorise(regles, base.pathname)) return null;
  const pages = [accueil.html];
  const liens = liensUtiles(accueil.html, accueil.url);
  if (!liens.some((l) => /mention|legal/i.test(l)))
    liens.unshift(`${base.origin}/mentions-legales`);
  for (const lien of liens.slice(0, 2)) {
    if (!robotsAutorise(regles, new URL(lien).pathname)) continue;
    const p = await lire(lien);
    if (p && new URL(p.url).host === base.host) pages.push(p.html);
  }
  if (!pages.some((p) => sirenDansPage(p, siren))) return null;
  const emails = [...new Set(pages.flatMap((p) => emailsDansPage(p, base.host)))];
  return { site: base.origin, emails: emailsDansPage(emails.join(' '), base.host) };
}

type AChercher = Pick<EntrepriseListe, 'siret' | 'siren' | 'nom' | 'siteWeb'>;

async function chercher(e: AChercher): Promise<Ligne> {
  const departs = e.siteWeb ? [e.siteWeb] : domainesCandidats(e.nom).map((d) => `https://${d}/`);
  let site: string | undefined;
  for (const depart of departs) {
    const r = await explorer(depart, e.siren);
    if (!r) continue;
    site = r.site;
    if (r.emails.length > 0) {
      const [email, ...autres] = r.emails;
      return {
        siret: e.siret,
        issue: 'trouve',
        site,
        email: email!,
        ...(autres.length > 0 ? { autres: autres.slice(0, 3) } : {}),
      };
    }
  }
  return site
    ? { siret: e.siret, issue: 'site_sans_email', site }
    : { siret: e.siret, issue: 'aucun_site' };
}

async function main(): Promise<void> {
  const faits = new Set(
    existsSync(SORTIE)
      ? readFileSync(SORTIE, 'utf8')
          .split('\n')
          .filter(Boolean)
          .map((l) => (JSON.parse(l) as Ligne).siret)
      : [],
  );
  // Fermées ou opposées à la prospection : inutile d'aller chercher leur adresse.
  const ecartees = new Set<string>();
  for (const f of VERIFICATIONS.filter((x) => existsSync(x))) {
    for await (const l of createInterface({ input: createReadStream(f, 'utf8') })) {
      if (!l) continue;
      const v = JSON.parse(l) as { siret: string; verdict: string };
      if (v.verdict !== 'contactable') ecartees.add(v.siret);
    }
  }
  const aFaire: AChercher[] = [];
  const sirens = new Set<string>();
  for await (const l of createInterface({ input: createReadStream(ENTREPRISES, 'utf8') })) {
    if (!l || aFaire.length >= LIMITE) continue;
    const e = JSON.parse(l) as EntrepriseListe;
    if (
      (DEPARTEMENT && e.departement !== DEPARTEMENT) ||
      e.email ||
      faits.has(e.siret) ||
      ecartees.has(e.siret)
    )
      continue;
    if (e.entrepreneurIndividuel && !AVEC_EI) continue;
    // Passe dédiée aux entrepreneurs individuels, lancée à côté de la passe des sociétés.
    if (SEULEMENT_EI && !e.entrepreneurIndividuel) continue;
    // Un seul établissement par entreprise : même nom, même site.
    if (sirens.has(e.siren)) continue;
    sirens.add(e.siren);
    // Le strict nécessaire : un demi-million d'entreprises tiennent ainsi en mémoire.
    aFaire.push({
      siret: e.siret,
      siren: e.siren,
      nom: e.nom,
      ...(e.siteWeb ? { siteWeb: e.siteWeb } : {}),
    });
  }
  console.log(`${aFaire.length} entreprises à chercher (${DEPARTEMENT ?? 'France entière'})`);
  const bilan: Record<Issue, number> = { trouve: 0, site_sans_email: 0, aucun_site: 0 };
  let i = 0;
  const debut = Date.now();
  await Promise.all(
    Array.from({ length: EN_PARALLELE }, async () => {
      while (i < aFaire.length) {
        const e = aFaire[i]!;
        i += 1;
        const ligne = await chercher(e);
        bilan[ligne.issue] += 1;
        appendFileSync(SORTIE, `${JSON.stringify(ligne)}\n`);
        if (i % 5000 === 0)
          console.log(
            `  ${i}/${aFaire.length}`,
            bilan,
            `${Math.round((Date.now() - debut) / 1000)} s`,
          );
      }
    }),
  );
  console.log('Terminé', bilan);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
