import { describe, expect, it } from 'vitest';
import { NOMS_DEPARTEMENTS, nomDepartement } from './departements';

describe('noms des départements', () => {
  it('métropole, Corse et outre-mer ; code inconnu rendu tel quel', () => {
    expect(Object.keys(NOMS_DEPARTEMENTS)).toHaveLength(101);
    expect(nomDepartement('33')).toBe('Gironde');
    expect(nomDepartement('2A')).toBe('Corse-du-Sud');
    expect(nomDepartement('974')).toBe('La Réunion');
    expect(nomDepartement('95')).toBe('Val-d’Oise');
    expect(nomDepartement('99')).toBe('99');
  });
});
