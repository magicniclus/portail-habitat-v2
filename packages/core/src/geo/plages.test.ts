import { describe, expect, it } from 'vitest';
import { distanceKm } from '../matching/filtres';
import { encoderGeohash } from './geohash';
import { plagesGeohash } from './plages';

const BORDEAUX = { latitude: 44.8378, longitude: -0.5792 };

// Générateur déterministe (pas de Math.random dans les tests).
function hasard(graine: number) {
  let s = graine;
  return () => {
    s = (s * 1_103_515_245 + 12_345) % 2 ** 31;
    return s / 2 ** 31;
  };
}

describe('plagesGeohash', () => {
  it('9 plages au plus, bornes ordonnées', () => {
    const p = plagesGeohash(BORDEAUX, 30);
    expect(p.length).toBeGreaterThan(0);
    expect(p.length).toBeLessThanOrEqual(9);
    for (const [debut, fin] of p) expect(debut < fin).toBe(true);
  });

  it.each([5, 10, 30, 60])('tout point à moins de %i km tombe dans une plage', (rayon) => {
    const plages = plagesGeohash(BORDEAUX, rayon);
    const h = hasard(rayon);
    let testes = 0;
    while (testes < 400) {
      const p = {
        latitude: BORDEAUX.latitude + (h() - 0.5) * (rayon / 50),
        longitude: BORDEAUX.longitude + (h() - 0.5) * (rayon / 35),
      };
      if (distanceKm(BORDEAUX, p) > rayon) continue;
      testes++;
      const g = encoderGeohash(p.latitude, p.longitude);
      expect(plages.some(([d, f]) => g >= d && g < f)).toBe(true);
    }
  });

  it('un point lointain (Paris) est hors de toutes les plages à 30 km', () => {
    const g = encoderGeohash(48.8566, 2.3522);
    expect(plagesGeohash(BORDEAUX, 30).some(([d, f]) => g >= d && g < f)).toBe(false);
  });

  // Cas limites (repris de geofire-common) : antiméridien, pôles, très grands rayons.
  const couvre = (
    centre: { latitude: number; longitude: number },
    rayon: number,
    lat: number,
    lon: number,
  ) => {
    const g = encoderGeohash(lat, lon);
    return plagesGeohash(centre, rayon).some(([d, f]) => g >= d && g < f);
  };

  it('de part et d’autre de l’antiméridien : les points des deux côtés sont couverts', () => {
    expect(couvre({ latitude: -17.7, longitude: 179.95 }, 20, -17.7, -179.95)).toBe(true);
    expect(couvre({ latitude: -17.7, longitude: -179.95 }, 20, -17.7, 179.95)).toBe(true);
  });

  it('près d’un pôle : plages élargies à toutes les longitudes de la moitié du centre', () => {
    expect(couvre({ latitude: 89.99, longitude: 0 }, 30, 89.95, 120)).toBe(true);
    expect(couvre({ latitude: -89.99, longitude: 0 }, 30, -89.95, 60)).toBe(true);
  });

  it('très grand rayon (3 000 km) : plages larges, Paris couvert depuis Bordeaux', () => {
    const p = plagesGeohash(BORDEAUX, 3_000);
    expect(p.every(([d]) => d.length <= 2)).toBe(true);
    expect(couvre(BORDEAUX, 3_000, 48.8566, 2.3522)).toBe(true);
  });

  it('rayon nul, même au pôle : une plage qui contient le centre', () => {
    expect(couvre({ latitude: 90, longitude: 0 }, 0, 90, 0)).toBe(true);
    expect(couvre(BORDEAUX, 0, BORDEAUX.latitude, BORDEAUX.longitude)).toBe(true);
  });
});
