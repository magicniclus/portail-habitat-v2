import { formatFourchette } from '../format';

/**
 * Import de projets collés depuis un tableur (admin, D95) : une ligne par client, colonnes
 * séparées par des tabulations, dans cet ordre :
 * nom · email · téléphone · code postal · logement · surface (m²) · chauffage · statut · travaux.
 * Chaque ligne donne un projet en brouillon : titre, description, métiers déduits des travaux ;
 * nom, email et téléphone ne vont que dans les coordonnées privées du client.
 */

export const TRAVAUX_IMPORT = {
  'renovation-ampleur': {
    libelle: 'électricité, placo, peinture, sols, couverture, charpente, maçonnerie',
    titre: 'Électricité, placo, peinture, sols, couverture, charpente et maçonnerie',
    metiers: ['electricien', 'plaquiste', 'peintre', 'solier', 'couvreur', 'charpentier', 'macon'],
  },
  pac: {
    libelle: 'pompe à chaleur',
    titre: 'Installation d’une pompe à chaleur',
    metiers: ['chauffagiste'],
  },
  chauffage: {
    libelle: 'chauffage',
    titre: 'Chauffage',
    metiers: ['chauffagiste'],
  },
  isolation: { libelle: 'isolation', titre: 'Isolation', metiers: ['isolation'] },
  solaire: { libelle: 'panneaux solaires', titre: 'Pose de panneaux solaires', metiers: ['enr'] },
  ventilation: {
    libelle: 'ventilation (VMC)',
    titre: 'Installation d’une ventilation',
    metiers: ['electricien'],
  },
  menuiserie: {
    libelle: 'fenêtres (menuiserie)',
    titre: 'Remplacement des fenêtres',
    metiers: ['menuisier'],
  },
  poele: {
    libelle: 'poêle',
    titre: 'Installation d’un poêle',
    metiers: ['poelier', 'chauffagiste'],
  },
  'vmc-double-flux': {
    libelle: 'VMC double flux',
    titre: 'Installation d’une VMC double flux',
    metiers: ['electricien'],
  },
  'chauffe-eau-solaire': {
    libelle: 'chauffe-eau solaire',
    titre: 'Installation d’un chauffe-eau solaire',
    metiers: ['enr', 'plombier'],
  },
} as const;
type Travaux = keyof typeof TRAVAUX_IMPORT;
/** Ordre de priorité : le premier présent donne le titre et le métier principal. */
const PRIORITE: readonly Travaux[] = [
  'renovation-ampleur',
  'pac',
  'chauffage',
  'poele',
  'isolation',
  'menuiserie',
  'vmc-double-flux',
  'solaire',
  'chauffe-eau-solaire',
  'ventilation',
];

/** Sans accents, en minuscules, espaces réduits : « Chauffage/Poêle » → « chauffage/poele ». */
const normer = (t: string) =>
  t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Libellés des tableurs reçus → travaux connus (09/12/2026). */
const ALIAS_TRAVAUX: Record<string, Travaux> = {
  fenetre: 'menuiserie',
  fenetres: 'menuiserie',
  menuiseries: 'menuiserie',
  'chauffage/poele': 'poele',
  'poele a bois': 'poele',
  'poele a granules': 'poele',
  vmc: 'ventilation',
  'vmc double flux': 'vmc-double-flux',
  'double flux': 'vmc-double-flux',
  'pompe a chaleur': 'pac',
  'solaire chauffe eau': 'chauffe-eau-solaire',
  'chauffe eau solaire': 'chauffe-eau-solaire',
  'chauffe-eau solaire': 'chauffe-eau-solaire',
};
const travauxDe = (tag: string): Travaux | undefined =>
  tag in TRAVAUX_IMPORT ? (tag as Travaux) : ALIAS_TRAVAUX[tag];

const CHAUFFAGES: Record<string, string> = {
  electrique: 'électrique',
  gaz: 'gaz',
  bois: 'bois',
  feu: 'bois',
  feudebois: 'bois',
  fioul: 'fioul',
  pompeachaleur: 'pompe à chaleur',
};

export const LIGNES_IMPORT_MAX = 100;
const TOITURE = ['couvreur', 'charpentier'];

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
  // Doublons : même email ou même téléphone qu'une ligne précédente (demande du propriétaire).
  const vus = { email: new Map<string, number>(), telephone: new Map<string, number>() };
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
    const cle = email.toLowerCase();
    const doublon =
      (cle && vus.email.has(cle) && { ligne: vus.email.get(cle)!, par: 'email' }) ||
      (t && vus.telephone.has(t) && { ligne: vus.telephone.get(t)!, par: 'téléphone' });
    if (doublon) erreurs.push(`Doublon de la ligne ${doublon.ligne} (même ${doublon.par}).`);
    else {
      if (cle) vus.email.set(cle, i);
      if (t) vus.telephone.set(t, i);
    }
    const codePostal = /^\d{4}$/.test(cp) ? `0${cp}` : cp;
    if (!/^\d{5}$/.test(codePostal)) erreurs.push('Code postal invalide.');
    // « Immeuble » : un logement dans un immeuble, compté comme un appartement.
    const brutType = normer(logement);
    const type = brutType === 'immeuble' ? 'appartement' : brutType;
    if (type !== 'maison' && type !== 'appartement')
      erreurs.push('Logement : « maison » ou « appartement ».');
    const m2 = Number.parseInt(surface, 10);
    const surfaceM2 = Number.isFinite(m2) && m2 > 0 && m2 < 100_000 ? m2 : undefined;
    if (surface && !surfaceM2) erreurs.push('Surface invalide.');
    const tags = travaux.split(/[,;]/).map(normer).filter(Boolean);
    const reconnus = new Set(tags.map(travauxDe).filter((x) => x !== undefined));
    const connus = PRIORITE.filter((p) => reconnus.has(p));
    const ignores = tags.filter((x) => !travauxDe(x));
    const principal = connus[0];
    // Un appartement n'a ni couverture ni charpente à refaire.
    const sansToit = (m: string) => type !== 'appartement' || !TOITURE.includes(m);
    const metiers = [
      ...new Set(connus.flatMap((x) => [...TRAVAUX_IMPORT[x].metiers] as string[])),
    ].filter(sansToit);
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
      chauffage: CHAUFFAGES[normer(chauffage).replace(/[^a-z]/g, '')] ?? chauffage.toLowerCase(),
      statut: statut || 'Propriétaire',
      travaux: connus,
      ignores,
      metier,
      metiersSecondaires: metiers.slice(1, 10),
      titre: `${
        principal === 'renovation-ampleur' && type === 'appartement'
          ? 'Électricité, placo, peinture, sols et maçonnerie'
          : principal
            ? TRAVAUX_IMPORT[principal].titre
            : 'Travaux de rénovation'
      } · ${bien}`,
    };
  });
}

/** Surface retenue sans surface saisie : une surface type du logement. */
const SURFACE_TYPE = { maison: 100, appartement: 60 } as const;
/** Arrondi à 5 m² près (jamais 0). */
const m2 = (v: number) => `${Math.max(5, Math.round(v / 5) * 5)} m²`;

type Ctx = { s: number; maison: boolean; chauffage: string };
type Euros = [number, number];

/** q × [min, max] €, additionnés. */
const fois = (q: number, [a, b]: Euros): Euros => [q * a, q * b];
const somme = (...p: Euros[]): Euros => p.reduce(([a, b], [c, d]) => [a + c, b + d], [0, 0]);

/**
 * Postes et fourchette de prix HT de chaque lot. Les prix unitaires viennent de la grille du
 * simulateur (docs/data/prestations-catalogue.json et prestations-prix-detaillees.json).
 */
const POSTES: Record<
  string,
  { lot: string; postes: (c: Ctx) => string[]; prix: (c: Ctx) => Euros }
> = {
  electricite: {
    lot: 'Électricité',
    postes: (c) => [
      'Remplacement du tableau électrique',
      `Réfection complète de l’installation (${m2(c.s)} habitables)`,
      'Mise aux normes NF C 15-100, prises et éclairage',
    ],
    // elec : tableau remplacé, câblage et saignées au m², Consuel.
    prix: (c) => somme([900, 1500], fois(c.s, [14, 26]), fois(c.s, [6, 12]), [180, 260]),
  },
  placo: {
    lot: 'Placo',
    postes: (c) => [
      `Doublage des murs en plaques de plâtre (${m2(c.s * 1.2)})`,
      `Faux plafonds (${m2(c.s * 0.6)})`,
      'Reprise ou création de cloisons',
    ],
    // isolation.placoM2, faux-plafond, cloison (10 m²).
    prix: (c) =>
      somme(
        fois(c.s * 1.2, [35, 60]),
        fois(c.s * 0.6, [40, 75]),
        [200, 400],
        fois(10, [45, 85]),
        [250, 500],
      ),
  },
  peinture: {
    lot: 'Peinture',
    postes: (c) => [
      'Préparation des supports (enduit, ponçage)',
      `Peinture des murs et plafonds (${m2(c.s * 2.5)})`,
    ],
    // peinture : préparation + murs au m².
    prix: (c) => somme(fois(c.s * 2.5, [4, 7.5]), fois(c.s * 2.5, [15, 23]), [90, 160]),
  },
  sols: {
    lot: 'Sols',
    postes: (c) => [
      'Dépose des anciens revêtements',
      `Pose d’un revêtement neuf, parquet ou carrelage (${m2(c.s * 0.9)})`,
    ],
    // parquet.
    prix: (c) => somme(fois(c.s * 0.9, [25, 55]), [150, 300], [80, 200]),
  },
  pac: {
    lot: 'Pompe à chaleur',
    postes: (c) => [
      `Installation d’une pompe à chaleur air/eau dimensionnée pour ${m2(c.s)}`,
      `Dépose du chauffage actuel${c.chauffage ? ` (${c.chauffage})` : ''}`,
      'Raccordement aux émetteurs et mise en service',
    ],
    // pac-air-eau.
    prix: (c) => somme(fois(c.s, [80, 125]), [3500, 6000]),
  },
  chauffage: {
    lot: 'Chauffage',
    postes: (c) => [
      `Remplacement du système de chauffage${c.chauffage ? ` (actuel : ${c.chauffage})` : ''}`,
      `Émetteurs à adapter pour ${m2(c.s)}`,
      'Thermostat programmable',
    ],
    // pac-air-eau, basse température (× 0,9).
    prix: (c) => somme(fois(c.s * 0.9, [80, 125]), [3500, 6000]),
  },
  isolation: {
    lot: 'Isolation',
    postes: (c) =>
      c.maison
        ? [
            `Isolation des combles (${m2(c.s)})`,
            `Isolation des murs par l’intérieur (${m2(c.s * 1.1)})`,
          ]
        : [`Isolation des murs par l’intérieur (${m2(c.s * 1.1)})`],
    // isolation.zoneM2 : combles et murs.
    prix: (c) => somme(c.maison ? fois(c.s, [25, 45]) : [0, 0], fois(c.s * 1.1, [50, 90])),
  },
  solaire: {
    lot: 'Panneaux solaires',
    postes: () => [
      'Pose de panneaux photovoltaïques (3 kWc, 15 à 20 m² de toiture)',
      'Raccordement et démarches de mise en service',
    ],
    // panneaux-solaires, 3 kWc.
    prix: () => somme(fois(3, [1800, 2800]), [1000, 2000]),
  },
  couverture: {
    lot: 'Couverture',
    postes: (c) => [
      `Révision ou réfection de la couverture (${m2(c.s * 1.3)} de toiture)`,
      'Remplacement des tuiles cassées, faîtage et solins',
      'Gouttières et descentes d’eaux pluviales',
    ],
    // toiture-reparation et gouttières (25 ml).
    prix: (c) => somme(fois(c.s * 1.3, [60, 140]), [300, 600], fois(25, [40, 90]), [200, 400]),
  },
  charpente: {
    lot: 'Charpente',
    postes: (c) => [
      'Diagnostic de la charpente et traitement des bois',
      `Remplacement des pièces abîmées (chevrons, liteaux) sur ${m2(c.s * 1.3)}`,
    ],
    // charpente, traitement (× 0,3).
    prix: (c) => somme(fois(c.s * 1.3 * 0.3, [45, 120]), [800, 1500], [300, 800]),
  },
  maconnerie: {
    lot: 'Maçonnerie',
    postes: (c) => [
      'Reprise des fissures et des enduits de façade',
      `Ouverture ou modification de murs selon les plans (${m2(c.s * 0.1)} de mur)`,
      'Petits travaux de maçonnerie (seuils, appuis, réservations)',
    ],
    // maconnerie.
    prix: (c) => somme(fois(Math.max(5, c.s * 0.1), [90, 180]), [400, 900], [200, 600]),
  },
  ventilation: {
    lot: 'Ventilation',
    postes: () => [
      'Installation d’une VMC simple flux hygroréglable',
      'Bouches d’extraction dans les pièces humides',
    ],
    // vmc hygro (× 1,2), 3 pièces humides.
    prix: () => somme(fois(3 * 1.2, [150, 320]), [450, 900]),
  },
  menuiserie: {
    lot: 'Fenêtres',
    postes: (c) => [
      `Remplacement de ${fenetres(c)} fenêtres, double vitrage`,
      'Dépose des anciennes menuiseries et évacuation',
    ],
    // menuiserie : fourniture PVC + pose avec dépose (× 1,3) par fenêtre, évacuation.
    prix: (c) =>
      somme(fois(fenetres(c), [420, 880]), fois(fenetres(c) * 1.3, [240, 420]), [250, 700]),
  },
  poele: {
    lot: 'Poêle',
    postes: () => [
      'Fourniture et pose d’un poêle à bois ou à granulés',
      'Conduit ou tubage et mise en service',
    ],
    // poele : poêle fourni + base (conduit, pose).
    prix: () => somme([1800, 4200], [900, 1800]),
  },
  'vmc-double-flux': {
    lot: 'VMC double flux',
    postes: () => [
      'Installation d’une VMC double flux',
      'Bouches d’insufflation et d’extraction, réseau de gaines',
    ],
    // vmc double flux (× 2,5), 3 pièces humides.
    prix: () => somme(fois(3 * 2.5, [150, 320]), [450, 900]),
  },
  'chauffe-eau-solaire': {
    lot: 'Chauffe-eau solaire',
    postes: () => [
      'Chauffe-eau solaire individuel (capteurs et ballon)',
      'Raccordement au réseau d’eau et mise en service',
    ],
    // chauffe-eau solaire (CESI, × 4) + base.
    prix: () => somme(fois(4, [650, 1300]), [150, 300]),
  },
};
/** Fenêtres d'un logement : environ une pour 12 m², deux au moins. */
function fenetres(c: Ctx): number {
  return Math.max(2, Math.round(c.s / 12));
}
const LOTS: Record<Travaux, string[]> = {
  'renovation-ampleur': [
    'electricite',
    'placo',
    'peinture',
    'sols',
    'couverture',
    'charpente',
    'maconnerie',
  ],
  pac: ['pac'],
  chauffage: ['chauffage'],
  isolation: ['isolation'],
  solaire: ['solaire'],
  ventilation: ['ventilation'],
  menuiserie: ['menuiserie'],
  poele: ['poele'],
  'vmc-double-flux': ['vmc-double-flux'],
  'chauffe-eau-solaire': ['chauffe-eau-solaire'],
};

/** Fourchette en centimes, arrondie à la centaine d'euros (bas vers le bas, haut vers le haut). */
const arrondie = ([a, b]: Euros): [number, number] => [
  Math.floor(a / 100) * 10_000,
  Math.ceil(b / 100) * 10_000,
];

function lotsDe(l: LigneImport) {
  const maison = l.logement !== 'appartement';
  const c: Ctx = {
    s: l.surfaceM2 ?? SURFACE_TYPE[maison ? 'maison' : 'appartement'],
    maison,
    chauffage: l.chauffage,
  };
  const lots = [...new Set(l.travaux.flatMap((t) => LOTS[t]))]
    .filter((k) => maison || (k !== 'couverture' && k !== 'charpente'))
    .map((k) => POSTES[k]!);
  return { c, maison, lots };
}

/** Budget du projet (somme des lots), en centimes ; `null` sans travaux connus. */
export function budgetImport(l: LigneImport): { minCentimes: number; maxCentimes: number } | null {
  const { c, lots } = lotsDe(l);
  if (!lots.length) return null;
  const [minCentimes, maxCentimes] = lots
    .map((x) => arrondie(x.prix(c)))
    .reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
  return { minCentimes, maxCentimes };
}

/**
 * Description publique (sans aucune donnée du client), une fois la commune connue : le logement,
 * puis chaque lot avec sa fourchette HT et ses postes.
 */
export function descriptionImport(l: LigneImport, ville: string): string {
  const { c, maison, lots } = lotsDe(l);
  const bien = capitaliser(
    `${maison ? 'maison' : 'appartement'}${l.surfaceM2 ? ` de ${l.surfaceM2} m²` : ''}`,
  );
  const chauffage = l.chauffage ? ` Chauffage actuel : ${l.chauffage}.` : '';
  const detail = lots.length
    ? lots
        .map((x) => {
          const [a, b] = arrondie(x.prix(c));
          const postes = x
            .postes(c)
            .map((p) => `- ${p}`)
            .join('\n');
          return `${x.lot} · ${formatFourchette(a, b)} HT :\n${postes}`;
        })
        .join('\n\n')
    : 'Travaux à préciser avec le client.';
  return `${bien} à ${ville}.${chauffage}\n\n${detail}\n\nVisite sur place avec le client avant le devis définitif.`;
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

export interface DescriptionStructuree {
  intro: string;
  /**
   * `quantite` : la première surface du lot (« 175 m² ») ; `prix` : sa fourchette HT
   * (« 3 400 – 6 400 € HT »), pour l'aperçu du chantier.
   */
  lots: { titre: string; postes: string[]; quantite?: string; prix?: string }[];
  conclusion: string;
}

/**
 * Description découpée pour l'affichage : les lignes « Lot : » suivies de « - poste » deviennent
 * des lots ; le texte avant (logement) et après (note de visite) reste en paragraphes. Un texte
 * libre, sans lot, reste entier dans `intro`.
 */
export function structurerDescription(texte: string): DescriptionStructuree {
  const lots: DescriptionStructuree['lots'] = [];
  const avant: string[] = [];
  const apres: string[] = [];
  for (const brut of texte.split(/\r?\n/)) {
    const l = brut.trim();
    const lot = /^(.{2,80}) :$/.exec(l);
    const poste = /^[-•]\s*(.+)$/.exec(l);
    if (lot) {
      const [titre, prix] = lot[1]!.split(' · ');
      lots.push({ titre: titre!, postes: [], ...(prix ? { prix } : {}) });
    } else if (poste && lots.length && !apres.length) lots.at(-1)!.postes.push(poste[1]!);
    else if (l) (lots.length ? apres : avant).push(l);
  }
  const valides = lots
    .filter((x) => x.postes.length)
    .map((x) => {
      const q = x.postes.join(' ').match(/(\d[\d\s]*m²)/);
      return q ? { ...x, quantite: q[1]!.replace(/\s+(?=m²)/, ' ') } : x;
    });
  if (!valides.length) return { intro: texte.trim(), lots: [], conclusion: '' };
  return { intro: avant.join('\n'), lots: valides, conclusion: apres.join('\n') };
}

/** Métier qui réalise chaque lot de la description importée (aperçu du chantier). */
export const METIER_DU_LOT: Record<string, string> = {
  Électricité: 'Électricien',
  Placo: 'Plaquiste',
  Peinture: 'Peintre',
  Sols: 'Solier ou carreleur',
  Couverture: 'Couvreur',
  Charpente: 'Charpentier',
  Maçonnerie: 'Maçon',
  'Pompe à chaleur': 'Chauffagiste',
  Chauffage: 'Chauffagiste',
  Isolation: 'Spécialiste de l’isolation',
  'Panneaux solaires': 'Installateur solaire',
  Ventilation: 'Électricien',
  Fenêtres: 'Menuisier',
  Poêle: 'Poêlier ou chauffagiste',
  'VMC double flux': 'Électricien',
  'Chauffe-eau solaire': 'Installateur solaire',
};

/**
 * Grand titre d'une page projet, propre au projet : « Maison de 120 m² à Brando », puis en accent
 * le nombre de corps de métier (plusieurs lots) ou les travaux (un seul). Titre libre : tel quel,
 * puis la ville.
 */
export function enteteProjet(
  titre: string,
  ville: string,
  nbLots: number,
): { ligne1: string; ligne2: string } {
  const i = titre.lastIndexOf(' · ');
  if (i < 0) return { ligne1: titre, ligne2: `à ${ville}` };
  const travaux = titre.slice(0, i);
  const bien = titre.slice(i + 3);
  return {
    // « 120 m² » ne se coupe jamais en fin de ligne.
    ligne1: `${capitaliser(bien).replace(/ m²/g, '\u00a0m²')} à ${ville}`,
    ligne2: nbLots > 1 ? `${nbLots} corps de métier recherchés` : travaux,
  };
}

/** Lot de la description → travaux de l'import qui le produisent. */
const TRAVAUX_DU_LOT: Record<string, Travaux> = {
  Électricité: 'renovation-ampleur',
  Placo: 'renovation-ampleur',
  Peinture: 'renovation-ampleur',
  Sols: 'renovation-ampleur',
  Couverture: 'renovation-ampleur',
  Charpente: 'renovation-ampleur',
  Maçonnerie: 'renovation-ampleur',
  'Pompe à chaleur': 'pac',
  Chauffage: 'chauffage',
  Isolation: 'isolation',
  'Panneaux solaires': 'solaire',
  Ventilation: 'ventilation',
  Fenêtres: 'menuiserie',
  Poêle: 'poele',
  'VMC double flux': 'vmc-double-flux',
  'Chauffe-eau solaire': 'chauffe-eau-solaire',
};

/**
 * Description et budget recalculés pour un projet importé plus tôt (textes et grille de prix
 * actuels), à partir de sa description : logement, surface, chauffage et lots. `null` si la
 * description ne vient pas de l'import (texte libre, aucun lot reconnu).
 */
export function recalculerImport(
  description: string,
  ville: string,
): { description: string; budget: { minCentimes: number; maxCentimes: number } } | null {
  const d = structurerDescription(description);
  const tete =
    /^(Maison|Appartement)(?: de (\d+)\s?m²)? à .+?\.(?: Chauffage actuel : (.+)\.)?$/.exec(
      d.intro.split('\n')[0] ?? '',
    );
  const travaux = PRIORITE.filter((t) => d.lots.some((l) => TRAVAUX_DU_LOT[l.titre] === t));
  if (!tete || !travaux.length) return null;
  const l: LigneImport = {
    ligne: 0,
    erreurs: [],
    nom: '',
    codePostal: '',
    logement: tete[1]!.toLowerCase(),
    ...(tete[2] ? { surfaceM2: Number(tete[2]) } : {}),
    chauffage: tete[3] ?? '',
    statut: '',
    travaux,
    ignores: [],
    metier: '',
    metiersSecondaires: [],
    titre: '',
  };
  return { description: descriptionImport(l, ville), budget: budgetImport(l)! };
}
