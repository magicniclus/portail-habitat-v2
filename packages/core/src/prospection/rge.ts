import { estSiretValide } from '../format/siren';
import { normaliserTel } from '../format/telephone';
import { departementDuCodePostal } from '../stats/estimerDemandes';

/** Ligne de la liste des entreprises RGE (ADEME, Licence Ouverte 2.0) : une par qualification. */
export interface LigneRge {
  siret?: string | number;
  nom_entreprise?: string;
  adresse?: string;
  code_postal?: string | number;
  commune?: string;
  latitude?: number;
  longitude?: number;
  telephone?: string;
  email?: string;
  site_internet?: string;
  domaine?: string;
  organisme?: string;
  particulier?: boolean;
  lien_date_fin?: string;
}

/**
 * Domaine de travaux RGE → métiers du catalogue (`recherche-intentions.json`), du plus
 * au moins probable. Clés telles que publiées par l'ADEME ; la comparaison passe par `cle()`.
 */
export const DOMAINES_RGE: Record<string, readonly string[]> = {
  'Pompe à chaleur : chauffage': ['chauffagiste', 'clim'],
  'Chauffe-Eau Thermodynamique': ['chauffagiste', 'plombier'],
  'Chaudière condensation ou micro-cogénération gaz ou fioul': ['chauffagiste', 'plombier'],
  'Chaudière bois': ['chauffagiste'],
  'Poêle ou insert bois': ['poelier', 'chauffagiste'],
  'Chauffage et/ou eau chaude solaire': ['enr', 'chauffagiste'],
  'Ventilation mécanique': ['clim', 'electricien'],
  'Forage géothermique': ['foreur'],
  'Panneaux solaires photovoltaïques': ['enr', 'electricien'],
  'Radiateurs électriques, dont régulation': ['electricien'],
  "Isolation par l'intérieur des murs ou rampants de toitures ou plafonds": [
    'isolation',
    'plaquiste',
  ],
  'Isolation des combles perdus': ['isolation'],
  'Isolation des planchers bas': ['isolation'],
  "Isolation des murs par l'extérieur": ['facadier', 'isolation'],
  "Isolation des toitures terrasses ou des toitures par l'extérieur": [
    'couvreur',
    'etancheur',
    'isolation',
  ],
  "Fenêtres, volets, portes donnant sur l'extérieur": ['menuisier', 'fermeture'],
  'Fenêtres de toit': ['couvreur', 'menuisier'],
  'Projet complet de rénovation': ['renovation'],
  Architecte: ['moe'],
  'Audit énergétique Maison individuelle': ['thermicien'],
  'Audit énergétique Logement collectif': ['thermicien'],
  'Etude thermique reglementaire': ['thermicien'],
  'Etude enveloppe du bâtiment': ['thermicien'],
  'Etude système technique bâtiment': ['thermicien'],
  'Etude solaire photovoltaïque': ['thermicien'],
  'Etude solaire thermique': ['thermicien'],
  'Etude bois énergie': ['thermicien'],
  'Etude forage géothermique': ['thermicien'],
  'Etude ACV': ['thermicien'],
  'Etude eclairage': ['thermicien'],
  Commisionnement: ['thermicien'],
};

/** Comparaison tolérante : accents, casse, apostrophes, espaces et ponctuation finale. */
function cle(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/[.\s]+$/, '')
    .trim()
    .toLowerCase();
}

const PAR_CLE = new Map(Object.entries(DOMAINES_RGE).map(([d, m]) => [cle(d), m]));

/** Métiers du catalogue pour un domaine RGE (valeurs composées « A; B » acceptées). */
export function metiersDuDomaineRge(domaine: string): string[] {
  const metiers: string[] = [];
  for (const partie of domaine.split(';')) {
    for (const m of PAR_CLE.get(cle(partie)) ?? []) if (!metiers.includes(m)) metiers.push(m);
  }
  return metiers;
}

/** Pourquoi une entreprise est (ou n'est pas encore) contactable par email. */
export type ContactProspect =
  /** Email présent : reste à vérifier fermeture et opposition à la prospection. */
  | 'a_verifier'
  | 'sans_email'
  /** Même adresse qu'un autre établissement, déjà retenu pour le contact. */
  | 'email_partage';

export interface EntrepriseRge {
  siret: string;
  siren: string;
  nom: string;
  adresse?: string;
  codePostal: string;
  commune: string;
  departement: string;
  geo?: { latitude: number; longitude: number };
  telephone?: string;
  email?: string;
  siteWeb?: string;
  metiers: string[];
  metierPrincipal: string;
  sources: ['rge'];
  rge: { domaines: string[]; organismes: string[]; valideJusquau: string };
  contact: ContactProspect;
}

export interface BilanRge {
  lignes: number;
  entreprises: number;
  sansEmail: number;
  emailsPartages: number;
  ecartees: {
    siretInvalide: number;
    qualificationEchue: number;
    sansMetier: number;
    sansCommune: number;
  };
}

const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

function emailNormalise(brut: string | undefined): string | undefined {
  const e = (brut ?? '').trim().toLowerCase();
  return EMAIL.test(e) ? e : undefined;
}

function siteNormalise(brut: string | undefined): string | undefined {
  const s = (brut ?? '').trim();
  if (!/^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(s)) return undefined;
  return `https://${s.replace(/^https?:\/\//i, '').replace(/\/$/, '')}`;
}

function texte(brut: string | undefined): string {
  return (brut ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * Une entreprise par SIRET, à partir des lignes RGE. Fonction pure : aucun accès réseau,
 * résultat trié par SIRET. Seules les qualifications valides au jour `aujourdHui` comptent.
 * `anciennes` (historique de l'ADEME) : une entreprise dont toutes les qualifications sont échues
 * est gardée pour ses coordonnées, avec sa dernière date de validité (passée) : elle n'est alors
 * jamais présentée comme RGE.
 */
export function entreprisesDepuisRge(
  lignes: readonly LigneRge[],
  aujourdHui: string,
  options: { anciennes?: boolean } = {},
): { entreprises: EntrepriseRge[]; bilan: BilanRge } {
  const bilan: BilanRge = {
    lignes: lignes.length,
    entreprises: 0,
    sansEmail: 0,
    emailsPartages: 0,
    ecartees: { siretInvalide: 0, qualificationEchue: 0, sansMetier: 0, sansCommune: 0 },
  };

  const parSiret = new Map<string, LigneRge[]>();
  for (const l of lignes) {
    const siret = String(l.siret ?? '').replace(/\s/g, '');
    const groupe = parSiret.get(siret);
    if (groupe) groupe.push(l);
    else parSiret.set(siret, [l]);
  }

  const entreprises: EntrepriseRge[] = [];
  for (const siret of [...parSiret.keys()].sort()) {
    if (!estSiretValide(siret)) {
      bilan.ecartees.siretInvalide += 1;
      continue;
    }
    const toutes = parSiret.get(siret)!;
    const enCours = toutes.filter((l) => (l.lien_date_fin ?? '') >= aujourdHui);
    const valides = enCours.length > 0 || !options.anciennes ? enCours : toutes;
    if (valides.length === 0) {
      bilan.ecartees.qualificationEchue += 1;
      continue;
    }

    const domaines: string[] = [];
    const organismes: string[] = [];
    const metiers: string[] = [];
    const voix = new Map<string, number>();
    let valideJusquau = '';
    for (const l of valides) {
      const domaine = texte(l.domaine);
      const duDomaine = metiersDuDomaineRge(domaine);
      if (duDomaine.length > 0 && !domaines.includes(domaine)) {
        domaines.push(domaine);
        // Le premier métier d'un domaine pèse double : c'est le plus probable.
        duDomaine.forEach((m, i) => voix.set(m, (voix.get(m) ?? 0) + (i === 0 ? 2 : 1)));
      }
      for (const m of duDomaine) if (!metiers.includes(m)) metiers.push(m);
      const organisme = texte(l.organisme);
      if (organisme && !organismes.includes(organisme)) organismes.push(organisme);
      if ((l.lien_date_fin ?? '') > valideJusquau) valideJusquau = l.lien_date_fin!;
    }
    if (metiers.length === 0) {
      bilan.ecartees.sansMetier += 1;
      continue;
    }

    const premiere = valides[0]!;
    const codePostal = String(premiere.code_postal ?? '').padStart(5, '0');
    const departement = departementDuCodePostal(codePostal);
    const commune = texte(premiere.commune);
    if (!/^\d{5}$/.test(codePostal) || !departement || !commune) {
      bilan.ecartees.sansCommune += 1;
      continue;
    }

    const email = valides.map((l) => emailNormalise(l.email)).find(Boolean);
    const siteWeb = valides.map((l) => siteNormalise(l.site_internet)).find(Boolean);
    const telephone = valides.map((l) => normaliserTel(l.telephone ?? '')).find(Boolean);
    const adresse = texte(premiere.adresse);
    const geo =
      typeof premiere.latitude === 'number' && typeof premiere.longitude === 'number'
        ? { latitude: premiere.latitude, longitude: premiere.longitude }
        : undefined;
    // Égalité de voix : l'ordre d'apparition des métiers départage.
    const metierPrincipal = metiers.reduce((a, m) => (voix.get(m)! > voix.get(a)! ? m : a));

    entreprises.push({
      siret,
      siren: siret.slice(0, 9),
      nom: texte(premiere.nom_entreprise) || siret,
      ...(adresse ? { adresse } : {}),
      codePostal,
      commune,
      departement,
      ...(geo ? { geo } : {}),
      ...(telephone ? { telephone } : {}),
      ...(email ? { email } : {}),
      ...(siteWeb ? { siteWeb } : {}),
      metiers,
      metierPrincipal,
      sources: ['rge'],
      rge: { domaines, organismes, valideJusquau },
      contact: email ? 'a_verifier' : 'sans_email',
    });
  }

  const emailsVus = new Set<string>();
  for (const e of entreprises) {
    if (!e.email) bilan.sansEmail += 1;
    else if (emailsVus.has(e.email)) {
      e.contact = 'email_partage';
      bilan.emailsPartages += 1;
    } else emailsVus.add(e.email);
  }
  bilan.entreprises = entreprises.length;
  return { entreprises, bilan };
}
