/**
 * Séquence de prospection : un email, puis deux relances, puis plus rien. Les envois partent en
 * semaine aux heures de bureau, par petits lots répartis sur la journée (réputation du domaine).
 */
const J = 86_400_000;

export const ETAPES_PROSPECTION = [
  { modele: 'prospection-fiche', puisJours: 5 },
  { modele: 'prospection-relance-1', puisJours: 7 },
  { modele: 'prospection-relance-2' },
] as const satisfies readonly { modele: string; puisJours?: number }[];

export type ModeleProspection = (typeof ETAPES_PROSPECTION)[number]['modele'];

/** Une étape de séquence : le modèle d'email, et le délai avant l'étape suivante (absent à la dernière). */
export interface EtapeSequence {
  modele: string;
  puisJours?: number;
  /** Condition sur l'email précédent ; non remplie : l'étape est sautée. Absente = toujours. */
  condition?: ConditionEtape;
}

export const CONDITIONS = ['toujours', 'ouvert', 'pas_ouvert', 'clique', 'pas_clique'] as const;
export type ConditionEtape = (typeof CONDITIONS)[number];

export const LIBELLES_CONDITION: Record<ConditionEtape, string> = {
  toujours: 'Toujours',
  ouvert: 'Si l’email précédent a été ouvert',
  pas_ouvert: 'Si l’email précédent n’a pas été ouvert',
  clique: 'Si l’email précédent a été cliqué',
  pas_clique: 'Si l’email précédent n’a pas été cliqué',
};

/** La condition est-elle remplie, au vu de ce qu'a fait l'entreprise de l'email précédent ? */
export function conditionRemplie(
  condition: ConditionEtape | undefined,
  precedent: { ouvert: boolean; clique: boolean },
): boolean {
  switch (condition) {
    case 'ouvert':
      return precedent.ouvert;
    case 'pas_ouvert':
      return !precedent.ouvert;
    case 'clique':
      return precedent.clique;
    case 'pas_clique':
      return !precedent.clique;
    default:
      return true;
  }
}

/** Libellés des modèles d'email utilisables comme étape, pour l'écran des séquences. */
export const LIBELLES_MODELE_PROSPECTION: Record<string, string> = {
  'prospection-fiche': 'Premier email : la fiche de l’entreprise',
  'prospection-relance-1': 'Relance 1',
  'prospection-relance-2': 'Dernière relance',
  'prospection-site': 'Produit : le site internet gratuit',
  'prospection-devis': 'Produit : devis et factures gratuits',
};

/**
 * Séquence « un produit par mois » proposée dans l'admin (à charger, relire, enregistrer) : la fiche
 * gratuite, une relance, puis le site internet gratuit, les devis et factures gratuits, et un dernier
 * message. Le but est l'inscription gratuite ; les offres payantes ne sont jamais vendues avant
 * l'inscription (aucun prix), elles viennent dans les séquences des inscrits.
 */
export const SEQUENCE_PRODUITS: readonly EtapeSequence[] = [
  { modele: 'prospection-fiche', puisJours: 7 },
  { modele: 'prospection-relance-1', puisJours: 30 },
  { modele: 'prospection-site', puisJours: 30 },
  { modele: 'prospection-devis', puisJours: 21 },
  { modele: 'prospection-relance-2' },
];

export const ETAPES_MAX = 6;
export const DELAI_MIN_JOURS = 2;
export const DELAI_MAX_JOURS = 60;

/**
 * Contrôle d'une séquence saisie dans l'admin : de 1 à 6 étapes, modèles existants, un délai de 2 à
 * 60 jours entre deux étapes et aucun après la dernière (rythme prudent pour la réputation).
 */
export function validerSequence(
  etapes: readonly EtapeSequence[],
  modelesConnus: readonly string[],
): { ok: true } | { ok: false; message: string } {
  const non = (message: string) => ({ ok: false as const, message });
  if (etapes.length < 1) return non('Une séquence a au moins une étape.');
  if (etapes.length > ETAPES_MAX) return non(`Une séquence a ${ETAPES_MAX} étapes au plus.`);
  for (const [i, e] of etapes.entries()) {
    if (!modelesConnus.includes(e.modele)) return non(`Étape ${i + 1} : modèle inconnu.`);
    if (e.condition !== undefined) {
      if (!(CONDITIONS as readonly string[]).includes(e.condition))
        return non(`Étape ${i + 1} : condition inconnue.`);
      if (i === 0 && e.condition !== 'toujours')
        return non('La première étape n’a pas d’email précédent : pas de condition.');
    }
    const derniere = i === etapes.length - 1;
    if (derniere && e.puisJours !== undefined) return non('La dernière étape n’a pas de délai.');
    if (!derniere) {
      if (e.puisJours === undefined || !Number.isInteger(e.puisJours))
        return non(`Étape ${i + 1} : indiquez le délai avant la suivante.`);
      if (e.puisJours < DELAI_MIN_JOURS || e.puisJours > DELAI_MAX_JOURS)
        return non(`Étape ${i + 1} : délai de ${DELAI_MIN_JOURS} à ${DELAI_MAX_JOURS} jours.`);
    }
  }
  return { ok: true };
}

/** Email à envoyer à l'étape `etape` (0 = premier contact) et date du suivant ; `null` = fini. */
export function etapeProspection(
  etape: number,
  maintenant: number,
  etapes: readonly EtapeSequence[] = ETAPES_PROSPECTION,
): { modele: string; suivantLe?: number } | null {
  const e = etapes[etape];
  if (!e) return null;
  return {
    modele: e.modele,
    ...(e.puisJours !== undefined ? { suivantLe: maintenant + e.puisJours * J } : {}),
  };
}

const PARIS = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Paris',
  hour: '2-digit',
  weekday: 'short',
  hourCycle: 'h23',
});
const PREMIERE_HEURE = 9;
const DERNIERE_HEURE = 16;

/** Créneau d'envoi (lundi à vendredi, 9 h à 17 h à Paris) et passages horaires restants, celui-ci compris. */
export function creneauEnvoi(maintenant: number): { ouvert: boolean; passagesRestants: number } {
  const p = Object.fromEntries(PARIS.formatToParts(maintenant).map((x) => [x.type, x.value]));
  const heure = Number(p.hour);
  const ouvert =
    !['Sat', 'Sun'].includes(String(p.weekday)) &&
    heure >= PREMIERE_HEURE &&
    heure <= DERNIERE_HEURE;
  return { ouvert, passagesRestants: ouvert ? DERNIERE_HEURE - heure + 1 : 0 };
}

/** Garde-fou d'un passage, quel que soit le plafond du jour. */
const LOT_MAX = 300;

/** Nombre d'emails à mettre en file à ce passage : le reste du jour réparti sur les passages restants. */
export function tailleLot(resteDuJour: number, passagesRestants: number): number {
  if (resteDuJour <= 0 || passagesRestants <= 0) return 0;
  return Math.min(resteDuJour, Math.ceil(resteDuJour / passagesRestants), LOT_MAX);
}
