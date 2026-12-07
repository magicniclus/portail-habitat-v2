import { FieldValue, Timestamp } from 'firebase-admin/firestore';

/**
 * Rang d'attente du premier contact, rangé dans `aContacterLe` : une date très ancienne (avant
 * 2020) qui classe les fiches les plus complètes d'abord. Une vraie date = relance à échéance.
 */
export const rangPremierContact = (priorite: number) => Timestamp.fromMillis(priorite * 1000);

/**
 * Compteurs du tableau de bord, par département et par métier principal, à fusionner dans
 * `prospectionStats/total` (`set(…, { merge: true })`) : un seul document, aucune requête de comptage.
 */
export function repartition(
  champ: 'importees' | 'contactees' | 'validees',
  entreprises: readonly { departement?: unknown; metierPrincipal?: unknown }[],
) {
  const parDepartement: Record<string, number> = {};
  const parMetier: Record<string, number> = {};
  for (const e of entreprises) {
    if (typeof e.departement === 'string')
      parDepartement[e.departement] = (parDepartement[e.departement] ?? 0) + 1;
    if (typeof e.metierPrincipal === 'string')
      parMetier[e.metierPrincipal] = (parMetier[e.metierPrincipal] ?? 0) + 1;
  }
  const increments = (o: Record<string, number>) =>
    Object.fromEntries(
      Object.entries(o).map(([k, n]) => [k, { [champ]: FieldValue.increment(n) }]),
    );
  return {
    [champ]: FieldValue.increment(entreprises.length),
    parDepartement: increments(parDepartement),
    parMetier: increments(parMetier),
  };
}
