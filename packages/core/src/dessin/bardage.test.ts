import { describe, expect, it } from 'vitest';
import { revetement } from '../schemas/dessinScene';
import { LARGEUR_JOINT_DEBOUT, reglagesBardage, reglerBardage } from './revetements';

/** Bardage (29/12/2026, demande du propriétaire) : sens de pose et joint debout. */
const bois = { famille: 'bardage' as const, materiauId: 'ba-bois', couleur: '#9c7a55' };

describe('réglages du bardage', () => {
  it('horizontal sans joint debout par défaut', () => {
    expect(reglagesBardage(bois)).toEqual({ sens: 'horizontal', jointDebout: false });
  });
  it('vertical : lames tournées d’un quart de tour ; joint debout : marqué', () => {
    const v = reglerBardage(bois, { sens: 'vertical', jointDebout: true });
    expect(v).toMatchObject({ ...bois, orientation: 900, jointDebout: true });
    expect(reglagesBardage(v)).toEqual({ sens: 'vertical', jointDebout: true });
    // Retour à l'horizontal sans joint debout : plus aucune trace des réglages.
    const h = reglerBardage(v, { sens: 'horizontal', jointDebout: false });
    expect(h).toEqual(bois);
    // Un seul réglage changé : l'autre est gardé.
    expect(reglagesBardage(reglerBardage(v, { jointDebout: false }))).toEqual({
      sens: 'vertical',
      jointDebout: false,
    });
  });
  it('le revêtement réglé reste valide pour le schéma du plan ; panneau de joint debout réaliste', () => {
    expect(
      revetement.safeParse(reglerBardage(bois, { sens: 'vertical', jointDebout: true })).success,
    ).toBe(true);
    expect(LARGEUR_JOINT_DEBOUT).toBeGreaterThanOrEqual(300);
    expect(LARGEUR_JOINT_DEBOUT).toBeLessThanOrEqual(600);
  });
});
