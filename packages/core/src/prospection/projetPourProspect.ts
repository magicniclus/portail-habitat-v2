/**
 * Vrai projet à montrer dans un email de prospection : un projet à chiffrer publié et encore
 * ouvert (canal « projets », D95), dans le département de l'entreprise et pour l'un de ses
 * métiers. Aucun projet qui corresponde = aucun projet dans l'email : rien n'est jamais inventé.
 */

/** Ce qu'il faut de la vue publique d'un projet (`vuePubliqueProjet`) : aucune donnée du client. */
export interface ProjetProposable {
  numero: number;
  lien: string;
  titre: string;
  lieu: string;
  departement: string;
  /** Métier principal du projet d'abord, puis les métiers secondaires. */
  metiersIds: readonly string[];
  budget: string;
  delai: string;
  ouvert: boolean;
}

/** Ce que l'email affiche. */
export interface ProjetDansEmail {
  numero: number;
  lien: string;
  titre: string;
  lieu: string;
  budget: string;
  delai: string;
}

/** `projets` : du plus récent au plus ancien. `dejaMontres` : numéros déjà envoyés à l'entreprise. */
export function projetPourProspect(
  projets: readonly ProjetProposable[],
  entreprise: { departement: string; metiers: readonly string[] },
  dejaMontres: readonly number[] = [],
): ProjetDansEmail | null {
  const possibles = projets.filter(
    (p) =>
      p.ouvert &&
      p.departement === entreprise.departement &&
      !dejaMontres.includes(p.numero) &&
      p.metiersIds.some((m) => entreprise.metiers.includes(m)),
  );
  const choisi =
    possibles.find((p) => p.metiersIds[0] && entreprise.metiers.includes(p.metiersIds[0])) ??
    possibles[0];
  if (!choisi) return null;
  const { numero, lien, titre, lieu, budget, delai } = choisi;
  return { numero, lien, titre, lieu, budget, delai };
}
