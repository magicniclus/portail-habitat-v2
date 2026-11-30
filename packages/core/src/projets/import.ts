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
      chauffage: CHAUFFAGES[chauffage.toLowerCase()] ?? chauffage.toLowerCase(),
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

/** Surface retenue pour les estimations : celle saisie, sinon une surface type du logement. */
const SURFACE_TYPE = { maison: 100, appartement: 60 } as const;
/** Arrondi à 5 m² près (jamais 0). */
const m2 = (v: number) => `${Math.max(5, Math.round(v / 5) * 5)} m²`;

type Ctx = { s: number; maison: boolean; chauffage: string };

/** Postes détaillés par lot : quantités estimées depuis la surface, à confirmer à la visite. */
const POSTES: Record<string, { lot: string; postes: (c: Ctx) => string[] }> = {
  electricite: {
    lot: 'Électricité',
    postes: (c) => [
      'Remplacement du tableau électrique',
      `Réfection complète de l’installation (environ ${m2(c.s)} habitables)`,
      'Mise aux normes NF C 15-100, prises et points lumineux pièce par pièce',
    ],
  },
  placo: {
    lot: 'Placo',
    postes: (c) => [
      `Doublage des murs en plaques de plâtre (environ ${m2(c.s * 1.2)})`,
      `Faux plafonds (environ ${m2(c.s * 0.6)})`,
      'Reprise ou création de cloisons',
    ],
  },
  peinture: {
    lot: 'Peinture',
    postes: (c) => [
      'Préparation des supports (enduit, ponçage)',
      `Peinture des murs et plafonds (environ ${m2(c.s * 2.5)})`,
    ],
  },
  sols: {
    lot: 'Sols',
    postes: (c) => [
      'Dépose des anciens revêtements',
      `Pose d’un revêtement neuf, parquet ou carrelage (environ ${m2(c.s * 0.9)})`,
    ],
  },
  pac: {
    lot: 'Pompe à chaleur',
    postes: (c) => [
      `Installation d’une pompe à chaleur air/eau dimensionnée pour environ ${m2(c.s)}`,
      `Dépose du chauffage actuel${c.chauffage ? ` (${c.chauffage})` : ''}`,
      'Raccordement aux émetteurs et mise en service',
    ],
  },
  chauffage: {
    lot: 'Chauffage',
    postes: (c) => [
      `Remplacement du système de chauffage${c.chauffage ? ` (actuel : ${c.chauffage})` : ''}`,
      `Émetteurs à adapter pour environ ${m2(c.s)}`,
      'Thermostat programmable',
    ],
  },
  isolation: {
    lot: 'Isolation',
    postes: (c) =>
      c.maison
        ? [
            `Isolation des combles (environ ${m2(c.s)})`,
            `Isolation des murs par l’intérieur (environ ${m2(c.s * 1.1)})`,
          ]
        : [`Isolation des murs par l’intérieur (environ ${m2(c.s * 1.1)})`],
  },
  solaire: {
    lot: 'Panneaux solaires',
    postes: () => [
      'Pose de panneaux photovoltaïques (environ 3 kWc, 15 à 20 m² de toiture)',
      'Raccordement et démarches de mise en service',
    ],
  },
  couverture: {
    lot: 'Couverture',
    postes: (c) => [
      `Révision ou réfection de la couverture (environ ${m2(c.s * 1.3)} de toiture)`,
      'Remplacement des tuiles cassées, faîtage et solins',
      'Gouttières et descentes d’eaux pluviales',
    ],
  },
  charpente: {
    lot: 'Charpente',
    postes: (c) => [
      'Diagnostic de la charpente et traitement des bois',
      `Remplacement des pièces abîmées (chevrons, liteaux) sur environ ${m2(c.s * 1.3)}`,
    ],
  },
  maconnerie: {
    lot: 'Maçonnerie',
    postes: (c) => [
      'Reprise des fissures et des enduits de façade',
      `Ouverture ou modification de murs selon les plans (environ ${m2(c.s * 0.1)} de mur)`,
      'Petits travaux de maçonnerie (seuils, appuis, réservations)',
    ],
  },
  ventilation: {
    lot: 'Ventilation',
    postes: () => [
      'Installation d’une VMC simple flux hygroréglable',
      'Bouches d’extraction dans les pièces humides',
    ],
  },
};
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
};

/**
 * Description publique (sans aucune donnée du client), une fois la commune connue : le logement,
 * puis chaque lot avec ses postes. Sans surface, une surface type du logement sert d'estimation.
 */
export function descriptionImport(l: LigneImport, ville: string): string {
  const maison = l.logement !== 'appartement';
  const bien = capitaliser(
    `${maison ? 'maison' : 'appartement'}${l.surfaceM2 ? ` de ${l.surfaceM2} m²` : ''}`,
  );
  const chauffage = l.chauffage ? ` Chauffage actuel : ${l.chauffage}.` : '';
  const c: Ctx = {
    s: l.surfaceM2 ?? SURFACE_TYPE[maison ? 'maison' : 'appartement'],
    maison,
    chauffage: l.chauffage,
  };
  const lots = [...new Set(l.travaux.flatMap((t) => LOTS[t]))]
    .filter((k) => maison || (k !== 'couverture' && k !== 'charpente'))
    .map((k) => POSTES[k]!);
  const detail = lots.length
    ? lots
        .map(
          (x) =>
            `${x.lot} :\n${x
              .postes(c)
              .map((p) => `- ${p}`)
              .join('\n')}`,
        )
        .join('\n\n')
    : 'Travaux à préciser avec le client.';
  return `${bien} à ${ville}.${chauffage}\n\n${detail}\n\nQuantités estimées : une visite sur place est prévue pour affiner le chiffrage.`;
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
  /** `quantite` : la première surface du lot (« 175 m² »), pour l'aperçu du chantier. */
  lots: { titre: string; postes: string[]; quantite?: string }[];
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
    const lot = /^(.{2,60}) :$/.exec(l);
    const poste = /^[-•]\s*(.+)$/.exec(l);
    if (lot) lots.push({ titre: lot[1]!, postes: [] });
    else if (poste && lots.length && !apres.length) lots.at(-1)!.postes.push(poste[1]!);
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
