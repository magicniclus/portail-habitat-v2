import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DOMAINES_RGE, entreprisesDepuisRge, metiersDuDomaineRge, type LigneRge } from './rge';

const AUJOURDHUI = '2026-12-07';

// SIRET fictifs mais valides (clé de Luhn).
const SIRET_A = '73282932000074';
const SIRET_B = '55210055400013';
const SIRET_C = '40483304800022';

function ligne(surcharge: Partial<LigneRge> = {}): LigneRge {
  return {
    siret: SIRET_A,
    nom_entreprise: 'DUPONT CHAUFFAGE',
    adresse: '4 RUE DES LILAS',
    code_postal: '33000',
    commune: 'BORDEAUX',
    latitude: 44.84,
    longitude: -0.58,
    telephone: '05 56 00 00 00',
    email: 'Contact@Dupont-Chauffage.fr ',
    site_internet: 'http://www.dupont-chauffage.fr',
    domaine: 'Pompe à chaleur : chauffage',
    organisme: 'qualibat',
    particulier: true,
    lien_date_fin: '2027-06-30',
    ...surcharge,
  };
}

describe('rattachement des domaines RGE aux métiers du catalogue', () => {
  const catalogue = JSON.parse(
    readFileSync(
      fileURLToPath(new URL('../../../../docs/data/recherche-intentions.json', import.meta.url)),
      'utf8',
    ),
  ) as { metiers: Record<string, unknown> };

  it('chaque métier cité existe dans le catalogue du site', () => {
    for (const metiers of Object.values(DOMAINES_RGE)) {
      expect(metiers.length).toBeGreaterThan(0);
      for (const m of metiers) expect(catalogue.metiers, m).toHaveProperty(m);
    }
  });

  it('pompe à chaleur → chauffagiste ; fenêtres → menuisier', () => {
    expect(metiersDuDomaineRge('Pompe à chaleur : chauffage')).toEqual(['chauffagiste', 'clim']);
    expect(metiersDuDomaineRge('Fenêtres, volets, portes donnant sur l’extérieur')[0]).toBe(
      'menuisier',
    );
  });

  it('tolère les écarts d’écriture de l’ADEME (apostrophes, espaces doubles, point final)', () => {
    expect(
      metiersDuDomaineRge(
        "Isolation par l'intérieur des murs ou rampants de toitures  ou plafonds",
      ),
    ).toContain('isolation');
    expect(metiersDuDomaineRge('Radiateurs électriques, dont régulation.')).toEqual([
      'electricien',
    ]);
  });

  it('une valeur composée « A; B » donne les métiers des deux', () => {
    expect(
      metiersDuDomaineRge(
        'Audit énergétique Maison individuelle; Audit énergétique Logement collectif',
      ),
    ).toEqual(['thermicien']);
  });

  it('domaine inconnu ou non renseigné → aucun métier', () => {
    expect(metiersDuDomaineRge('Non renseigné')).toEqual([]);
    expect(metiersDuDomaineRge('Un domaine futur')).toEqual([]);
  });
});

describe('une entreprise par SIRET à partir des lignes RGE', () => {
  it('regroupe les qualifications d’un même SIRET et cumule les métiers', () => {
    const { entreprises, bilan } = entreprisesDepuisRge(
      [
        ligne(),
        ligne({ domaine: 'Panneaux solaires photovoltaïques', organisme: 'qualitenr' }),
        ligne({ domaine: 'Pompe à chaleur : chauffage', lien_date_fin: '2028-01-01' }),
      ],
      AUJOURDHUI,
    );
    expect(entreprises).toHaveLength(1);
    const e = entreprises[0]!;
    expect(e.siret).toBe(SIRET_A);
    expect(e.siren).toBe(SIRET_A.slice(0, 9));
    expect(e.metiers).toEqual(['chauffagiste', 'clim', 'enr', 'electricien']);
    expect(e.metierPrincipal).toBe('chauffagiste');
    expect(e.rge.domaines).toEqual([
      'Pompe à chaleur : chauffage',
      'Panneaux solaires photovoltaïques',
    ]);
    expect(e.rge.organismes).toEqual(['qualibat', 'qualitenr']);
    expect(e.rge.valideJusquau).toBe('2028-01-01');
    expect(bilan.lignes).toBe(3);
    expect(bilan.entreprises).toBe(1);
  });

  it('le métier principal est celui que le plus de qualifications désignent', () => {
    const { entreprises } = entreprisesDepuisRge(
      [
        ligne({ domaine: 'Panneaux solaires photovoltaïques' }),
        ligne({ domaine: 'Isolation des combles perdus' }),
        ligne({ domaine: 'Isolation des planchers bas' }),
      ],
      AUJOURDHUI,
    );
    expect(entreprises[0]!.metierPrincipal).toBe('isolation');
  });

  it('normalise email, site, téléphone, département et position', () => {
    const e = entreprisesDepuisRge([ligne({ code_postal: '20200' })], AUJOURDHUI).entreprises[0]!;
    expect(e.email).toBe('contact@dupont-chauffage.fr');
    expect(e.siteWeb).toBe('https://www.dupont-chauffage.fr');
    expect(e.telephone).toBe('+33556000000');
    expect(e.departement).toBe('2B');
    expect(e.geo).toEqual({ latitude: 44.84, longitude: -0.58 });
    expect(e.nom).toBe('DUPONT CHAUFFAGE');
    expect(e.sources).toEqual(['rge']);
  });

  it('email, site ou téléphone inexploitables : champ absent, entreprise gardée', () => {
    const e = entreprisesDepuisRge(
      [
        ligne({
          email: 'pas un email',
          site_internet: 'néant',
          telephone: '00',
          latitude: undefined,
        }),
      ],
      AUJOURDHUI,
    ).entreprises[0]!;
    expect(e.email).toBeUndefined();
    expect(e.siteWeb).toBeUndefined();
    expect(e.telephone).toBeUndefined();
    expect(e.geo).toBeUndefined();
  });

  it('ignore les qualifications échues ; sans qualification valide, l’entreprise est écartée', () => {
    const { entreprises, bilan } = entreprisesDepuisRge(
      [
        ligne({ lien_date_fin: '2026-12-06' }),
        ligne({ siret: SIRET_B, lien_date_fin: '2026-12-07' }),
      ],
      AUJOURDHUI,
    );
    expect(entreprises.map((e) => e.siret)).toEqual([SIRET_B]);
    expect(bilan.ecartees.qualificationEchue).toBe(1);
  });

  it('historique : une ancienne entreprise RGE est gardée, avec sa date de validité passée', () => {
    const { entreprises, bilan } = entreprisesDepuisRge(
      [
        ligne({ lien_date_fin: '2021-03-31' }),
        ligne({ siret: SIRET_B, lien_date_fin: '2030-01-01' }),
      ],
      AUJOURDHUI,
      { anciennes: true },
    );
    expect(entreprises).toHaveLength(2);
    expect(entreprises.find((e) => e.siret !== SIRET_B)!.rge.valideJusquau).toBe('2021-03-31');
    expect(bilan.ecartees.qualificationEchue).toBe(0);
  });

  it('écarte un SIRET invalide et une entreprise sans métier du catalogue', () => {
    const { entreprises, bilan } = entreprisesDepuisRge(
      [ligne({ siret: '12345678901234' }), ligne({ siret: SIRET_B, domaine: 'Inconnu' })],
      AUJOURDHUI,
    );
    expect(entreprises).toEqual([]);
    expect(bilan.ecartees.siretInvalide).toBe(1);
    expect(bilan.ecartees.sansMetier).toBe(1);
  });

  it('un email partagé par plusieurs établissements n’est contactable qu’une fois', () => {
    const { entreprises, bilan } = entreprisesDepuisRge(
      [
        ligne({ siret: SIRET_B, email: 'siege@reseau.fr' }),
        ligne({ siret: SIRET_A, email: 'siege@reseau.fr' }),
        ligne({ siret: SIRET_C, email: 'SIEGE@reseau.fr' }),
      ],
      AUJOURDHUI,
    );
    expect(entreprises).toHaveLength(3);
    const contactables = entreprises.filter((e) => e.contact === 'a_verifier');
    expect(contactables.map((e) => e.siret)).toEqual([SIRET_C]);
    expect(entreprises.filter((e) => e.contact === 'email_partage')).toHaveLength(2);
    expect(bilan.emailsPartages).toBe(2);
  });

  it('sans email : fiche créée, mais pas de contact possible', () => {
    const { entreprises, bilan } = entreprisesDepuisRge([ligne({ email: '' })], AUJOURDHUI);
    expect(entreprises[0]!.contact).toBe('sans_email');
    expect(bilan.sansEmail).toBe(1);
  });

  it('résultat stable : trié par SIRET, quel que soit l’ordre des lignes', () => {
    const a = entreprisesDepuisRge([ligne({ siret: SIRET_B }), ligne()], AUJOURDHUI).entreprises;
    const b = entreprisesDepuisRge([ligne(), ligne({ siret: SIRET_B })], AUJOURDHUI).entreprises;
    expect(a).toEqual(b);
    expect(a.map((e) => e.siret)).toEqual([SIRET_B, SIRET_A]);
  });
});
