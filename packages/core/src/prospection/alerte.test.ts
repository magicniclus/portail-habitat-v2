import { describe, expect, it } from 'vitest';
import { ALERTES_MAX_PAR_PROJET, RAYON_ALERTE_KM, entreprisesAAlerter } from './alerte';

const T = Date.UTC(2026, 11, 8, 10);
const H = 3_600_000;
const BORDEAUX = { latitude: 44.8378, longitude: -0.5792 };
// Libourne : environ 28 km de Bordeaux. Arcachon : environ 51 km. Toulouse : environ 210 km.
const LIBOURNE = { latitude: 44.9153, longitude: -0.2439 };
const ARCACHON = { latitude: 44.6523, longitude: -1.1785 };
const TOULOUSE = { latitude: 43.6045, longitude: 1.444 };

const projet = { numero: 1750, geo: BORDEAUX, metiersIds: ['plombier', 'carreleur'] };
const e = (siret: string, s: Record<string, unknown> = {}) => ({
  siret,
  email: `contact@${siret}.test`,
  contact: 'contactable',
  geo: LIBOURNE,
  metiers: ['plombier'],
  publication: { etat: 'publiee' },
  ...s,
});
const sirets = (liste: unknown[]) =>
  entreprisesAAlerter(liste as never, projet, T).map((x) => x.siret);

describe('alerte « une demande près de chez vous »', () => {
  it(`rayon de ${RAYON_ALERTE_KM} km à vol d'oiseau, la plus proche d'abord, distance arrondie`, () => {
    const r = entreprisesAAlerter(
      [
        e('3', { geo: ARCACHON }),
        e('2'),
        e('1', { geo: BORDEAUX }),
        e('4', { geo: TOULOUSE }),
      ] as never,
      projet,
      T,
    );
    expect(r.map((x) => x.siret)).toEqual(['1', '2']);
    expect(r[1]!.distanceKm).toBe(28);
    // Sur place : « à moins de 1 km » n'a pas de sens, on dit 1.
    expect(r[0]!.distanceKm).toBe(1);
  });

  it('un métier en commun avec le projet, sinon rien', () => {
    expect(
      sirets([e('1', { metiers: ['couvreur'] }), e('2', { metiers: ['macon', 'carreleur'] })]),
    ).toEqual(['2']);
  });

  it('jamais : sans email, sans position, opposée, désabonnée, inscrite, fiche retirée ou pas en ligne', () => {
    expect(
      sirets([
        e('1', { email: undefined }),
        e('2', { geo: undefined }),
        e('3', { contact: 'opposition' }),
        e('4', { contact: 'desinscrit' }),
        e('5', { artisanId: 'a1' }),
        e('6', { publication: { etat: 'retiree' } }),
        e('7', { publication: { etat: 'attente' } }),
      ]),
    ).toEqual([]);
  });

  it('un projet n’est jamais envoyé deux fois à la même entreprise', () => {
    expect(
      sirets([
        e('1', { sequence: { projets: [1750] } }),
        e('2', { sequence: { projets: [1749] } }),
        e('3', { alerte: { projets: [1750] } }),
      ]),
    ).toEqual(['2']);
  });

  it('une seule alerte par jour et par entreprise, même si plusieurs projets sortent', () => {
    expect(
      sirets([
        e('1', { alerte: { dernierLe: T - 2 * H } }),
        e('2', { alerte: { dernierLe: T - 21 * H } }),
      ]),
    ).toEqual(['2']);
  });

  it(`au plus ${ALERTES_MAX_PAR_PROJET} entreprises par projet, les plus proches`, () => {
    const liste = Array.from({ length: ALERTES_MAX_PAR_PROJET + 20 }, (_, i) => e(String(i)));
    expect(entreprisesAAlerter(liste as never, projet, T)).toHaveLength(ALERTES_MAX_PAR_PROJET);
  });
});
