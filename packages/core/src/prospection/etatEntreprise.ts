/** État d'une entreprise de la liste de prospection, lisible dans l'admin. */
export type EtatEntreprise =
  'revendiquee' | 'retiree' | 'en_sequence' | 'terminee' | 'a_contacter' | 'non_contactable';

export const LIBELLES_ETAT_ENTREPRISE: Record<EtatEntreprise, string> = {
  revendiquee: 'Fiche reprise',
  retiree: 'Fiche retirée',
  en_sequence: 'En séquence',
  terminee: 'Séquence terminée',
  a_contacter: 'À contacter',
  non_contactable: 'Non contactable',
};

export const ETATS_ENTREPRISE = Object.keys(LIBELLES_ETAT_ENTREPRISE) as EtatEntreprise[];

/** Avant cette date, `aContacterLe` est un rang d'attente et non une échéance (voir `rang.ts`). */
const DEBUT_ECHEANCES = Date.UTC(2020, 0, 1);

export function etatEntreprise(e: {
  artisanId?: unknown;
  retrait?: unknown;
  contact?: unknown;
  sequence?: unknown;
  aContacterLe?: number | undefined;
}): EtatEntreprise {
  if (e.retrait) return 'retiree';
  if (e.artisanId) return 'revendiquee';
  if (e.contact !== 'contactable') return 'non_contactable';
  if (!e.sequence) return 'a_contacter';
  return e.aContacterLe !== undefined && e.aContacterLe >= DEBUT_ECHEANCES
    ? 'en_sequence'
    : 'terminee';
}

export const lireEtat = (brut: string | string[] | undefined): EtatEntreprise | undefined => {
  const v = Array.isArray(brut) ? brut[0] : brut;
  return ETATS_ENTREPRISE.find((x) => x === v);
};
