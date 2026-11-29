import { describe, expect, it } from 'vitest';
import {
  analyserImportProjets,
  descriptionImport,
  jourDePublication,
  pointsClesImport,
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
      metier: 'renovation',
      metiersSecondaires: ['chauffagiste'],
      titre: 'Rénovation globale · maison de 70 m²',
    });
    const d = descriptionImport(l!, 'Mer');
    expect(d).toBe(
      'Maison de 70 m² à Mer. Chauffage actuel : électrique. Travaux souhaités : rénovation globale, pompe à chaleur. Une visite sur place est prévue pour affiner le chiffrage.',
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
    expect(descriptionImport(a!, 'Paris')).toBe(
      'Maison à Paris. Travaux souhaités : panneaux solaires. Une visite sur place est prévue pour affiner le chiffrage.',
    );
    expect(pointsClesImport(a!)).toEqual(['Client propriétaire']);
    expect(b).toMatchObject({
      chauffage: 'granulés',
      titre: 'Chauffage · maison',
      metier: 'chauffagiste',
    });
  });
});
