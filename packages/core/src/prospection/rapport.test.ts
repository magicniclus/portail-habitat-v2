import { describe, expect, it } from 'vitest';
import { lirePeriode, tauxPct, totaux, type JourRapport } from './rapport';

const j = (jour: string, e: number, o = 0, c = 0): JourRapport => ({
  jour,
  envoyes: e,
  delivres: e,
  ouverts: o,
  clics: c,
  rebonds: 0,
  plaintes: 0,
});

describe('rapports de prospection', () => {
  it('additionne les jours', () => {
    expect(totaux([j('2026-12-01', 10, 4, 1), j('2026-12-02', 30, 6, 3)])).toMatchObject({
      envoyes: 40,
      ouverts: 10,
      clics: 4,
    });
    expect(totaux([]).envoyes).toBe(0);
  });
  it('taux à une décimale, vide quand rien n’est parti', () => {
    expect(tauxPct(1, 3)).toBe(33.3);
    expect(tauxPct(0, 0)).toBeNull();
  });
  it('période : seulement 7, 14, 30 ou 90 jours', () => {
    expect(lirePeriode('7')).toBe(7);
    expect(lirePeriode(['90'])).toBe(90);
    expect(lirePeriode('1000')).toBe(30);
    expect(lirePeriode(undefined)).toBe(30);
    expect(lirePeriode('abc')).toBe(30);
  });
});
