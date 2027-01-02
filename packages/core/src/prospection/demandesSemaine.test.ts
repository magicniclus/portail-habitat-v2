import { describe, expect, it } from 'vitest';
import {
  compterDemandesParDepartement,
  demandesAMontrer,
  SEUIL_DEMANDES_SEMAINE,
} from './demandesSemaine';

describe('demandes des 7 derniers jours par département', () => {
  it('compte par département (Corse et outre-mer compris), sans spam ni annulées', () => {
    expect(
      compterDemandesParDepartement([
        { codePostal: '33000', statut: 'nouvelle' },
        { codePostal: '33700', statut: 'attribuee' },
        { codePostal: '20090', statut: 'nouvelle' },
        { codePostal: '20200', statut: 'nouvelle' },
        { codePostal: '97400', statut: 'signee' },
        { codePostal: '33000', statut: 'spam' },
        { codePostal: '33000', statut: 'annulee' },
        { codePostal: 'abc' },
        {},
      ]),
    ).toEqual({ '33': 2, '2A': 1, '2B': 1, '974': 1 });
  });

  it('montre le nombre seulement à partir du seuil', () => {
    const comptes = { '33': SEUIL_DEMANDES_SEMAINE, '24': SEUIL_DEMANDES_SEMAINE - 1 };
    expect(demandesAMontrer(comptes, '33')).toBe(SEUIL_DEMANDES_SEMAINE);
    expect(demandesAMontrer(comptes, '24')).toBeUndefined();
    expect(demandesAMontrer(comptes, '75')).toBeUndefined();
    expect(demandesAMontrer(comptes, undefined)).toBeUndefined();
  });
});
