import { describe, expect, it } from 'vitest';
import { entreeCreerCodePromo } from '../schemas';
import { libelleDureeCode, parametresStripeCode } from './codesPromo';

// Mercredi 9 décembre 2026, 10 h à Paris.
const T0 = Date.UTC(2026, 11, 9, 9);

describe('codes promo du back-office (PAIEMENTS §4 bis)', () => {
  it('code à 100 % pour toujours, 20 utilisations : coupon « forever », code limité', () => {
    const p = parametresStripeCode(
      { code: 'TEST100', pourcentage: 100, duree: 'forever', maxUtilisations: 20 },
      T0,
    );
    expect(p.coupon).toEqual({
      percent_off: 100,
      duration: 'forever',
      name: 'TEST100 (−100 %)',
      metadata: { source: 'admin' },
    });
    expect(p.promotion).toEqual({
      code: 'TEST100',
      max_redemptions: 20,
      metadata: { source: 'admin' },
    });
    expect(p.expireLe).toBeUndefined();
  });

  it('code de 3 mois à −50 % jusqu’au 31 décembre : durée en mois et fin à minuit, heure de Paris', () => {
    const p = parametresStripeCode(
      { code: 'NOEL50', pourcentage: 50, duree: 'repeating', dureeMois: 3, expireLe: '2026-12-31' },
      T0,
    );
    expect(p.coupon).toMatchObject({ duration: 'repeating', duration_in_months: 3 });
    // Fin du 31 décembre = minuit du 1er janvier à Paris (UTC+1).
    expect(p.expireLe).toBe(Date.UTC(2026, 11, 31, 23));
    expect(p.promotion).toEqual({
      code: 'NOEL50',
      expires_at: Date.UTC(2026, 11, 31, 23) / 1000,
      metadata: { source: 'admin' },
    });
  });

  it('une date de fin déjà passée est refusée', () => {
    expect(() =>
      parametresStripeCode(
        { code: 'VIEUX10', pourcentage: 10, duree: 'once', expireLe: '2026-12-01' },
        T0,
      ),
    ).toThrow('La date de fin doit être dans le futur.');
  });

  it('libellé de la durée', () => {
    expect(libelleDureeCode('once')).toBe('1er mois');
    expect(libelleDureeCode('repeating', 6)).toBe('6 mois');
    expect(libelleDureeCode('forever')).toBe('toujours');
  });

  describe('schéma de création', () => {
    const ok = { code: 'test100', pourcentage: 100, duree: 'forever', maxUtilisations: 20 };
    it('code mis en majuscules, utilisations facultatives', () => {
      expect(entreeCreerCodePromo.parse(ok)).toMatchObject({ code: 'TEST100' });
      const { maxUtilisations: _m, ...sansMax } = ok;
      expect(entreeCreerCodePromo.safeParse(sansMax).success).toBe(true);
    });
    it('refuse un code mal formé, un pourcentage hors bornes, une durée en mois manquante', () => {
      expect(entreeCreerCodePromo.safeParse({ ...ok, code: 'AB' }).success).toBe(false);
      expect(entreeCreerCodePromo.safeParse({ ...ok, code: 'TEST 100' }).success).toBe(false);
      expect(entreeCreerCodePromo.safeParse({ ...ok, pourcentage: 0 }).success).toBe(false);
      expect(entreeCreerCodePromo.safeParse({ ...ok, pourcentage: 101 }).success).toBe(false);
      expect(entreeCreerCodePromo.safeParse({ ...ok, duree: 'repeating' }).success).toBe(false);
      expect(
        entreeCreerCodePromo.safeParse({ ...ok, duree: 'repeating', dureeMois: 3 }).success,
      ).toBe(true);
      expect(entreeCreerCodePromo.safeParse({ ...ok, expireLe: '31/12/2026' }).success).toBe(false);
    });
  });
});
