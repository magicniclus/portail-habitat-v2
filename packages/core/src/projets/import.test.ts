import { describe, expect, it } from 'vitest';
import {
  analyserImportProjets,
  descriptionImport,
  jourDePublication,
  enteteProjet,
  METIER_DU_LOT,
  pointsClesImport,
  structurerDescription,
} from './import';

// Données fictives uniquement (jamais de vraies coordonnées dans le dépôt).
const T = '\t';
const ligne = (...c: string[]) => c.join(T);

describe('import de projets collés depuis un tableur', () => {
  it('une ligne complète : client privé, titre et métiers déduits des travaux', () => {
    const [l] = analyserImportProjets(
      ligne(
        'DUPONT jean',
        'Jean.Dupont@exemple.fr',
        '612345678',
        '41270',
        'maison',
        '70',
        'electrique',
        'Propriétaire',
        'pac, renovation-ampleur',
      ),
    );
    expect(l).toMatchObject({
      erreurs: [],
      nom: 'Dupont Jean',
      email: 'jean.dupont@exemple.fr',
      telephone: '06 12 34 56 78',
      codePostal: '41270',
      surfaceM2: 70,
      chauffage: 'électrique',
      travaux: ['renovation-ampleur', 'pac'],
      metier: 'electricien',
      metiersSecondaires: [
        'plaquiste',
        'peintre',
        'solier',
        'couvreur',
        'charpentier',
        'macon',
        'chauffagiste',
      ],
      titre:
        'Électricité, placo, peinture, sols, couverture, charpente et maçonnerie · maison de 70 m²',
    });
    const d = descriptionImport(l!, 'Mer');
    expect(d).toBe(
      [
        'Maison de 70 m² à Mer. Chauffage actuel : électrique.',
        '',
        'Électricité :',
        '- Remplacement du tableau électrique',
        '- Réfection complète de l’installation (environ 70 m² habitables)',
        '- Mise aux normes NF C 15-100, prises et points lumineux pièce par pièce',
        '',
        'Placo :',
        '- Doublage des murs en plaques de plâtre (environ 85 m²)',
        '- Faux plafonds (environ 40 m²)',
        '- Reprise ou création de cloisons',
        '',
        'Peinture :',
        '- Préparation des supports (enduit, ponçage)',
        '- Peinture des murs et plafonds (environ 175 m²)',
        '',
        'Sols :',
        '- Dépose des anciens revêtements',
        '- Pose d’un revêtement neuf, parquet ou carrelage (environ 65 m²)',
        '',
        'Couverture :',
        '- Révision ou réfection de la couverture (environ 90 m² de toiture)',
        '- Remplacement des tuiles cassées, faîtage et solins',
        '- Gouttières et descentes d’eaux pluviales',
        '',
        'Charpente :',
        '- Diagnostic de la charpente et traitement des bois',
        '- Remplacement des pièces abîmées (chevrons, liteaux) sur environ 90 m²',
        '',
        'Maçonnerie :',
        '- Reprise des fissures et des enduits de façade',
        '- Ouverture ou modification de murs selon les plans (environ 5 m² de mur)',
        '- Petits travaux de maçonnerie (seuils, appuis, réservations)',
        '',
        'Pompe à chaleur :',
        '- Installation d’une pompe à chaleur air/eau dimensionnée pour environ 70 m²',
        '- Dépose du chauffage actuel (électrique)',
        '- Raccordement aux émetteurs et mise en service',
        '',
        'Quantités estimées : une visite sur place est prévue pour affiner le chiffrage.',
      ].join('\n'),
    );
    expect(d).not.toMatch(/Dupont|exemple|06 12/);
    expect(pointsClesImport(l!)).toEqual(['Client propriétaire', 'Chauffage actuel : électrique']);
  });

  it('code postal à 4 chiffres complété, travaux vides, chauffage pompe à chaleur, lignes vides ignorées', () => {
    const r = analyserImportProjets(
      `\n${ligne('Martin', 'martin@exemple.fr', '0785000000', '6700', 'appartement', '42', 'pompeAChaleur', 'Propriétaire', '')}\n\n`,
    );
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({
      ligne: 2,
      erreurs: [],
      codePostal: '06700',
      chauffage: 'pompe à chaleur',
      travaux: [],
      metier: 'renovation',
      titre: 'Travaux de rénovation · appartement de 42 m²',
    });
    expect(descriptionImport(r[0]!, 'Saint-Laurent-du-Var')).toMatch(/Travaux à préciser/);
  });

  it('erreurs signalées ligne par ligne ; travaux inconnus ignorés', () => {
    const [l] = analyserImportProjets(
      ligne(
        '',
        'pas-un-email',
        '12',
        'ABC',
        'chateau',
        'x',
        'gaz',
        'Propriétaire',
        'isolation, piscine',
      ),
    );
    expect(l!.erreurs).toEqual([
      'Nom manquant.',
      'Email invalide.',
      'Téléphone invalide.',
      'Code postal invalide.',
      'Logement : « maison » ou « appartement ».',
      'Surface invalide.',
    ]);
    expect(l!.ignores).toEqual(['piscine']);
    expect(analyserImportProjets('Dupont seul')[0]!.erreurs[0]).toMatch(/Colonnes manquantes/);
  });

  it('ventilation et solaire : métiers propres, 100 lignes au plus', () => {
    const [l] = analyserImportProjets(
      ligne(
        'Durand',
        'd@exemple.fr',
        '612345678',
        '77170',
        'maison',
        '130',
        'electrique',
        'Propriétaire',
        'isolation, ventilation, solaire',
      ),
    );
    expect(l).toMatchObject({ metier: 'isolation', metiersSecondaires: ['enr', 'electricien'] });
    const beaucoup = Array.from({ length: 120 }, () =>
      ligne('A', '', '', '75001', 'maison', '', '', '', ''),
    ).join('\n');
    expect(analyserImportProjets(beaucoup)).toHaveLength(100);
  });
});

describe('jour de publication', () => {
  const maintenant = Date.UTC(2026, 10, 29, 15);
  it('aujourd’hui ou passé récent ; ni futur, ni plus d’un an, ni date impossible', () => {
    expect(jourDePublication('2026-11-29', maintenant)).toBe(Date.UTC(2026, 10, 29, 7));
    expect(jourDePublication('2026-11-02', maintenant)).toBe(Date.UTC(2026, 10, 2, 7));
    expect(jourDePublication('2026-11-30', maintenant)).toBeNull();
    expect(jourDePublication('2025-10-01', maintenant)).toBeNull();
    expect(jourDePublication('2026-02-30', maintenant)).toBeNull();
    expect(jourDePublication('abc', maintenant)).toBeNull();
  });
});

describe('import : cas restants', () => {
  it('téléphone +33, chauffage vide ou inconnu, statut par défaut, surface absente', () => {
    const [a, b] = analyserImportProjets(
      [
        ['Léa', '', '+33 6 12 34 56 78', '75011', 'Maison', '', '', '', 'solaire'].join('\t'),
        ['Paul', '', '', '75011', 'maison', '', 'granulés', 'Locataire', 'chauffage'].join('\t'),
      ].join('\r\n'),
    );
    expect(a).toMatchObject({ erreurs: [], telephone: '06 12 34 56 78', statut: 'Propriétaire' });
    expect(a!.surfaceM2).toBeUndefined();
    const da = descriptionImport(a!, 'Paris');
    expect(da).toMatch(/^Maison à Paris\.\n\nPanneaux solaires :\n- Pose de panneaux/);
    // Sans surface ni chauffage : surface type de la maison (100 m²), chauffage non cité.
    const db = descriptionImport(b!, 'Paris');
    expect(db).toContain('(actuel : granulés)');
    expect(db).toContain('Émetteurs à adapter pour environ 100 m²');
    expect(pointsClesImport(a!)).toEqual(['Client propriétaire']);
    expect(b).toMatchObject({
      chauffage: 'granulés',
      titre: 'Chauffage · maison',
      metier: 'chauffagiste',
    });
  });
});

describe('import : postes par lot', () => {
  it('appartement sans surface : 60 m² types ; isolation et ventilation ; chauffage non précisé', () => {
    const [l] = analyserImportProjets(
      ['Zoé', '', '', '75011', 'appartement', '', '', '', 'isolation, ventilation, pac'].join('\t'),
    );
    const d = descriptionImport(l!, 'Paris');
    expect(d).toContain('Isolation des murs par l’intérieur (environ 65 m²)');
    expect(d).not.toContain('combles');
    expect(d).toContain('Installation d’une VMC simple flux hygroréglable');
    expect(d).toContain('- Dépose du chauffage actuel\n');
    const [m] = analyserImportProjets(
      ['Zoé', '', '', '75011', 'maison', '120', '', '', 'isolation, chauffage'].join('\t'),
    );
    const dm = descriptionImport(m!, 'Paris');
    expect(dm).toContain('Isolation des combles (environ 120 m²)');
    expect(dm).toContain('- Remplacement du système de chauffage\n');
  });
});

describe('import : rénovation d’un appartement', () => {
  it('ni couverture ni charpente ; description sous 2 000 caractères même avec tous les travaux', () => {
    const [l] = analyserImportProjets(
      [
        'Zoé',
        '',
        '',
        '75011',
        'appartement',
        '55',
        'gaz',
        '',
        'renovation-ampleur, pac, chauffage, isolation, solaire, ventilation',
      ].join('\t'),
    );
    expect(l!.titre).toBe(
      'Électricité, placo, peinture, sols et maçonnerie · appartement de 55 m²',
    );
    expect(l!.metiersSecondaires).not.toContain('couvreur');
    const d = descriptionImport(l!, 'Paris');
    expect(d).not.toMatch(/Couverture|Charpente/);
    expect(d).toContain('Maçonnerie :');
    const [m] = analyserImportProjets(
      [
        'Zoé',
        '',
        '',
        '75011',
        'maison',
        '300',
        'gaz',
        '',
        'renovation-ampleur, pac, chauffage, isolation, solaire, ventilation',
      ].join('\t'),
    );
    expect(descriptionImport(m!, 'Saint-Laurent-du-Var').length).toBeLessThanOrEqual(2000);
    expect(m!.metiersSecondaires.length).toBeLessThanOrEqual(10);
  });
});

describe('description structurée pour l’affichage', () => {
  it('lots et postes ; texte libre gardé entier', () => {
    const [l] = analyserImportProjets(
      ['Zoé', '', '', '75011', 'maison', '80', 'gaz', '', 'isolation, ventilation'].join('\t'),
    );
    const s = structurerDescription(descriptionImport(l!, 'Paris'));
    expect(s.intro).toBe('Maison de 80 m² à Paris. Chauffage actuel : gaz.');
    expect(s.lots.map((x) => x.titre)).toEqual(['Isolation', 'Ventilation']);
    expect(s.lots[0]!.postes[0]).toBe('Isolation des combles (environ 80 m²)');
    expect(s.conclusion).toMatch(/^Quantités estimées/);
    const libre = 'Douche à l’italienne.\n- faïence\nMeuble double vasque.';
    expect(structurerDescription(libre)).toEqual({ intro: libre, lots: [], conclusion: '' });
  });
});

describe('page projet : en-tête et aperçu des lots', () => {
  it('titre propre au projet ; quantité clé de chaque lot', () => {
    expect(enteteProjet('Isolation · maison de 97 m²', 'Herblay', 1)).toEqual({
      ligne1: 'Maison de 97\u00a0m² à Herblay',
      ligne2: 'Isolation',
    });
    expect(enteteProjet('Électricité, placo · maison de 120 m²', 'Brando', 7).ligne2).toBe(
      '7 corps de métier recherchés',
    );
    expect(enteteProjet('Salle de bains à rénover', 'Lyon', 0)).toEqual({
      ligne1: 'Salle de bains à rénover',
      ligne2: 'à Lyon',
    });
    const [l] = analyserImportProjets(
      ['Zoé', '', '', '75011', 'maison', '70', '', '', 'renovation-ampleur'].join('\t'),
    );
    const d = structurerDescription(descriptionImport(l!, 'Paris'));
    expect(d.lots.find((x) => x.titre === 'Peinture')!.quantite).toBe('175 m²');
    expect(d.lots.every((x) => METIER_DU_LOT[x.titre])).toBe(true);
  });
});
