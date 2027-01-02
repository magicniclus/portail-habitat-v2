import { departementDe } from '../partenaires';

/** En dessous, le chiffre décevrait plus qu'il ne convaincrait : l'email n'en parle pas. */
export const SEUIL_DEMANDES_SEMAINE = 5;

const EXCLUES = new Set(['spam', 'annulee']);

/**
 * Vraies demandes des 7 derniers jours par département (argument de l'email de prospection,
 * 02/01/2027) : jamais inventé, aucune donnée du client, seulement un nombre par département.
 */
export function compterDemandesParDepartement(
  demandes: readonly { codePostal?: string; statut?: string }[],
): Record<string, number> {
  const comptes: Record<string, number> = {};
  for (const d of demandes) {
    if (!d.codePostal || !/^\d{5}$/.test(d.codePostal)) continue;
    if (d.statut && EXCLUES.has(d.statut)) continue;
    const dep = departementDe(d.codePostal);
    comptes[dep] = (comptes[dep] ?? 0) + 1;
  }
  return comptes;
}

/** Nombre à montrer pour ce département, ou rien sous le seuil. */
export function demandesAMontrer(
  comptes: Readonly<Record<string, number>>,
  departement: string | undefined,
): number | undefined {
  const n = departement ? comptes[departement] : undefined;
  return n !== undefined && n >= SEUIL_DEMANDES_SEMAINE ? n : undefined;
}
