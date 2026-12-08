import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  METIERS_PAR_NAF,
  entrepriseDepuisSirene,
  lambert93VersWgs84,
  metiersDuNaf,
  type EtablissementSirene,
  type UniteLegaleSirene,
} from './sirene';

const SIRET = '73282932000074';

const etablissement = (s: Partial<EtablissementSirene> = {}): EtablissementSirene => ({
  siret: SIRET,
  etatAdministratifEtablissement: 'A',
  statutDiffusionEtablissement: 'O',
  activitePrincipaleEtablissement: '43.22A',
  activitePrincipaleNAF25Etablissement: '43.22G',
  numeroVoieEtablissement: '4',
  typeVoieEtablissement: 'RUE',
  libelleVoieEtablissement: 'DES LILAS',
  codePostalEtablissement: '33000',
  libelleCommuneEtablissement: 'BORDEAUX',
  coordonneeLambertAbscisseEtablissement: '417241.5',
  coordonneeLambertOrdonneeEtablissement: '6421813.2',
  enseigne1Etablissement: '',
  denominationUsuelleEtablissement: '',
  ...s,
});
const unite = (s: Partial<UniteLegaleSirene> = {}): UniteLegaleSirene => ({
  siren: SIRET.slice(0, 9),
  etatAdministratifUniteLegale: 'A',
  statutDiffusionUniteLegale: 'O',
  denominationUniteLegale: 'DUPONT PLOMBERIE',
  categorieJuridiqueUniteLegale: '5499',
  ...s,
});

describe('rattachement des codes NAF aux métiers du catalogue', () => {
  const catalogue = JSON.parse(
    readFileSync(
      fileURLToPath(new URL('../../../../docs/data/recherche-intentions.json', import.meta.url)),
      'utf8',
    ),
  ) as { metiers: Record<string, unknown> };

  it('chaque métier cité existe dans le catalogue du site', () => {
    for (const metiers of Object.values(METIERS_PAR_NAF)) {
      expect(metiers.length).toBeGreaterThan(0);
      for (const m of metiers) expect(catalogue.metiers, m).toHaveProperty(m);
    }
  });
  it('plomberie, couverture, peinture ; écriture avec ou sans point', () => {
    expect(metiersDuNaf('43.22A')).toEqual(['plombier']);
    expect(metiersDuNaf('4391B')).toEqual(['couvreur', 'zingueur']);
    expect(metiersDuNaf('43.34z')[0]).toBe('peintre');
  });
  it('hors bâtiment : aucun métier', () => {
    expect(metiersDuNaf('56.10A')).toEqual([]);
    expect(metiersDuNaf(undefined)).toEqual([]);
  });
});

describe('position : Lambert 93 → latitude / longitude', () => {
  it('Bordeaux, à moins de 100 m', () => {
    const p = lambert93VersWgs84(417241.5, 6421813.2)!;
    expect(p.latitude).toBeCloseTo(44.8378, 2);
    expect(p.longitude).toBeCloseTo(-0.5792, 2);
  });
  it('coordonnées absentes ou hors de France : rien', () => {
    expect(lambert93VersWgs84(NaN, 6421813)).toBeUndefined();
    expect(lambert93VersWgs84(0, 0)).toBeUndefined();
  });
});

describe('une entreprise à partir du répertoire Sirene', () => {
  it('établissement actif du bâtiment : fiche complète, sans email ni téléphone', () => {
    expect(entrepriseDepuisSirene(etablissement(), unite())).toEqual({
      siret: SIRET,
      siren: SIRET.slice(0, 9),
      nom: 'DUPONT PLOMBERIE',
      adresse: '4 RUE DES LILAS',
      codePostal: '33000',
      commune: 'BORDEAUX',
      departement: '33',
      geo: { latitude: expect.any(Number), longitude: expect.any(Number) },
      metiers: ['plombier'],
      metierPrincipal: 'plombier',
      sources: ['sirene'],
      codeNaf: '43.22A',
      codeNaf25: '43.22G',
      entrepreneurIndividuel: false,
      contact: 'sans_email',
    });
  });

  it('nom : enseigne, sinon dénomination, sinon prénom et nom de l’entrepreneur', () => {
    expect(
      entrepriseDepuisSirene(etablissement({ enseigne1Etablissement: 'ALLO PLOMBIER' }), unite())!
        .nom,
    ).toBe('ALLO PLOMBIER');
    const ei = entrepriseDepuisSirene(
      etablissement(),
      unite({
        denominationUniteLegale: '',
        categorieJuridiqueUniteLegale: '1000',
        prenomUsuelUniteLegale: 'JEAN',
        nomUniteLegale: 'DUPONT',
        nomUsageUniteLegale: '',
      }),
    )!;
    expect(ei.nom).toBe('JEAN DUPONT');
    expect(ei.entrepreneurIndividuel).toBe(true);
  });

  it('écartés : fermé, cessée, hors bâtiment, sans commune, SIRET invalide', () => {
    expect(
      entrepriseDepuisSirene(etablissement({ etatAdministratifEtablissement: 'F' }), unite()),
    ).toBeNull();
    expect(
      entrepriseDepuisSirene(etablissement(), unite({ etatAdministratifUniteLegale: 'C' })),
    ).toBeNull();
    expect(
      entrepriseDepuisSirene(etablissement({ activitePrincipaleEtablissement: '56.10A' }), unite()),
    ).toBeNull();
    expect(
      entrepriseDepuisSirene(etablissement({ codePostalEtablissement: '' }), unite()),
    ).toBeNull();
    expect(entrepriseDepuisSirene(etablissement({ siret: '12345678901234' }), unite())).toBeNull();
  });

  it('diffusion partielle (établissement ou entreprise) : jamais importée', () => {
    expect(
      entrepriseDepuisSirene(etablissement({ statutDiffusionEtablissement: 'P' }), unite()),
    ).toBeNull();
    expect(
      entrepriseDepuisSirene(etablissement(), unite({ statutDiffusionUniteLegale: 'P' })),
    ).toBeNull();
    expect(entrepriseDepuisSirene(etablissement(), undefined)).toBeNull();
  });

  it('activité hors liste mais métiers connus par une autre source : gardée avec ces métiers', () => {
    const e = entrepriseDepuisSirene(
      etablissement({ activitePrincipaleEtablissement: '47.52A' }),
      unite(),
      ['menuisier'],
    )!;
    expect(e.metiers).toEqual(['menuisier']);
    expect(e.codeNaf).toBe('47.52A');
  });

  it('nom masqué ou introuvable : écartée', () => {
    expect(
      entrepriseDepuisSirene(etablissement(), unite({ denominationUniteLegale: '[ND]' })),
    ).toBeNull();
  });
});
