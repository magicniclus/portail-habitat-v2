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
/**
 * Annuaire des artisans vérifiés : les entreprises non inscrites n'y servent qu'à combler une
 * page presque vide. Dès que le secteur compte assez d'artisans inscrits, elles disparaissent ;
 * la liste complète reste sur la page « métier à une ville ».
 */
const INSCRITS_SUFFISANTS = 6;
const ENTREPRISES_DANS_ANNUAIRE = 12;

export const annuaireACombler = (nbInscrits: number) => nbInscrits < INSCRITS_SUFFISANTS;

export const entreprisesPourAnnuaire = (
  nbInscrits: number,
  entreprises: readonly EntrepriseProche[],
): EntrepriseProche[] =>
  annuaireACombler(nbInscrits) ? entreprises.slice(0, ENTREPRISES_DANS_ANNUAIRE) : [];

/** Nom et département de chaque grande ville. */
const VILLES: readonly (readonly [string, string])[] = [
  ['Paris', '75'],
  ['Marseille', '13'],
  ['Lyon', '69'],
  ['Toulouse', '31'],
  ['Nice', '06'],
  ['Nantes', '44'],
  ['Montpellier', '34'],
  ['Strasbourg', '67'],
  ['Bordeaux', '33'],
  ['Lille', '59'],
  ['Rennes', '35'],
  ['Toulon', '83'],
  ['Reims', '51'],
  ['Saint-Étienne', '42'],
  ['Le Havre', '76'],
  ['Dijon', '21'],
  ['Grenoble', '38'],
  ['Angers', '49'],
  ['Villeurbanne', '69'],
  ['Nîmes', '30'],
  ['Aix-en-Provence', '13'],
  ['Clermont-Ferrand', '63'],
  ['Le Mans', '72'],
  ['Brest', '29'],
  ['Tours', '37'],
  ['Amiens', '80'],
  ['Annecy', '74'],
  ['Limoges', '87'],
  ['Metz', '57'],
  ['Perpignan', '66'],
  ['Besançon', '25'],
  ['Orléans', '45'],
  ['Rouen', '76'],
  ['Caen', '14'],
  ['Mulhouse', '68'],
  ['Nancy', '54'],
  ['Avignon', '84'],
  ['Poitiers', '86'],
  ['Pau', '64'],
  ['La Rochelle', '17'],
  ['Dunkerque', '59'],
  ['Bayonne', '64'],
  ['Valence', '26'],
  ['Chambéry', '73'],
  ['Lorient', '56'],
  ['Troyes', '10'],
  ['Niort', '79'],
  ['Angoulême', '16'],
  ['Béziers', '34'],
  ['Vannes', '56'],
];
export const NOMS_GRANDES_VILLES: readonly string[] = VILLES.map(([nom]) => nom);
export const GRANDES_VILLES: readonly string[] = NOMS_GRANDES_VILLES.map((n) => slugifier(n));
export const DEPARTEMENTS_GRANDES_VILLES: readonly string[] = [
  ...new Set(VILLES.map(([, departement]) => departement)),
];

/**
 * Plan de site : le nombre exact d'entreprises à moins de 50 km demanderait une recherche par
 * page. On lit à la place le compteur des fiches en ligne par département et par métier, avec un
 * seuil plus haut que celui de la page (qui, elle, décide seule de son indexation).
 */
const SEUIL_PLAN_DE_SITE = 10;

export function pagesGrandesVilles(
  enLigne: Readonly<Record<string, Readonly<Record<string, number>>>>,
): { metier: string; ville: string }[] {
  return VILLES.flatMap(([nom, departement]) =>
    Object.entries(enLigne[departement] ?? {})
      .filter(([, n]) => n >= SEUIL_PLAN_DE_SITE)
      .map(([metier]) => ({ metier, ville: slugifier(nom) })),
  );
}

/** Sans artisan inscrit, la page n'est proposée à l'indexation que si elle a un vrai contenu. */
export const pageEntreprisesIndexee = (villeSlug: string, nbEntreprises: number) =>
  nbEntreprises >= 5 && GRANDES_VILLES.includes(villeSlug);
