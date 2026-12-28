import { describe, expect, it } from 'vitest';
import type { Mur } from '../schemas/dessinScene';
import { contexteTest, niveauMaquette, ok } from './aidesTest';
import { detecterPieces, synchroniserPieces } from './pieces';
import { facesDeLaPiece, revetirMursDeLaPiece } from './revetements';
import { faceSousLePoint, ligneDeFace, panDeMur, pansDeFace, revetirPan } from './troncons';

const ctx = contexteTest();
// Maquette : mur du haut de (150, 150) à (10 450, 150), intérieur côté y > 150 (face a).
const base = niveauMaquette(ctx);
const fond = base.murs[0]!;
const cloison: Mur = {
  ...fond,
  id: 'm_cloison',
  a: { x: 4150, y: 150 },
  b: { x: 4150, y: 8450 },
  epaisseur: 100,
};
const n = { ...base, murs: [...base.murs, cloison] };
const sauge = { famille: 'peinture' as const, couleur: '#b5c4b1' };

describe('pans de mur (DES-25)', () => {
  it('ligne d’une face : toute la face entre ses angles, ou le seul pan visé', () => {
    const ep = fond.epaisseur / 2;
    // Face intérieure (a), raccordée en onglet : d'angle intérieur à angle intérieur.
    expect(ligneDeFace(n, fond.id, 'a')).toEqual([
      { x: 150 + ep, y: 150 + ep },
      { x: 10_450 - ep, y: 150 + ep },
    ]);
    // Face extérieure (b) : d'angle extérieur à angle extérieur.
    expect(ligneDeFace(n, fond.id, 'b')).toEqual([
      { x: 150 - ep, y: 150 - ep },
      { x: 10_450 + ep, y: 150 - ep },
    ]);
    // Pan à droite de la cloison : de sa face jusqu'à l'angle.
    expect(ligneDeFace(n, fond.id, 'a', 6000)).toEqual([
      { x: 4200, y: 150 + ep },
      { x: 10_450 - ep, y: 150 + ep },
    ]);
    expect(ligneDeFace(n, 'm_absent', 'a')).toBeNull();
  });

  it('la cloison découpe la face intérieure du mur du fond, pas la face extérieure', () => {
    expect(panDeMur(n, fond.id, 'a', 1000)).toEqual({ coupe: [0, 4000], visible: [0, 3950] });
    expect(panDeMur(n, fond.id, 'a', 6000)).toEqual({
      coupe: [4000, 10_300],
      visible: [4050, 10_300],
    });
    expect(panDeMur(n, fond.id, 'b', 6000)).toEqual({ coupe: [0, 10_300], visible: [0, 10_300] });
    expect(panDeMur(n, 'm_absent', 'a', 0)).toBeNull();
  });

  it('peindre un pan : le mur est coupé à la cloison, seul le pan visé change', () => {
    const r = ok(revetirPan(n, { murId: fond.id, face: 'a', s: 6000, revetement: sauge }, ctx));
    const peint = r.murs.find((m) => m.id === r.murId)!;
    expect(peint.faceA).toEqual(sauge);
    expect(peint.a).toEqual({ x: 4150, y: 150 });
    const reste = r.murs.find((m) => m.id === fond.id)!;
    expect(reste.b).toEqual({ x: 4150, y: 150 });
    expect(reste.faceA).not.toEqual(sauge);
    // Pan entre deux cloisons : deux coupes, le morceau du milieu seul est peint.
    const deux = {
      ...n,
      murs: [...n.murs, { ...cloison, id: 'm_cloison2', a: { x: 7150, y: 150 } }],
    };
    const r2 = ok(revetirPan(deux, { murId: fond.id, face: 'a', s: 5500, revetement: sauge }, ctx));
    const milieu = r2.murs.find((m) => m.id === r2.murId)!;
    expect([milieu.a.x, milieu.b.x]).toEqual([4150, 7150]);
    // Sans cloison : tout le mur, sans coupe.
    const seul = ok(
      revetirPan(base, { murId: fond.id, face: 'a', s: 100, revetement: sauge }, ctx),
    );
    expect(seul.murs).toHaveLength(base.murs.length);
    expect(
      revetirPan(base, { murId: 'm_absent', face: 'a', s: 0, revetement: sauge }, ctx).ok,
    ).toBe(false);
  });
});

describe('murs d’une pièce, pan par pan (mur partagé entre deux pièces)', () => {
  // La cloison partage la maquette en deux pièces : « gauche » (x < 4150) et « droite ».
  const pieces = synchroniserPieces([], detecterPieces(n.murs), () => ctx.nouvelId('p'));
  const deuxPieces = { ...n, pieces };
  const centreX = (p: (typeof pieces)[number]) =>
    p.contour.reduce((t, q) => t + q.x, 0) / p.contour.length;
  const gauche = pieces.find((p) => centreX(p) < 4150)!;
  const droite = pieces.find((p) => centreX(p) > 4150)!;

  it('pans d’une face : découpés aux cloisons, la face extérieure reste entière', () => {
    expect(pansDeFace(n, fond.id, 'a').map((p) => p.coupe)).toEqual([
      [0, 4000],
      [4000, 10_300],
    ]);
    expect(pansDeFace(n, fond.id, 'b')).toHaveLength(1);
  });

  it('chaque pièce ne voit que son pan du mur du fond', () => {
    expect(pieces).toHaveLength(2);
    const duFond = (id: string) =>
      facesDeLaPiece(deuxPieces, id).filter((f) => f.murId === fond.id);
    expect(duFond(gauche.id)).toEqual([{ murId: fond.id, face: 'a', s: 2000 }]);
    expect(duFond(droite.id)).toEqual([{ murId: fond.id, face: 'a', s: 7150 }]);
  });

  it('peindre les murs du salon : seul son pan du mur du fond est peint, coupé à la cloison', () => {
    const r = ok(revetirMursDeLaPiece(deuxPieces, gauche.id, sauge, ctx));
    const auFond = r.murs.filter((m) => m.a.y === 150 && m.b.y === 150);
    expect(auFond).toHaveLength(2);
    const aGauche = auFond.find((m) => Math.max(m.a.x, m.b.x) <= 4150)!;
    const aDroite = auFond.find((m) => Math.min(m.a.x, m.b.x) >= 4150)!;
    expect(aGauche.faceA).toEqual(sauge);
    expect(aDroite.faceA).not.toEqual(sauge);
    // La cloison : seule sa face tournée vers le salon est peinte.
    const c = r.murs.find((m) => m.id === cloison.id)!;
    expect([c.faceA, c.faceB].filter((f) => f.couleur === sauge.couleur)).toHaveLength(1);
    // Toutes les faces du salon sont peintes, aucune de la chambre.
    for (const f of facesDeLaPiece(r, gauche.id)) {
      const m = r.murs.find((x) => x.id === f.murId)!;
      expect((f.face === 'a' ? m.faceA : m.faceB).couleur).toBe(sauge.couleur);
    }
  });
});

describe('face sous un point (clic en 2D ou en 3D)', () => {
  it('côté a à gauche en allant de a vers b, position bornée au mur', () => {
    // Mur du fond, de (150, 150) à (10 450, 150) : l'intérieur (y > 150) est la face a.
    expect(faceSousLePoint(fond, { x: 6000, y: 260 })).toEqual({ face: 'a', s: 5850 });
    expect(faceSousLePoint(fond, { x: 6000, y: 40 })).toEqual({ face: 'b', s: 5850 });
    expect(faceSousLePoint(fond, { x: -500, y: 300 }).s).toBe(0);
    expect(faceSousLePoint(fond, { x: 99_000, y: 300 }).s).toBe(10_300);
  });
});
