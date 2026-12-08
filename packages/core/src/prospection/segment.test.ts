import { describe, expect, it } from 'vitest';
import { cibleVide, dansCible, lireDepartements } from './segment';

describe('cible de la prospection', () => {
  it('sans cible, toute la France et tous les métiers', () => {
    expect(cibleVide(undefined)).toBe(true);
    expect(dansCible(undefined, { departement: '69', metiers: ['plombier'] })).toBe(true);
    expect(dansCible({ departements: [], metiers: [] }, {})).toBe(true);
  });
  it('filtre par département', () => {
    const c = { departements: ['69', '01'], metiers: [] };
    expect(dansCible(c, { departement: '69' })).toBe(true);
    expect(dansCible(c, { departement: '75' })).toBe(false);
    expect(dansCible(c, {})).toBe(false);
  });
  it('filtre par métier : un seul métier commun suffit', () => {
    const c = { departements: [], metiers: ['plombier'] };
    expect(dansCible(c, { metiers: ['peintre', 'plombier'] })).toBe(true);
    expect(dansCible(c, { metiers: ['peintre'] })).toBe(false);
  });
  it('département ET métier doivent tous deux correspondre', () => {
    const c = { departements: ['69'], metiers: ['plombier'] };
    expect(dansCible(c, { departement: '69', metiers: ['plombier'] })).toBe(true);
    expect(dansCible(c, { departement: '69', metiers: ['peintre'] })).toBe(false);
    expect(dansCible(c, { departement: '01', metiers: ['plombier'] })).toBe(false);
  });
  it('lit une liste de départements saisie à la main', () => {
    expect(lireDepartements('69, 01 2a;69')).toEqual({
      ok: true,
      departements: ['69', '01', '2A'],
    });
    expect(lireDepartements('')).toEqual({ ok: true, departements: [] });
    expect(lireDepartements('69, Rhône').ok).toBe(false);
  });
});
