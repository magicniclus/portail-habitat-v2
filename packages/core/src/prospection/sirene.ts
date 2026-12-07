import { estSiretValide } from '../format/siren';
import { departementDuCodePostal } from '../stats/estimerDemandes';

/**
 * Code NAF (rév. 2) de l'établissement → métiers du catalogue, du plus au moins probable.
 * Seuls ces codes sont importés du répertoire Sirene.
 */
export const METIERS_PAR_NAF: Record<string, readonly string[]> = {
  '41.20A': ['constructeur', 'macon'],
  '41.20B': ['constructeur', 'macon'],
  '43.11Z': ['demolition'],
  '43.12A': ['terrassier'],
  '43.12B': ['terrassier'],
  '43.13Z': ['foreur'],
  '43.21A': ['electricien'],
  '43.21B': ['electricien'],
  '43.22A': ['plombier'],
  '43.22B': ['chauffagiste', 'clim'],
  '43.29A': ['isolation'],
  '43.29B': ['fermeture'],
  '43.31Z': ['platrier', 'plaquiste'],
  '43.32A': ['menuisier'],
  '43.32B': ['serrurier', 'ferronnier'],
  '43.32C': ['menuisier'],
  '43.33Z': ['carreleur', 'solier'],
  '43.34Z': ['peintre', 'vitrier'],
  '43.39Z': ['renovation'],
  '43.91A': ['charpentier'],
  '43.91B': ['couvreur', 'zingueur'],
  '43.99A': ['etancheur'],
  '43.99B': ['ferronnier'],
  '43.99C': ['macon'],
  '43.99D': ['multiservice'],
  '23.70Z': ['tailleur-pierre'],
  '71.11Z': ['moe'],
  '71.12A': ['geometre'],
  '71.12B': ['etudes', 'thermicien'],
  '71.20B': ['diag'],
  '74.10Z': ['decorateur'],
  '80.20Z': ['securite'],
  '81.22Z': ['nettoyage'],
  '81.29A': ['nuisibles'],
  '31.02Z': ['cuisiniste'],
  '81.30Z': ['paysagiste', 'elagueur'],
};

const cleNaf = (code: string) => {
  const c = code.replace(/[\s.]/g, '').toUpperCase();
  return `${c.slice(0, 2)}.${c.slice(2)}`;
};

export function metiersDuNaf(code: string | undefined): string[] {
  return code ? [...(METIERS_PAR_NAF[cleNaf(code)] ?? [])] : [];
}

/** Lambert 93 (coordonnées du répertoire Sirene) → WGS 84. `undefined` hors de la métropole. */
export function lambert93VersWgs84(
  x: number,
  y: number,
): { latitude: number; longitude: number } | undefined {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;
  if (x < 50_000 || x > 1_300_000 || y < 6_000_000 || y > 7_200_000) return undefined;
  const n = 0.725_607_765_053_267_4;
  const c = 11_754_255.426_096;
  const xs = 700_000;
  const ys = 12_655_612.049_876;
  const e = 0.081_819_191_042_815_79;
  const r = Math.hypot(x - xs, y - ys);
  const gamma = Math.atan((x - xs) / (ys - y));
  const longitude = ((gamma / n) * 180) / Math.PI + 3;
  const latIso = (-1 / n) * Math.log(Math.abs(r / c));
  let phi = 2 * Math.atan(Math.exp(latIso)) - Math.PI / 2;
  for (let i = 0; i < 8; i += 1) {
    const es = e * Math.sin(phi);
    phi = 2 * Math.atan(((1 + es) / (1 - es)) ** (e / 2) * Math.exp(latIso)) - Math.PI / 2;
  }
  const arrondi = (v: number) => Math.round(v * 1e6) / 1e6;
  return { latitude: arrondi((phi * 180) / Math.PI), longitude: arrondi(longitude) };
}

/** Colonnes utiles du fichier StockEtablissement (Insee, Licence Ouverte 2.0). */
export interface EtablissementSirene {
  siret: string;
  etatAdministratifEtablissement: string;
  statutDiffusionEtablissement: string;
  activitePrincipaleEtablissement: string;
  activitePrincipaleNAF25Etablissement?: string;
  numeroVoieEtablissement?: string;
  typeVoieEtablissement?: string;
  libelleVoieEtablissement?: string;
  codePostalEtablissement?: string;
  libelleCommuneEtablissement?: string;
  coordonneeLambertAbscisseEtablissement?: string;
  coordonneeLambertOrdonneeEtablissement?: string;
  enseigne1Etablissement?: string;
  denominationUsuelleEtablissement?: string;
}

/** Colonnes utiles du fichier StockUniteLegale. */
export interface UniteLegaleSirene {
  siren: string;
  etatAdministratifUniteLegale: string;
  statutDiffusionUniteLegale: string;
  denominationUniteLegale?: string;
  denominationUsuelle1UniteLegale?: string;
  categorieJuridiqueUniteLegale?: string;
  prenomUsuelUniteLegale?: string;
  nomUniteLegale?: string;
  nomUsageUniteLegale?: string;
}

export interface EntrepriseSirene {
  siret: string;
  siren: string;
  nom: string;
  adresse?: string;
  codePostal: string;
  commune: string;
  departement: string;
  geo?: { latitude: number; longitude: number };
  metiers: string[];
  metierPrincipal: string;
  sources: ['sirene'];
  codeNaf: string;
  codeNaf25?: string;
  entrepreneurIndividuel: boolean;
  contact: 'sans_email';
}

/** Valeur exploitable : ni vide, ni masquée (« [ND] » = non diffusible). */
const lisible = (v: string | undefined): string => {
  const t = (v ?? '').replace(/\s+/g, ' ').trim();
  return t === '' || t.startsWith('[ND') ? '' : t;
};

/**
 * Une entreprise à partir d'une ligne du répertoire Sirene. `null` si elle n'a pas à figurer :
 * fermée, hors bâtiment, ou en diffusion partielle (ses données ne doivent pas être rediffusées).
 */
export function entrepriseDepuisSirene(
  e: EtablissementSirene,
  u: UniteLegaleSirene | undefined,
  /** Métiers connus par une autre source, quand le code d'activité n'est pas du bâtiment. */
  metiersParDefaut: readonly string[] = [],
): EntrepriseSirene | null {
  if (!u || !estSiretValide(e.siret) || u.siren !== e.siret.slice(0, 9)) return null;
  if (e.etatAdministratifEtablissement !== 'A' || u.etatAdministratifUniteLegale !== 'A')
    return null;
  if (e.statutDiffusionEtablissement !== 'O' || u.statutDiffusionUniteLegale !== 'O') return null;
  const duNaf = metiersDuNaf(e.activitePrincipaleEtablissement);
  const metiers = duNaf.length > 0 ? duNaf : [...metiersParDefaut];
  if (metiers.length === 0) return null;

  const codePostal = lisible(e.codePostalEtablissement);
  const commune = lisible(e.libelleCommuneEtablissement);
  const departement = /^\d{5}$/.test(codePostal) ? departementDuCodePostal(codePostal) : null;
  if (!departement || !commune) return null;

  const entrepreneurIndividuel = u.categorieJuridiqueUniteLegale === '1000';
  const personne = [
    lisible(u.prenomUsuelUniteLegale),
    lisible(u.nomUsageUniteLegale) || lisible(u.nomUniteLegale),
  ]
    .filter(Boolean)
    .join(' ');
  const nom =
    lisible(e.enseigne1Etablissement) ||
    lisible(e.denominationUsuelleEtablissement) ||
    lisible(u.denominationUsuelle1UniteLegale) ||
    lisible(u.denominationUniteLegale) ||
    (entrepreneurIndividuel ? personne : '');
  if (!nom) return null;

  const adresse = [e.numeroVoieEtablissement, e.typeVoieEtablissement, e.libelleVoieEtablissement]
    .map(lisible)
    .filter(Boolean)
    .join(' ');
  const geo = lambert93VersWgs84(
    Number(e.coordonneeLambertAbscisseEtablissement || NaN),
    Number(e.coordonneeLambertOrdonneeEtablissement || NaN),
  );
  const naf25 = lisible(e.activitePrincipaleNAF25Etablissement);
  return {
    siret: e.siret,
    siren: u.siren,
    nom,
    ...(adresse ? { adresse } : {}),
    codePostal,
    commune,
    departement,
    ...(geo ? { geo } : {}),
    metiers,
    metierPrincipal: metiers[0]!,
    sources: ['sirene'],
    codeNaf: cleNaf(e.activitePrincipaleEtablissement),
    ...(naf25 ? { codeNaf25: naf25 } : {}),
    entrepreneurIndividuel,
    contact: 'sans_email',
  };
}
