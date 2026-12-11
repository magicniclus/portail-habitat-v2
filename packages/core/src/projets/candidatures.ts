/**
 * Candidatures sur les projets (décision du propriétaire du 10/12/2026, remplace les propositions
 * de devis de D95) : l'artisan présente sa fiche, avec s'il le veut un mot pour le client.
 * Gratuit, 0 % de commission. 5 fiches au plus par lot (un lot = un métier du projet) ;
 * aucune distinction entre formules gratuite et payantes : les fiches sont montrées par ordre d'arrivée.
 */

export const LIMITE_FICHES_LOT = 5;
export const MESSAGE_CANDIDATURE_MAX = 300;
export const AIDE_MESSAGE_CANDIDATURE =
  'Ex. : 15 ans d’expérience en pompes à chaleur, certifié RGE, disponible pour une visite cette semaine.';
const REFUS_COORDONNEES =
  'Le client vous contactera via votre fiche, inutile d’ajouter vos coordonnées.';

export const STATUTS_CANDIDATURE = ['presentee', 'vue', 'contacte', 'retiree'] as const;
export type StatutCandidature = (typeof STATUTS_CANDIDATURE)[number];
export const LIBELLES_CANDIDATURE: Record<StatutCandidature, string> = {
  presentee: 'Proposé au client',
  vue: 'Vue par le client',
  contacte: 'Le client vous a contacté',
  retiree: 'Retirée',
};

type ProjetLots = { metier: string; metiersSecondaires?: readonly string[] };

/** Un lot par métier du projet, le principal d'abord, sans doublon. */
export const lotsDuProjet = (p: ProjetLots): string[] => [
  ...new Set([p.metier, ...(p.metiersSecondaires ?? [])]),
];

/** Lots du projet qui correspondent aux métiers de l'artisan. */
export const lotsPourArtisan = (p: ProjetLots, metiers: readonly string[]): string[] =>
  lotsDuProjet(p).filter((l) => metiers.includes(l));

export interface EtatLot {
  lot: string;
  presentees: number;
  limite: number;
  complet: boolean;
}

/** Fiches présentées par lot (`fichesParLot` du projet) et lots complets. */
export function etatLots(p: ProjetLots, fichesParLot: Record<string, number> = {}): EtatLot[] {
  return lotsDuProjet(p).map((lot) => {
    const presentees = fichesParLot[lot] ?? 0;
    return { lot, presentees, limite: LIMITE_FICHES_LOT, complet: presentees >= LIMITE_FICHES_LOT };
  });
}

/** Tous les lots sont complets : le projet ne reçoit plus de candidature. */
export const projetComplet = (p: ProjetLots, fichesParLot: Record<string, number> = {}) =>
  etatLots(p, fichesParLot).every((l) => l.complet);

/**
 * Lots retenus pour une candidature : ceux demandés, du projet et des métiers de l'artisan ; un
 * lot complet est refusé (et signalé). Sans lot accepté, la candidature n'est pas enregistrée.
 */
export function repartirLots(
  p: ProjetLots,
  demandes: readonly string[],
  metiersArtisan: readonly string[],
  fichesParLot: Record<string, number> = {},
): { acceptes: string[]; complets: string[] } {
  const possibles = lotsPourArtisan(p, metiersArtisan).filter((l) => demandes.includes(l));
  const acceptes: string[] = [];
  const complets: string[] = [];
  for (const l of possibles)
    ((fichesParLot[l] ?? 0) >= LIMITE_FICHES_LOT ? complets : acceptes).push(l);
  return { acceptes, complets };
}

const TELEPHONE = /(?:\+33|0033|\b0)\s*[1-9](?:[\s.-]*\d{2}){4}\b/;
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const LIEN =
  /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]{2,}\.(?:fr|com|net|org|eu|info|pro|biz|io|co)\b/i;

/** `null` si le message est accepté ; sinon la raison, à afficher sous le champ. */
export function verifierMessageCandidature(texte: string): string | null {
  const t = texte.trim();
  if (t.length > MESSAGE_CANDIDATURE_MAX) return `${MESSAGE_CANDIDATURE_MAX} caractères au plus.`;
  if (TELEPHONE.test(t) || EMAIL.test(t) || LIEN.test(t)) return REFUS_COORDONNEES;
  return null;
}

/**
 * Ordre présenté au client : par ordre d'arrivée seulement. Aucune distinction entre les formules
 * gratuite et payantes (décision du propriétaire du 11/12/2026).
 */
export function ordreCandidatures<T extends { presenteeLe: number }>(liste: readonly T[]): T[] {
  return [...liste].sort((a, b) => a.presenteeLe - b.presenteeLe);
}
