import { describe, expect, it } from 'vitest';
import { toiture as schemaToiture, type Niveau } from '../schemas/dessinScene';
import { niveauMaquette, ok } from './aidesTest';
import { appliquerRevetement } from './commandes';
import { revetementDe } from './revetements';
import { revetementDuPignon } from './pignons';
import { toit3D } from './toits3d';

/** Pignons peignables (28/12/2026) : rattachés au mur en dessous, face extérieure. */
const n = niveauMaquette();
const deuxPans: Niveau = {
  ...n,
  toiture: schemaToiture.parse({ type: 'deux_pans', pentes: [450], debord: 0 }),
};
const brique = { famille: 'peinture' as const, couleur: '#a5522c' };
const ocre = { famille: 'peinture' as const, couleur: '#d9a441' };

describe('pignons rattachés à leur mur', () => {
  it('chaque fermeture sous le toit connaît son mur et sa face (ou rien pour une joue)', () => {
    const t = toit3D(deuxPans)!;
    expect(t.originesMurs).toHaveLength(t.murs.length);
    const pignons = t.originesMurs.filter((o) => o !== null);
    // Deux pignons au moins (un à chaque bout du faîtage), tous sur des murs de la maquette.
    expect(pignons.length).toBeGreaterThanOrEqual(2);
    for (const o of pignons) expect(n.murs.some((m) => m.id === o!.murId)).toBe(true);
  });

  it('couleur du pignon : celle de la façade en dessous, sauf pignon peint à part', () => {
    const t = toit3D(deuxPans)!;
    const o = t.originesMurs.find((x) => x !== null)!;
    const facade = ok(
      appliquerRevetement(deuxPans, { genre: 'mur', murId: o.murId, face: o.face }, brique),
    );
    expect(revetementDuPignon(facade, o)).toEqual(brique);
    const peint = ok(appliquerRevetement(facade, { genre: 'pignon', murId: o.murId }, ocre));
    expect(revetementDuPignon(peint, o)).toEqual(ocre);
    expect(revetementDe(peint, { genre: 'pignon', murId: o.murId })).toEqual(ocre);
    // La façade, elle, ne change pas.
    expect(revetementDe(peint, { genre: 'mur', murId: o.murId, face: o.face })).toEqual(brique);
    expect(appliquerRevetement(deuxPans, { genre: 'pignon', murId: 'm_absent' }, ocre).ok).toBe(
      false,
    );
  });
});
