import { describe, expect, it } from 'vitest';
import {
  analyserImportProjets,
  budgetImport,
  descriptionImport,
  jourDePublication,
  enteteProjet,
  METIER_DU_LOT,
  pointsClesImport,
  recalculerImport,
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
    const lignes = d.split('\n');
    expect(lignes[0]).toBe('Maison de 70 m² à Mer. Chauffage actuel : électrique.');
    // Chaque lot : sa fourchette HT tirée de la grille du simulateur, sans « environ ».
    const n = (t: string) => t.replace(/\s/g, ' ');
    expect(lignes.map(n)).toContain('Électricité · 2 400 – 4 500 € HT :');
    expect(lignes.map(n)).toContain('Peinture · 3 400 – 5 500 € HT :');
    expect(lignes).toContain('- Peinture des murs et plafonds (175 m²)');
    expect(lignes.map(n)).toContain('Pompe à chaleur · 9 100 – 14 800 € HT :');
    expect(d).not.toMatch(/environ|estim/i);
    expect(lignes.at(-1)).toBe('Visite sur place avec le client avant le devis définitif.');
    // Budget du projet : somme des lots, en centimes.
    expect(budgetImport(l!)).toEqual({ minCentimes: 3_260_000, maxCentimes: 6_320_000 });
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
    expect(budgetImport(r[0]!)).toBeNull();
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
    expect(da).toMatch(/^Maison à Paris\.\n\nPanneaux solaires · [^\n]+ HT :\n- Pose de panneaux/);
    // Sans surface ni chauffage : surface type de la maison (100 m²), chauffage non cité.
    const db = descriptionImport(b!, 'Paris');
    expect(db).toContain('(actuel : granulés)');
    expect(db).toContain('Émetteurs à adapter pour 100 m²');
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
    expect(d).toContain('Isolation des murs par l’intérieur (65 m²)');
    expect(d).not.toContain('combles');
    expect(d).toContain('Installation d’une VMC simple flux hygroréglable');
    expect(d).toContain('- Dépose du chauffage actuel\n');
    const [m] = analyserImportProjets(
      ['Zoé', '', '', '75011', 'maison', '120', '', '', 'isolation, chauffage'].join('\t'),
    );
    const dm = descriptionImport(m!, 'Paris');
    expect(dm).toContain('Isolation des combles (120 m²)');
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
    expect(d).toMatch(/Maçonnerie · .+ HT :/);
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
    expect(s.lots[0]!.postes[0]).toBe('Isolation des combles (80 m²)');
    expect(s.conclusion).toMatch(/^Visite sur place/);
    expect(s.lots[0]!.prix).toMatch(/ HT$/);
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

describe('recalcul d’un projet importé plus tôt', () => {
  it('ancienne description (sans prix) → textes et budget actuels ; texte libre : null', () => {
    const ancienne = [
      'Maison de 70 m² à Mer. Chauffage actuel : électrique.',
      '',
      'Électricité :',
      '- Réfection complète de l’installation (environ 70 m² habitables)',
      '',
      'Pompe à chaleur :',
      '- Installation d’une pompe à chaleur air/eau dimensionnée pour environ 70 m²',
      '',
      'Quantités estimées : une visite sur place est prévue pour affiner le chiffrage.',
    ].join('\n');
    const r = recalculerImport(ancienne, 'Mer')!;
    const [l] = analyserImportProjets(
      ['X', '', '', '41270', 'maison', '70', 'electrique', '', 'pac, renovation-ampleur'].join(
        '\t',
      ),
    );
    expect(r.description).toBe(descriptionImport(l!, 'Mer'));
    expect(r.budget).toEqual(budgetImport(l!));
    expect(recalculerImport('Douche à l’italienne, faïence toute hauteur.', 'Lyon')).toBeNull();
    const appart = recalculerImport(
      'Appartement à Paris.\n\nIsolation :\n- Isolation des murs',
      'Paris',
    );
    expect(appart!.description).toMatch(/^Appartement à Paris\.\n\nIsolation · /);
  });
});

describe('import : fenêtres, poêle, VMC double flux, chauffe-eau solaire (09/12/2026)', () => {
  it('libellés du tableur reconnus, accents et majuscules indifférents', () => {
    const [l] = analyserImportProjets(
      ligne(
        'Durand Paul',
        'paul@exemple.fr',
        '611000000',
        '78580',
        'Maison',
        '92m²',
        'Gaz',
        'Propriétaire',
        'Solaire chauffe eau, Chauffage/Poêle, Pompe à chaleur, Vmc double flux, Menuiserie, Isolation, fenetres',
      ),
    );
    expect(l).toMatchObject({
      erreurs: [],
      logement: 'maison',
      surfaceM2: 92,
      chauffage: 'gaz',
      travaux: [
        'pac',
        'poele',
        'isolation',
        'menuiserie',
        'vmc-double-flux',
        'chauffe-eau-solaire',
      ],
      ignores: [],
      metier: 'chauffagiste',
      titre: 'Installation d’une pompe à chaleur · maison de 92 m²',
    });
    expect(l!.metiersSecondaires).toEqual(
      expect.arrayContaining(['poelier', 'isolation', 'menuisier', 'enr']),
    );
    const d = descriptionImport(l!, 'Plaisir');
    for (const lot of ['Fenêtres', 'Poêle', 'VMC double flux', 'Chauffe-eau solaire'])
      expect(d).toContain(lot);
    expect(METIER_DU_LOT['Fenêtres']).toBe('Menuisier');
  });

  it('fenêtres seules : nombre déduit de la surface, prix de la grille du simulateur', () => {
    const [l] = analyserImportProjets(
      ligne('A', '', '', '95270', 'maison', '120', 'gaz', 'Propriétaire', 'fenetres'),
    );
    expect(l).toMatchObject({ travaux: ['menuiserie'], metier: 'menuisier' });
    expect(l!.titre).toBe('Remplacement des fenêtres · maison de 120 m²');
    // 10 fenêtres : (420 à 880 € fournies) + (240 à 420 € posées × 1,3 avec dépose) + évacuation.
    expect(budgetImport(l!)).toEqual({ minCentimes: 750_000, maxCentimes: 1_500_000 });
    expect(descriptionImport(l!, 'Mours')).toContain('Remplacement de 10 fenêtres');
  });

  it('immeuble compté comme un appartement ; chauffage « feu » = bois', () => {
    const [l] = analyserImportProjets(
      ligne('B', '', '', '13008', 'Immeuble', '84m²', 'Feu', 'Propriétaire', 'Isolation'),
    );
    expect(l).toMatchObject({ erreurs: [], logement: 'appartement', chauffage: 'bois' });
    expect(l!.titre).toBe('Isolation · appartement de 84 m²');
  });
});

describe('import : doublons (09/12/2026)', () => {
  it('même email ou même téléphone qu’une ligne précédente : ligne écartée, signalée', () => {
    const r = analyserImportProjets(
      [
        ligne(
          'Martin Paul',
          'paul@exemple.fr',
          '0611000000',
          '02100',
          'maison',
          '60',
          'gaz',
          'Propriétaire',
          'isolation',
        ),
        ligne(
          'MARTIN paul',
          'Paul@Exemple.fr',
          '',
          '02100',
          'maison',
          '60',
          'gaz',
          'Bailleur',
          'isolation',
        ),
        ligne(
          'Autre',
          'autre@exemple.fr',
          '06 11 00 00 00',
          '75012',
          'appartement',
          '30',
          'gaz',
          '',
          'isolation',
        ),
        ligne('Sans contact', '', '', '75012', 'appartement', '30', 'gaz', '', 'isolation'),
        ligne('Sans contact 2', '', '', '75012', 'appartement', '30', 'gaz', '', 'isolation'),
      ].join('\n'),
    );
    expect(r.map((l) => l.erreurs)).toEqual([
      [],
      ['Doublon de la ligne 1 (même email).'],
      ['Doublon de la ligne 1 (même téléphone).'],
      [],
      [],
    ]);
  });
});
