import { estSiretValide } from '../format/siren';
import { sansFiche } from './contact';
import { slugifier } from '../format/slug';

/**
 * Fiche publique d'une entreprise non inscrite (« à revendiquer »). Elle ne montre que ce que le
 * répertoire public dit de l'entreprise : nom, métiers, commune, qualifications. Jamais d'email,
 * de téléphone, d'adresse ni de site (règle n° 8).
 */
export interface FicheEntreprisePublique {
  slug: string;
  nom: string;
  commune: string;
  codePostal: string;
  departement: string;
  /** Position arrondie au centième de degré (≈ 1 km) : situe la commune, pas l'adresse. */
  geo?: { latitude: number; longitude: number };
  metiers: string[];
  metierPrincipal: string;
  rge?: { domaines: string[]; organismes: string[] };
  /** Page proposée à l'indexation des moteurs de recherche (sinon « noindex »). */
  indexable: boolean;
}

export interface PublicationEntreprise {
  etat: 'attente' | 'publiee' | 'retiree';
  priorite: number;
  indexable?: boolean;
}

/** Ce que la projection lit du document `entreprisesProspect/{siret}`. */
export interface EntreprisePubliable {
  siret: string;
  nom: string;
  commune: string;
  codePostal: string;
  departement: string;
  geo?: { latitude: number; longitude: number };
  metiers: string[];
  metierPrincipal: string;
  rge?: { domaines: string[]; organismes: string[]; valideJusquau: string };
  publication?: PublicationEntreprise;
  artisanId?: string;
  contact?: string;
}

export function slugEntreprise(e: { siret: string; nom: string; commune: string }): string {
  return `${slugifier(e.nom, e.commune).slice(0, 60).replace(/-+$/, '')}-${e.siret}`;
}

/** SIRET porté par la fin de l'adresse : la fiche se lit par son identifiant, sans requête. */
export function siretDuSlug(slug: string): string | null {
  const siret = /(?:^|-)(\d{14})$/.exec(slug)?.[1];
  return siret && estSiretValide(siret) ? siret : null;
}

const centieme = (v: number) => Math.round(v * 100) / 100;

/** Projection publique ; `null` tant que la fiche n'est pas en ligne (ou ne doit plus l'être). */
export function ficheEntreprisePublique(
  e: EntreprisePubliable,
  aujourdHui?: string,
): FicheEntreprisePublique | null {
  if (e.publication?.etat !== 'publiee' || e.artisanId || sansFiche(e.contact)) return null;
  const rgeValide = e.rge && (!aujourdHui || e.rge.valideJusquau >= aujourdHui);
  return {
    slug: slugEntreprise(e),
    nom: e.nom,
    commune: e.commune,
    codePostal: e.codePostal,
    departement: e.departement,
    ...(e.geo
      ? { geo: { latitude: centieme(e.geo.latitude), longitude: centieme(e.geo.longitude) } }
      : {}),
    metiers: e.metiers,
    metierPrincipal: e.metierPrincipal,
    ...(rgeValide ? { rge: { domaines: e.rge!.domaines, organismes: e.rge!.organismes } } : {}),
    indexable: e.publication.indexable === true,
  };
}

/**
 * 1 = d'abord. Les fiches RGE ont le plus de contenu utile (qualifications, travaux) ; une
 * qualification échue au jour `aujourdHui` ne donne plus cette avance.
 */
export function prioritePublication(
  e: {
    sources: readonly string[];
    entrepreneurIndividuel?: boolean;
    rge?: { valideJusquau: string };
  },
  aujourdHui?: string,
): number {
  const rgeEchu =
    e.rge !== undefined && aujourdHui !== undefined && e.rge.valideJusquau < aujourdHui;
  if (e.sources.includes('rge') && !rgeEchu) return 1;
  return e.entrepreneurIndividuel ? 3 : 2;
}

/** Réglages de la mise en ligne progressive (`config/prospection.publication`). */
export interface ConfigPublication {
  actif: boolean;
  /** Fiches mises en ligne par jour : la montée se règle dans l'admin, par paliers. */
  parJour: number;
  /** Départements ouverts ; vide = aucun filtre. */
  departements: string[];
  /** Priorité maximale proposée à l'indexation (1 = RGE seulement ; 3 = toutes). */
  indexerJusqua: number;
}

export const PUBLICATION_DEFAUT: ConfigPublication = {
  actif: false,
  parJour: 200,
  departements: [],
  indexerJusqua: 1,
};

/** Garde-fou indépendant du réglage : au-delà, un moteur de recherche y voit une ferme de pages. */
const PLAFOND_ABSOLU_PAR_JOUR = 5000;

export function quotaPublication(
  config: ConfigPublication | undefined,
  dejaAujourdHui: number,
): number {
  if (!config || config.actif !== true) return 0;
  const plafond = Math.min(Math.max(0, Math.floor(config.parJour)), PLAFOND_ABSOLU_PAR_JOUR);
  return Math.max(0, plafond - dejaAujourdHui);
}
