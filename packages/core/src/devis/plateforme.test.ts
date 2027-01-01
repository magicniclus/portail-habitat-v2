import { describe, expect, it } from 'vitest';
import {
  encaissementPlateforme,
  etatFinal,
  etatPlateforme,
  LIBELLES_ETAT_PLATEFORME,
} from './plateforme';

describe('plateforme agréée : état d’une facture transmise', () => {
  it('le statut le plus avancé l’emporte ; refus et erreur passent devant', () => {
    expect(etatPlateforme([])).toBe('deposee');
    expect(etatPlateforme(['api:uploaded', 'api:validated'])).toBe('deposee');
    expect(etatPlateforme(['api:uploaded', 'fr:200', 'fr:201'])).toBe('transmise');
    expect(etatPlateforme(['fr:201', 'fr:202', 'fr:203'])).toBe('recue');
    expect(etatPlateforme(['fr:201', 'fr:205'])).toBe('acceptee');
    expect(etatPlateforme(['fr:205', 'fr:207'])).toBe('litige');
    expect(etatPlateforme(['fr:201', 'fr:210'])).toBe('refusee');
    expect(etatPlateforme(['api:uploaded', 'api:invalid'])).toBe('erreur');
    expect(etatPlateforme(['fr:210', 'fr:212'])).toBe('encaissee');
    expect(LIBELLES_ETAT_PLATEFORME.encaissee.libelle).toBe('Encaissement déclaré');
    expect(etatFinal('encaissee') && etatFinal('refusee') && etatFinal('erreur')).toBe(true);
    expect(etatFinal('transmise')).toBe(false);
  });

  it('encaissement : TTC par taux de TVA, au jour du paiement ; franchise au taux 0', () => {
    const lignes = [
      { designation: 'a', quantite: 1, unite: 'u', puHtCentimes: 100000, tva: 10 as const },
      { designation: 'b', quantite: 1, unite: 'u', puHtCentimes: 50000, tva: 20 as const },
    ];
    const jour = new Date('2027-02-03T10:00:00Z');
    const mention = (amount: string, value_percent: string) => ({
      type_code: 'MEN',
      amount,
      currency_code: 'EUR',
      value_percent,
      date: '2027-02-03',
    });
    expect(encaissementPlateforme({ lignes, remisePct: 10 }, false, jour)).toEqual([
      { reported_data: [mention('990.00', '10'), mention('540.00', '20')] },
    ]);
    expect(encaissementPlateforme({ lignes, remisePct: 0 }, true, jour)).toEqual([
      { reported_data: [mention('1500.00', '0')] },
    ]);
  });
});
