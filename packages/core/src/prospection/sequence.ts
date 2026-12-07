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

/** Email à envoyer à l'étape `etape` (0 = premier contact) et date du suivant ; `null` = fini. */
export function etapeProspection(
  etape: number,
  maintenant: number,
): { modele: ModeleProspection; suivantLe?: number } | null {
  const e: { modele: ModeleProspection; puisJours?: number } | undefined =
    ETAPES_PROSPECTION[etape];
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
