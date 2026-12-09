import { timingSafeEqual } from 'node:crypto';

/**
 * Serveur d'envoi de la prospection (D97, PROSPECTION §6 bis) : logique pure, testée. Le site
 * envoie `POST /envoyer` ; chaque email a un identifiant, repris dans son adresse de retour
 * (`rebond+{id}@domaine`) et dans l'en-tête `X-Envoi-Id`, pour relier rebonds et plaintes à l'envoi.
 */

export interface Demande {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  headers?: Record<string, string>;
}

const ADRESSE = /^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z]{2,}$/i;
const SANS_SAUT = (s: string) => !/[\r\n]/.test(s);
/** En-têtes que le site ne peut pas imposer : le serveur les écrit lui-même. */
const INTERDITS = new Set([
  'from',
  'to',
  'cc',
  'bcc',
  'subject',
  'reply-to',
  'sender',
  'return-path',
  'message-id',
  'dkim-signature',
  'x-envoi-id',
]);

const adresseNue = (s: string) => /<([^<>]+)>\s*$/.exec(s)?.[1] ?? s.trim();

export function validerDemande(
  brut: unknown,
): { ok: true; demande: Demande } | { ok: false; erreur: string } {
  if (!brut || typeof brut !== 'object') return { ok: false, erreur: 'corps invalide' };
  const d = brut as Record<string, unknown>;
  for (const champ of ['from', 'to', 'subject', 'html', 'text'] as const)
    if (typeof d[champ] !== 'string' || (d[champ] as string).length === 0)
      return { ok: false, erreur: `champ ${champ} manquant` };
  const demande = d as unknown as Demande;
  for (const champ of ['from', 'to', 'subject'] as const)
    if (!SANS_SAUT(demande[champ])) return { ok: false, erreur: `champ ${champ} invalide` };
  if (!ADRESSE.test(adresseNue(demande.from))) return { ok: false, erreur: 'expéditeur invalide' };
  if (!ADRESSE.test(demande.to)) return { ok: false, erreur: 'destinataire invalide' };
  if (demande.replyTo !== undefined) {
    if (typeof demande.replyTo !== 'string' || !ADRESSE.test(adresseNue(demande.replyTo)))
      return { ok: false, erreur: 'adresse de réponse invalide' };
  }
  if (demande.headers !== undefined) {
    if (!demande.headers || typeof demande.headers !== 'object')
      return { ok: false, erreur: 'en-têtes invalides' };
    for (const [nom, valeur] of Object.entries(demande.headers)) {
      if (
        !/^[A-Za-z0-9-]+$/.test(nom) ||
        INTERDITS.has(nom.toLowerCase()) ||
        typeof valeur !== 'string' ||
        !SANS_SAUT(valeur)
      )
        return { ok: false, erreur: `en-tête ${nom} refusé` };
    }
  }
  return { ok: true, demande };
}

/** `Nom <a@b.fr>` → `b.fr` ; `null` sans adresse. */
export function domaineExpediteur(from: string): string | null {
  const a = adresseNue(from);
  const i = a.lastIndexOf('@');
  return i > 0 ? a.slice(i + 1).toLowerCase() : null;
}

export const adresseRetour = (id: string, domaine: string) => `rebond+${id}@${domaine}`;

/** En-tête `Authorization: Bearer …` comparé en temps constant ; un jeton vide n'ouvre rien. */
export function jetonValide(entete: string | null | undefined, jeton: string): boolean {
  if (!jeton || !entete?.startsWith('Bearer ')) return false;
  const a = Buffer.from(entete.slice(7));
  const b = Buffer.from(jeton);
  return a.length === b.length && timingSafeEqual(a, b);
}

const ID = /^[a-f0-9]{6,64}$/;

/**
 * Message reçu sur l'adresse de retour : avis de non-remise définitif (`Action: failed`) → rebond ;
 * rapport de signalement (`Feedback-Type: abuse`) → plainte. Le reste (retard, réponse
 * automatique) est ignoré. `extension` = partie après `+` de l'adresse (variable EXTENSION de
 * Postfix) ; pour une plainte, l'identifiant vient de l'en-tête `X-Envoi-Id` du message d'origine.
 */
export function analyserRetour(
  texte: string,
  extension: string | undefined,
): { id: string; type: 'rebond' | 'plainte' } | null {
  if (/^feedback-type:\s*abuse/im.test(texte)) {
    const id = /^x-envoi-id:\s*([a-f0-9]+)/im.exec(texte)?.[1];
    return id && ID.test(id) ? { id, type: 'plainte' } : null;
  }
  if (!/^action:\s*failed/im.test(texte)) return null;
  return extension && ID.test(extension) ? { id: extension, type: 'rebond' } : null;
}
