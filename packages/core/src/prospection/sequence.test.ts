import { describe, expect, it } from 'vitest';
import { creneauEnvoi, etapeProspection, tailleLot, ETAPES_PROSPECTION } from './sequence';

const J = 86_400_000;
// Mardi 8 décembre 2026, 10 h à Paris (9 h UTC en hiver).
const MARDI_10H = Date.UTC(2026, 11, 8, 9);

describe('séquence de prospection', () => {
  it('un email puis deux relances, à 5 puis 7 jours, et plus rien', () => {
    expect(ETAPES_PROSPECTION.map((e) => e.modele)).toEqual([
      'prospection-fiche',
      'prospection-relance-1',
      'prospection-relance-2',
    ]);
    expect(etapeProspection(0, MARDI_10H)).toEqual({
      modele: 'prospection-fiche',
      suivantLe: MARDI_10H + 5 * J,
    });
    expect(etapeProspection(1, MARDI_10H)).toEqual({
      modele: 'prospection-relance-1',
      suivantLe: MARDI_10H + 7 * J,
    });
    expect(etapeProspection(2, MARDI_10H)).toEqual({ modele: 'prospection-relance-2' });
    expect(etapeProspection(3, MARDI_10H)).toBeNull();
    expect(etapeProspection(-1, MARDI_10H)).toBeNull();
  });

  it('créneau : du lundi au vendredi, de 9 h à 17 h, heure de Paris', () => {
    expect(creneauEnvoi(MARDI_10H)).toEqual({ ouvert: true, passagesRestants: 7 });
    expect(creneauEnvoi(Date.UTC(2026, 11, 8, 7, 59)).ouvert).toBe(false); // 8 h 59
    expect(creneauEnvoi(Date.UTC(2026, 11, 8, 15, 30))).toEqual({
      ouvert: true,
      passagesRestants: 1,
    });
    expect(creneauEnvoi(Date.UTC(2026, 11, 8, 16)).ouvert).toBe(false); // 17 h
    expect(creneauEnvoi(Date.UTC(2026, 11, 12, 9)).ouvert).toBe(false); // samedi
    expect(creneauEnvoi(Date.UTC(2026, 11, 13, 9)).ouvert).toBe(false); // dimanche
    // Été : 10 h à Paris = 8 h UTC.
    expect(creneauEnvoi(Date.UTC(2026, 6, 7, 8)).ouvert).toBe(true);
  });

  it('lot : le reste du jour réparti sur les passages restants, jamais plus que le reste', () => {
    expect(tailleLot(200, 8)).toBe(25);
    expect(tailleLot(10, 8)).toBe(2);
    expect(tailleLot(3, 1)).toBe(3);
    expect(tailleLot(0, 5)).toBe(0);
    expect(tailleLot(-4, 5)).toBe(0);
    expect(tailleLot(5000, 1)).toBe(300);
  });
});
