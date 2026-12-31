import { describe, expect, it } from 'vitest';
import { cheminsPublics } from './revalidation';

describe('pages publiques à rafraîchir quand une fiche change de visibilité', () => {
  it('la fiche et les listes métier + ville de son siège, sans doublon', () => {
    expect(
      cheminsPublics('dupont-plomberie', {
        metierPrincipal: 'plombier',
        metiers: ['plombier', 'chauffagiste'],
        adresseSiege: { ville: 'Saint-Étienne' },
      }),
    ).toEqual([
      '/artisans/dupont-plomberie',
      '/metiers/plombier/saint-etienne',
      '/metiers/chauffagiste/saint-etienne',
    ]);
  });
  it('sans ville ni métier : la fiche seule', () => {
    expect(cheminsPublics('x', {})).toEqual(['/artisans/x']);
  });
});
