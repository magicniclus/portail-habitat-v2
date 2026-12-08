import { describe, expect, it } from 'vitest';
import { etatEntreprise, lireEtat } from './etatEntreprise';

const RANG = 5_000_000; // avant 2020 : rang d'attente
const ECHEANCE = Date.UTC(2026, 11, 20);

describe('état d’une entreprise de la liste', () => {
  it('retrait et reprise passent avant tout', () => {
    expect(etatEntreprise({ retrait: { le: 1 }, artisanId: 'a', contact: 'contactable' })).toBe(
      'retiree',
    );
    expect(etatEntreprise({ artisanId: 'a', contact: 'contactable', sequence: {} })).toBe(
      'revendiquee',
    );
  });
  it('non contactable, à contacter, en séquence, terminée', () => {
    expect(etatEntreprise({ contact: 'sans_email' })).toBe('non_contactable');
    expect(etatEntreprise({ contact: 'contactable', aContacterLe: RANG })).toBe('a_contacter');
    expect(etatEntreprise({ contact: 'contactable', sequence: {}, aContacterLe: ECHEANCE })).toBe(
      'en_sequence',
    );
    expect(etatEntreprise({ contact: 'contactable', sequence: {} })).toBe('terminee');
  });
  it('lit un état de l’adresse, rien d’autre', () => {
    expect(lireEtat('a_contacter')).toBe('a_contacter');
    expect(lireEtat('n’importe quoi')).toBeUndefined();
    expect(lireEtat(undefined)).toBeUndefined();
  });
});
