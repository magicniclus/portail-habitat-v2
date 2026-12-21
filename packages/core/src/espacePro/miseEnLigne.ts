/** Mise en ligne de la fiche (COMPTES §3 « Mise en ligne dans l'annuaire ») et pièces envoyées. */

export type StatutDocument = 'en_attente' | 'valide' | 'refuse' | 'expire';

/** Statut du document le plus récent de chaque type. */
export function derniersStatutsDocuments(
  documents: readonly { type: string; statut: StatutDocument; le: number }[],
): Partial<Record<string, StatutDocument>> {
  const r: Partial<Record<string, { statut: StatutDocument; le: number }>> = {};
  for (const d of documents) if (!r[d.type] || r[d.type]!.le < d.le) r[d.type] = d;
  return Object.fromEntries(Object.entries(r).map(([t, d]) => [t, d!.statut]));
}

/** Statuts de la vérification de l'entreprise (`artisans/{id}.verification.statut`). */
export type StatutVerification = 'a_faire' | 'en_cours' | 'verifie' | 'refuse' | 'expire';

interface EtatMiseEnLigne {
  /** SIREN trouvé au répertoire à l'inscription, ou vérifié par un modérateur (`sirenReconnu`). */
  sirenReconnu: boolean;
  verification: StatutVerification;
  statut: string;
  horsLigneVolontaire: boolean;
  /** Masquée faute de vérification dans les 7 jours (D105) ; levée par la vérification. */
  masqueeVerification?: boolean;
}

/** Ce que l'artisan ne peut pas lever lui-même : SIREN reconnu, ni refusé ni expiré, entreprise active. */
function sirenEnRegle(a: EtatMiseEnLigne): boolean {
  return (
    a.sirenReconnu &&
    a.verification !== 'refuse' &&
    a.verification !== 'expire' &&
    a.statut === 'actif' &&
    (!a.masqueeVerification || a.verification === 'verifie')
  );
}

/** Délai laissé après l'inscription pour faire vérifier l'entreprise (D105, 21/12/2026). */
export const DELAI_VERIFICATION_JOURS = 7;
/** Rappel envoyé ce nombre de jours avant la limite. */
const RAPPEL_AVANT_JOURS = 2;
const JOUR = 86_400_000;

/**
 * Geste de la tâche de nuit sur une fiche en délai de vérification (D105) : rappel 2 jours avant la
 * limite, puis fiche masquée si l'entreprise n'est toujours pas vérifiée. Un document envoyé et
 * pas encore contrôlé suspend le masquage : l'attente vient de l'équipe, pas de l'artisan.
 */
export function gesteDelaiVerification(
  a: {
    limiteLe: number;
    verification: StatutVerification;
    statut: string;
    rappelEnvoye: boolean;
    documentsEnAttente: boolean;
  },
  maintenant: number,
): 'rappel' | 'masquer' | null {
  if (a.statut !== 'actif' || a.verification === 'verifie') return null;
  if (a.verification === 'refuse' || a.verification === 'expire') return null;
  if (maintenant >= a.limiteLe) return a.documentsEnAttente ? null : 'masquer';
  if (!a.rappelEnvoye && maintenant >= a.limiteLe - RAPPEL_AVANT_JOURS * JOUR) return 'rappel';
  return null;
}

/**
 * Fiche en ligne (décision du propriétaire, 15/11/2026) : dès que le SIREN est reconnu, sans
 * attendre ni téléphone vérifié, ni attestation décennale, ni complétude ; jamais si le SIREN
 * n'est pas contrôlé, refusé ou expiré, si l'entreprise est suspendue, ou si l'artisan l'a mise
 * hors ligne lui-même (interrupteur « Fiche en ligne »).
 */
export function ficheDoitEtreEnLigne(a: EtatMiseEnLigne): boolean {
  return sirenEnRegle(a) && !a.horsLigneVolontaire;
}

/** Interrupteur « Fiche en ligne » : se rallume dès que le SIREN est en règle, fiche complète ou non. */
export function peutRallumer(a: EtatMiseEnLigne): boolean {
  return sirenEnRegle(a);
}

/**
 * Rattrapage des fiches créées avant le 15/11/2026 (migration 002) : SIREN reconnu déduit de
 * l'historique (inscription : SIREN relu au répertoire ; sinon vérification d'un modérateur), puis
 * remise en ligne si la règle le veut. Ne met jamais une fiche hors ligne ; `null` : rien à faire.
 */
export function rattrapageMiseEnLigne(d: {
  origine?: string;
  statut?: string;
  enLigne?: boolean;
  horsLigneVolontaire?: boolean;
  sirenReconnu?: unknown;
  verification?: { statut?: string };
}): { sirenReconnu: 'repertoire' | 'moderateur'; enLigne?: true } | null {
  if (d.sirenReconnu) return null;
  const verification = (d.verification?.statut ?? 'a_faire') as StatutVerification;
  if (verification === 'refuse' || verification === 'expire') return null;
  const par =
    verification === 'verifie' ? 'moderateur' : d.origine === 'onboarding' ? 'repertoire' : null;
  if (!par) return null;
  const enLigne =
    d.enLigne !== true &&
    ficheDoitEtreEnLigne({
      sirenReconnu: true,
      verification,
      statut: d.statut ?? '',
      horsLigneVolontaire: d.horsLigneVolontaire === true,
    });
  return { sirenReconnu: par, ...(enLigne ? { enLigne: true as const } : {}) };
}

/** Libellés des pièces (TYPES_DOCUMENT) et de leur vérification, pour Ma fiche. */
export const LIBELLES_TYPE_DOCUMENT: Record<string, string> = {
  kbis: 'Extrait Kbis',
  decennale: 'Attestation décennale',
  rc_pro: 'Responsabilité civile professionnelle',
  rge: 'Certificat RGE',
  qualibat: 'Certificat Qualibat',
  piece_identite: "Pièce d'identité du dirigeant",
  urssaf_vigilance: 'Attestation de vigilance URSSAF',
};

export const LIBELLES_STATUT_DOCUMENT: Record<StatutDocument, string> = {
  en_attente: 'En cours de vérification',
  valide: 'Vérifié',
  refuse: 'Refusé',
  expire: 'Expiré',
};
