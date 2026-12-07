import { casseVille, slugifier } from '../format';
import { distanceKm } from '../matching/filtres';
import { ficheEntreprisePublique, type EntreprisePubliable } from './fichePublique';

/**
 * Entreprises non inscrites affichées dans l'annuaire sous les artisans vérifiés : celles du
 * métier recherché, à moins de 50 km de la ville, avec un lien vers leur fiche. C'est par ces
 * listes que les moteurs de recherche découvrent les fiches (une page sans lien entrant est
 * rarement indexée). Aucune coordonnée n'y figure.
 */
export const RAYON_ENTREPRISES_KM = 50;
export const ENTREPRISES_PAR_PAGE = 60;

type Point = { latitude: number; longitude: number };

export interface EntrepriseProche {
  slug: string;
  nom: string;
  commune: string;
  distanceKm: number;
  /** Qualification RGE en cours de validité. */
  rge: boolean;
}

export function entreprisesProches(
  entreprises: readonly (EntreprisePubliable & { geo?: Point })[],
  centre: Point,
  o: { metier: string; limite?: number; aujourdHui?: string },
): EntrepriseProche[] {
  const aujourdHui = o.aujourdHui ?? new Date().toISOString().slice(0, 10);
  return entreprises
    .flatMap((e) => {
      // La position exacte sert au calcul ; seule la distance arrondie sort.
      const fiche = e.geo && e.metiers.includes(o.metier) ? ficheEntreprisePublique(e) : null;
      if (!fiche) return [];
      const distance = distanceKm(e.geo!, centre);
      if (distance > RAYON_ENTREPRISES_KM) return [];
      return [
        {
          distance,
          indexable: fiche.indexable,
          slug: fiche.slug,
          nom: fiche.nom,
          commune: casseVille(fiche.commune),
          distanceKm: Math.round(distance),
          rge: (e.rge?.valideJusquau ?? '') >= aujourdHui,
        },
      ];
    })
    .sort(
      (a, b) =>
        a.distanceKm - b.distanceKm ||
        Number(b.indexable) - Number(a.indexable) ||
        a.distance - b.distance,
    )
    .slice(0, o.limite ?? ENTREPRISES_PAR_PAGE)
    .map(({ slug, nom, commune, distanceKm: km, rge }) => ({
      slug,
      nom,
      commune,
      distanceKm: km,
      rge,
    }));
}

/**
 * Grandes villes (slug de la commune) : leurs pages « métier à une ville » sont liées depuis
 * chaque page métier, et peuvent être indexées sur la seule liste des entreprises du secteur.
 */
export const NOMS_GRANDES_VILLES = [
  'Paris',
  'Marseille',
  'Lyon',
  'Toulouse',
  'Nice',
  'Nantes',
  'Montpellier',
  'Strasbourg',
  'Bordeaux',
  'Lille',
  'Rennes',
  'Toulon',
  'Reims',
  'Saint-Étienne',
  'Le Havre',
  'Dijon',
  'Grenoble',
  'Angers',
  'Villeurbanne',
  'Nîmes',
  'Aix-en-Provence',
  'Clermont-Ferrand',
  'Le Mans',
  'Brest',
  'Tours',
  'Amiens',
  'Annecy',
  'Limoges',
  'Metz',
  'Perpignan',
  'Besançon',
  'Orléans',
  'Rouen',
  'Caen',
  'Mulhouse',
  'Nancy',
  'Avignon',
  'Poitiers',
  'Pau',
  'La Rochelle',
  'Dunkerque',
  'Bayonne',
  'Valence',
  'Chambéry',
  'Lorient',
  'Troyes',
  'Niort',
  'Angoulême',
  'Béziers',
  'Vannes',
] as const;
export const GRANDES_VILLES: readonly string[] = NOMS_GRANDES_VILLES.map((n) => slugifier(n));

/** Sans artisan inscrit, la page n'est proposée à l'indexation que si elle a un vrai contenu. */
export const pageEntreprisesIndexee = (villeSlug: string, nbEntreprises: number) =>
  nbEntreprises >= 5 && GRANDES_VILLES.includes(villeSlug);
