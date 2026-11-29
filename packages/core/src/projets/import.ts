/**
 * Import de projets collés depuis un tableur (admin, D95) : une ligne par client, colonnes
 * séparées par des tabulations, dans cet ordre :
 * nom · email · téléphone · code postal · logement · surface (m²) · chauffage · statut · travaux.
 * Chaque ligne donne un projet en brouillon : titre, description, métiers déduits des travaux ;
 * nom, email et téléphone ne vont que dans les coordonnées privées du client.
 */

export const TRAVAUX_IMPORT = {
  'renovation-ampleur': {
    libelle: 'rénovation d’ampleur',
    titre: 'Rénovation d’ampleur',
    metier: 'renovation',
  },
  pac: {
    libelle: 'pompe à chaleur',
    titre: 'Installation d’une pompe à chaleur',
    metier: 'chauffagiste',
  },
  chauffage: {
    libelle: 'changement du chauffage',
    titre: 'Changement du chauffage',
    metier: 'chauffagiste',
  },
  isolation: { libelle: 'isolation', titre: 'Isolation', metier: 'isolation' },
  solaire: { libelle: 'panneaux solaires', titre: 'Pose de panneaux solaires', metier: 'enr' },
  ventilation: {
    libelle: 'ventilation (VMC)',
    titre: 'Installation d’une ventilation',
    metier: 'electricien',
  },
} as const;
type Travaux = keyof typeof TRAVAUX_IMPORT;
/** Ordre de priorité : le premier présent donne le titre et le métier principal. */
const PRIORITE: readonly Travaux[] = [
  'renovation-ampleur',
  'pac',
  'chauffage',
  'isolation',
  'solaire',
  'ventilation',
];

const CHAUFFAGES: Record<string, string> = {
  electrique: 'électrique',
  gaz: 'gaz',
  bois: 'bois',
  fioul: 'fioul',
  pompeachaleur: 'pompe à chaleur',
};

export const LIGNES_IMPORT_MAX = 100;

export interface LigneImport {
  ligne: number;
  erreurs: string[];
  nom: string;
  email?: string;
  /** Format français « 06 12 34 56 78 ». */
  telephone?: string;
  codePostal: string;
  logement: 'maison' | 'appartement' | string;
  surfaceM2?: number;
  chauffage: string;
  statut: string;
  travaux: Travaux[];
  /** Travaux inconnus de la colonne, ignorés (signalés à l'écran). */
  ignores: string[];
  metier: string;
  metiersSecondaires: string[];
  titre: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function telephone(brut: string): string | undefined {
  let c = brut.replace(/[\s.+-]/g, '');
  if (c.startsWith('33')) c = c.slice(2);
  if (/^[1-9]\d{8}$/.test(c)) c = `0${c}`;
  if (!/^0[1-9]\d{8}$/.test(c)) return undefined;
  return c.replace(/(\d{2})(?=\d)/g, '$1 ').trim();
}

const capitaliser = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** « LAROCHE ELISABETH », « moreno yannick » → « Laroche Elisabeth », « Moreno Yannick ». */
const nomPropre = (t: string) =>
  t
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/(^|[\s'-])\p{L}/gu, (m) => m.toUpperCase());

/** Analyse le texte collé : une entrée par ligne non vide, avec ses erreurs (aucune = importable). */
export function analyserImportProjets(texte: string): LigneImport[] {
  const lignes = texte
    .split(/\r?\n/)
    .map((l, i) => ({ l, i: i + 1 }))
    .filter(({ l }) => l.trim() !== '');
  return lignes.slice(0, LIGNES_IMPORT_MAX).map(({ l, i }) => {
    const c = l.split('\t').map((x) => x.trim());
    const erreurs: string[] = [];
    const [
      nom = '',
      email = '',
      tel = '',
      cp = '',
      logement = '',
      surface = '',
      chauffage = '',
      statut = '',
      travaux = '',
    ] = c;
    if (c.length < 8) erreurs.push('Colonnes manquantes (séparez-les par des tabulations).');
    if (!nom) erreurs.push('Nom manquant.');
    if (email && !EMAIL.test(email)) erreurs.push('Email invalide.');
    const t = tel ? telephone(tel) : undefined;
    if (tel && !t) erreurs.push('Téléphone invalide.');
    const codePostal = /^\d{4}$/.test(cp) ? `0${cp}` : cp;
    if (!/^\d{5}$/.test(codePostal)) erreurs.push('Code postal invalide.');
    const type = logement.toLowerCase();
    if (type !== 'maison' && type !== 'appartement')
      erreurs.push('Logement : « maison » ou « appartement ».');
    const m2 = Number.parseInt(surface, 10);
    const surfaceM2 = Number.isFinite(m2) && m2 > 0 && m2 < 100_000 ? m2 : undefined;
    if (surface && !surfaceM2) erreurs.push('Surface invalide.');
    const tags = travaux
      .split(/[,;]/)
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);
    const connus = PRIORITE.filter((p) => tags.includes(p));
    const ignores = tags.filter((x) => !(x in TRAVAUX_IMPORT));
    const principal = connus[0];
    const metiers = [...new Set(connus.map((x) => TRAVAUX_IMPORT[x].metier as string))];
    const metier = metiers[0] ?? 'renovation';
    const bien = `${type === 'appartement' ? 'appartement' : 'maison'}${surfaceM2 ? ` de ${surfaceM2} m²` : ''}`;
    return {
      ligne: i,
      erreurs,
      nom: nomPropre(nom),
      ...(email && EMAIL.test(email) ? { email: email.toLowerCase() } : {}),
      ...(t ? { telephone: t } : {}),
      codePostal,
      logement: type,
      ...(surfaceM2 ? { surfaceM2 } : {}),
      chauffage: CHAUFFAGES[chauffage.toLowerCase()] ?? chauffage.toLowerCase(),
      statut: statut || 'Propriétaire',
      travaux: connus,
      ignores,
      metier,
      metiersSecondaires: metiers.slice(1, 6),
      titre: `${principal ? TRAVAUX_IMPORT[principal].titre : 'Travaux de rénovation'} · ${bien}`,
    };
  });
}

/** Description publique (sans aucune donnée du client), une fois la commune connue. */
export function descriptionImport(l: LigneImport, ville: string): string {
  const bien = capitaliser(
    `${l.logement === 'appartement' ? 'appartement' : 'maison'}${l.surfaceM2 ? ` de ${l.surfaceM2} m²` : ''}`,
  );
  const travaux = l.travaux.length
    ? `Travaux souhaités : ${l.travaux.map((x) => TRAVAUX_IMPORT[x].libelle).join(', ')}.`
    : 'Travaux à préciser avec le client.';
  const chauffage = l.chauffage ? ` Chauffage actuel : ${l.chauffage}.` : '';
  return `${bien} à ${ville}.${chauffage} ${travaux} Une visite sur place est prévue pour affiner le chiffrage.`;
}

/** Points clés affichés : statut du client et chauffage actuel. */
export function pointsClesImport(l: LigneImport): string[] {
  return [
    `Client ${l.statut.toLowerCase()}`,
    ...(l.chauffage ? [`Chauffage actuel : ${l.chauffage}`] : []),
  ];
}

const JOUR_MS = 24 * 3600 * 1000;

/**
 * Jour « AAAA-MM-JJ » → horodatage (8 h, heure de Paris environ). `null` s'il est invalide, dans
 * le futur ou à plus d'un an : une date de publication ne s'invente pas au-delà.
 */
export function jourDePublication(jour: string, maintenant: number): number | null {
  const [a, m, j] = jour.split('-').map(Number);
  const ms = Date.UTC(a!, m! - 1, j!, 7);
  const d = new Date(ms);
  if (Number.isNaN(ms) || d.getUTCDate() !== j || d.getUTCMonth() !== m! - 1) return null;
  // « Aujourd’hui » se juge à Paris : le jour commence jusqu’à 2 h avant minuit UTC.
  if (ms - 9 * 3600 * 1000 > maintenant || ms < maintenant - 366 * JOUR_MS) return null;
  return ms;
}
