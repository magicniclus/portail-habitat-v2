/** Cible de la prospection : départements et métiers. Vide = toute la France, tous les métiers. */
export type CibleProspection = {
  departements: readonly string[];
  metiers: readonly string[];
};

export const CIBLE_TOUTE_LA_FRANCE: CibleProspection = { departements: [], metiers: [] };

export const cibleVide = (c: CibleProspection | undefined): boolean =>
  !c || (c.departements.length === 0 && c.metiers.length === 0);

/**
 * Une entreprise est dans la cible si son département est dans la liste (liste vide = tous)
 * ET si l'un de ses métiers est dans la liste (liste vide = tous).
 */
export function dansCible(
  cible: CibleProspection | undefined,
  e: { departement?: string | undefined; metiers?: readonly string[] | undefined },
): boolean {
  if (cibleVide(cible)) return true;
  const c = cible!;
  if (c.departements.length > 0 && !(e.departement && c.departements.includes(e.departement)))
    return false;
  if (c.metiers.length > 0 && !(e.metiers ?? []).some((m) => c.metiers.includes(m))) return false;
  return true;
}

/** « 69, 01, 2a » → ['69', '01', '2A'] ; refuse ce qui n'est pas un département. */
export function lireDepartements(
  texte: string,
): { ok: true; departements: string[] } | { ok: false; message: string } {
  const morceaux = texte
    .split(/[\s,;]+/)
    .map((x) => x.trim().toUpperCase())
    .filter(Boolean);
  const faux = morceaux.find((x) => !/^(\d{2,3}|2[AB])$/.test(x));
  if (faux) return { ok: false, message: `« ${faux} » n’est pas un numéro de département.` };
  return { ok: true, departements: [...new Set(morceaux)] };
}
