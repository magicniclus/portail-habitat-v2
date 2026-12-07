/**
 * Rapprochement d'un annuaire sans SIRET (diagnostiqueurs certifiés) avec le répertoire Sirene :
 * même nom (casse, accents, ponctuation et forme juridique ignorés) et même code postal. Deux
 * entreprises différentes du même nom au même endroit : trop incertain, on ne rapproche pas.
 */

const FORMES = /\b(sarl|sas|sasu|eurl|sa|sci|scop|snc|selarl|ei|eirl|ets|societe|ste)\b/g;

export function cleNom(nom: string): string {
  return nom
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\b([a-z])\.(?=[a-z]\b|[a-z]\.)/g, '$1')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(FORMES, ' ')
    .replace(/ /g, '');
}

interface Etablissement {
  siret: string;
  siren: string;
  nom: string;
  codePostal: string;
}

/** Prépare l'index, puis rend le SIRET d'une entreprise d'après ses écritures possibles. */
export function rapprocher(
  etablissements: Iterable<Etablissement>,
): (noms: readonly string[], codePostal: string) => string | null {
  // Clé → premier SIRET vu, ou `null` si deux entreprises (SIREN) différentes la partagent.
  const index = new Map<string, { siret: string; siren: string } | null>();
  for (const e of etablissements) {
    const cle = cleNom(e.nom);
    if (cle.length < 4) continue;
    // Par code postal, et par département (l'annuaire donne parfois l'adresse d'une autre commune).
    for (const k of [`${e.codePostal}|${cle}`, `${e.codePostal.slice(0, 2)}|${cle}`]) {
      const vu = index.get(k);
      if (vu === undefined) index.set(k, { siret: e.siret, siren: e.siren });
      else if (vu && vu.siren !== e.siren) index.set(k, null);
    }
  }
  return (noms, codePostal) => {
    // Le code postal exact d'abord, pour toutes les écritures ; puis le département, où un nom
    // doit être plus long pour compter (un nom court se retrouve vite deux fois).
    for (const [zone, longueur] of [
      [codePostal, 4],
      [codePostal.slice(0, 2), 8],
    ] as const) {
      for (const nom of noms) {
        const cle = cleNom(nom);
        if (cle.length < longueur) continue;
        const vu = index.get(`${zone}|${cle}`);
        if (vu) return vu.siret;
      }
    }
    return null;
  };
}
