import { describe, expect, it } from 'vitest';
import {
  DEPARTEMENTS_GRANDES_VILLES,
  GRANDES_VILLES,
  entreprisesPourAnnuaire,
  entreprisesProches,
  pageEntreprisesIndexee,
  pagesGrandesVilles,
} from './proches';

const BORDEAUX = { latitude: 44.8378, longitude: -0.5792 };
const e = (siret: string, s: Record<string, unknown> = {}) => ({
  siret,
  nom: `ENTREPRISE ${siret.slice(0, 4)}`,
  commune: 'LIBOURNE',
  codePostal: '33500',
  departement: '33',
  geo: { latitude: 44.9153, longitude: -0.2439 },
  metiers: ['plombier'],
  metierPrincipal: 'plombier',
  publication: { etat: 'publiee' as const, priorite: 2, indexable: true },
  contact: 'sans_email',
  email: 'contact@exemple.fr',
  telephone: '+33556000000',
  ...s,
});

describe('entreprises du métier autour d’une ville (annuaire)', () => {
  it('à moins de 50 km, la plus proche d’abord, avec sa distance et le lien de sa fiche', () => {
    const r = entreprisesProches(
      [
        e('73282932000074'),
        e('55210055400013', { commune: 'BORDEAUX', geo: BORDEAUX }),
        e('40483304800022', { commune: 'TOULOUSE', geo: { latitude: 43.6045, longitude: 1.444 } }),
      ],
      BORDEAUX,
      { metier: 'plombier' },
    );
    expect(r.map((x) => [x.commune, x.distanceKm])).toEqual([
      ['Bordeaux', 0],
      ['Libourne', 28],
    ]);
    expect(r[0]!.slug).toBe('entreprise-5521-bordeaux-55210055400013');
  });

  it('aucune coordonnée ne sort : ni email, ni téléphone, ni adresse', () => {
    const [x] = entreprisesProches([e('73282932000074')], BORDEAUX, { metier: 'plombier' });
    expect(Object.keys(x!).sort()).toEqual(['commune', 'distanceKm', 'nom', 'rge', 'slug']);
    expect(JSON.stringify(x)).not.toMatch(/exemple\.fr|\+33/);
  });

  it('jamais : autre métier, fiche pas en ligne, retirée, fermée, entreprise inscrite, sans position', () => {
    expect(
      entreprisesProches(
        [
          e('73282932000074', { metiers: ['couvreur'] }),
          e('55210055400013', { publication: { etat: 'attente', priorite: 2 } }),
          e('40483304800022', { publication: { etat: 'retiree', priorite: 2 } }),
          e('54205118000066', { contact: 'fermee' }),
          e('35600000000048', { artisanId: 'a1' }),
          e('55208131700019', { geo: undefined }),
        ],
        BORDEAUX,
        { metier: 'plombier' },
      ),
    ).toEqual([]);
  });

  it('RGE signalé, les fiches proposées à Google d’abord à distance égale, nombre limité', () => {
    const liste = [
      e('73282932000074', { publication: { etat: 'publiee', priorite: 3, indexable: false } }),
      e('55210055400013', {
        rge: { domaines: ['Isolation'], organismes: ['qualibat'], valideJusquau: '2099-01-01' },
      }),
    ];
    const r = entreprisesProches(liste, BORDEAUX, { metier: 'plombier', limite: 1 });
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ slug: expect.stringContaining('55210055400013'), rge: true });
  });
});

describe('indexation d’une page « métier dans une grande ville » sans artisan inscrit', () => {
  it('grande ville et au moins cinq entreprises listées', () => {
    expect(GRANDES_VILLES).toContain('bordeaux');
    expect(pageEntreprisesIndexee('bordeaux', 5)).toBe(true);
    expect(pageEntreprisesIndexee('bordeaux', 4)).toBe(false);
    expect(pageEntreprisesIndexee('carignan-de-bordeaux', 40)).toBe(false);
  });
});

describe('plan de site : pages « métier dans une grande ville »', () => {
  it('une page par métier assez représenté dans le département de la ville', () => {
    const pages = pagesGrandesVilles({
      '33': { plombier: 10, macon: 9 },
      '13': { peintre: 25 },
      '24': { plombier: 400 },
    });
    expect(pages).toEqual([
      { metier: 'peintre', ville: 'marseille' },
      { metier: 'plombier', ville: 'bordeaux' },
      { metier: 'peintre', ville: 'aix-en-provence' },
    ]);
  });

  it('rien tant qu’aucune fiche n’est en ligne ; un département par grande ville', () => {
    expect(pagesGrandesVilles({})).toEqual([]);
    expect(DEPARTEMENTS_GRANDES_VILLES).toContain('33');
    expect(new Set(DEPARTEMENTS_GRANDES_VILLES).size).toBe(DEPARTEMENTS_GRANDES_VILLES.length);
    expect(GRANDES_VILLES).toHaveLength(50);
  });
});

describe('annuaire : quelques entreprises seulement, pour combler une page presque vide', () => {
  const liste = Array.from({ length: 40 }, (_, i) => ({
    slug: `e-${i}`,
    nom: `E${i}`,
    commune: 'Bordeaux',
    distanceKm: i,
    rge: false,
  }));

  it('peu d’artisans inscrits : les 12 plus proches', () => {
    expect(entreprisesPourAnnuaire(0, liste)).toEqual(liste.slice(0, 12));
    expect(entreprisesPourAnnuaire(5, liste)).toHaveLength(12);
  });

  it('assez d’artisans inscrits : aucune entreprise non inscrite', () => {
    expect(entreprisesPourAnnuaire(6, liste)).toEqual([]);
  });
});
