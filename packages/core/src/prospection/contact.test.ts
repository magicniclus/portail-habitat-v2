import { describe, expect, it } from 'vitest';
import { contactApresVerification } from './contact';

describe('état du contact après vérification au répertoire', () => {
  it('email présent et entreprise sans réserve : contactable', () => {
    expect(contactApresVerification('a_verifier', 'contactable')).toBe('contactable');
  });
  it('email présent mais réserve du répertoire : la réserve l’emporte', () => {
    for (const v of [
      'fermee',
      'opposition',
      'opposition_inconnue',
      'diffusion_partielle',
      'introuvable',
    ] as const) {
      expect(contactApresVerification('a_verifier', v)).toBe(v);
    }
  });
  it('sans email ou email partagé : reste tel quel, sauf fermeture', () => {
    expect(contactApresVerification('sans_email', 'contactable')).toBe('sans_email');
    expect(contactApresVerification('email_partage', 'opposition')).toBe('email_partage');
    expect(contactApresVerification('sans_email', 'fermee')).toBe('fermee');
    // Diffusion partielle ou introuvable : mémorisé même sans email, la fiche ne doit pas exister.
    expect(contactApresVerification('sans_email', 'diffusion_partielle')).toBe(
      'diffusion_partielle',
    );
    expect(contactApresVerification('email_partage', 'introuvable')).toBe('introuvable');
  });
  it('pas encore vérifiée : jamais contactable', () => {
    expect(contactApresVerification('a_verifier', undefined)).toBe('a_verifier');
  });
  it('désinscription et rebond sont définitifs', () => {
    expect(contactApresVerification('a_verifier', 'contactable', 'desinscrit')).toBe('desinscrit');
    expect(contactApresVerification('a_verifier', 'contactable', 'rebond')).toBe('rebond');
    expect(contactApresVerification('a_verifier', 'contactable', 'opposition')).toBe('contactable');
  });
});
