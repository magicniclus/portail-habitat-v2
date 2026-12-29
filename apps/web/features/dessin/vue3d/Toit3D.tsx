'use client';

import {
  revetementDuPignon,
  toit3D,
  type Niveau,
  type OriginePignon,
  type Point3,
} from '@ph/core/dessin';
import { COULEURS_3D, COULEURS_COUVERTURE, COULEURS_PLAN } from '@ph/ui/tokens';
import { Edges } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three';
import { aretesHautes, geometrieCouverture } from './couverture3d';
import { materiauCouverture, materiauRevetement, materiauUni } from './textures';
import { M } from './unites';

/**
 * Épaisseur de la couverture (mm) : le toit est posé au-dessus du haut des murs. Sans elle,
 * les deux surfaces se confondent et l'affichage dessine de fins traits blancs (z-fighting).
 */
const EPAISSEUR = 30;
/** Épaisseur visible de la couverture (rive), en mm : chevrons, liteaux et tuiles. */
const RIVE = 160;

/**
 * Polygone plan → triangles (mètres, y vers le haut), relevé de `dz`. `direction` (plan, unitaire) :
 * coordonnées de texture des murs verticaux, dans le même repère que les murs (u : position le
 * long du mur depuis l'origine du plan, v : hauteur) ; ainsi un pignon prend le bardage du mur
 * en dessous sans décalage (29/12/2026).
 */
function geometrie(
  polys: readonly Point3[][],
  dz = 0,
  direction?: { x: number; y: number },
): BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  for (const p of polys)
    for (const [i, j, k] of trianguler(p))
      for (const q of [p[i]!, p[j]!, p[k]!]) {
        pos.push(M(q.x), M(q.z + dz), M(q.y));
        if (direction) uv.push(M(q.x * direction.x + q.y * direction.y), M(q.z + dz));
      }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  if (direction) g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Direction horizontale (plan) d'un mur, ou celle d'un polygone vertical sans mur connu. */
function directionHorizontale(n: Niveau, o: OriginePignon | null, poly: readonly Point3[]) {
  const m = o ? n.murs.find((x) => x.id === o.murId) : undefined;
  const [a, b] = m
    ? [m.a, m.b]
    : [poly[0]!, poly.find((q) => Math.hypot(q.x - poly[0]!.x, q.y - poly[0]!.y) > 1) ?? poly[0]!];
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: (b.x - a.x) / l, y: (b.y - a.y) / l };
}

/**
 * Triangles d'un polygone plan quelconque (mur au haut en escalier, acrotère) : projeté sur son
 * plan, puis vraie triangulation. Un éventail depuis un sommet ne vaut que pour un polygone
 * convexe et poserait des triangles hors du mur (au-dessus du toit).
 */
function trianguler(p: readonly Point3[]): [number, number, number][] {
  const n = { x: 0, y: 0, z: 0 };
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length]!;
    n.x += (a.y - b.y) * (a.z + b.z);
    n.y += (a.z - b.z) * (a.x + b.x);
    n.z += (a.x - b.x) * (a.y + b.y);
  });
  // On abandonne l'axe dominant de la normale : projection sans écrasement.
  const [ax, ay, az] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
  const plat = (q: Point3) =>
    az >= ax && az >= ay
      ? new Vector2(q.x, q.y)
      : ax >= ay
        ? new Vector2(q.y, q.z)
        : new Vector2(q.x, q.z);
  // Même sens que le polygone (sa face éclairée reste celle choisie par `versLExterieur`).
  return (ShapeUtils.triangulateShape(p.map(plat), []) as [number, number, number][]).map(
    ([i, j, k]) => {
      const [a, b, c] = [p[i]!, p[j]!, p[k]!];
      const [u, v] = [
        { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z },
        { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z },
      ];
      const d =
        (u.y * v.z - u.z * v.y) * n.x +
        (u.z * v.x - u.x * v.z) * n.y +
        (u.x * v.y - u.y * v.x) * n.z;
      return d >= 0 ? [i, j, k] : [i, k, j];
    },
  );
}

/**
 * Pignon tourné vers l'extérieur de la maison : sa face éclairée est la même que celle du mur
 * en dessous (sinon la lumière le rend plus sombre ou plus clair que le mur).
 */
function versLExterieur(poly: Point3[], pans: readonly Point3[][]): Point3[] {
  // Centre du toit de ce bâtiment-là : les pans qui touchent le pignon (un bâtiment séparé
  // ne doit pas se retourner vers la maison voisine).
  const touche = (pan: readonly Point3[]) =>
    pan.some((p) => poly.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < 5));
  const voisins = pans.filter(touche);
  const tous = (voisins.length ? voisins : pans).flat();
  const cx = tous.reduce((s, p) => s + p.x, 0) / tous.length;
  const cy = tous.reduce((s, p) => s + p.y, 0) / tous.length;
  // Normale horizontale (Newell) du polygone vertical, comparée à la direction centre → pignon.
  let [nx, ny] = [0, 0];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    nx += (p.y - q.y) * (p.z + q.z);
    ny += (p.z - q.z) * (p.x + q.x);
  });
  const mx = poly.reduce((s, p) => s + p.x, 0) / poly.length - cx;
  const my = poly.reduce((s, p) => s + p.y, 0) / poly.length - cy;
  // Repère 3D (x, z vers le haut, y du plan → z) : l'ordre des sommets s'inverse.
  return nx * mx + ny * my > 0 ? [...poly].reverse() : poly;
}

/**
 * Toiture en 3D (DES-16, DES-17) : couverture texturée en volume (rives, sous-face),
 * faîtières, pignons en façade, gouttières demi-rondes, fenêtres de toit, cheminées, lucarnes.
 */
export function Toit3D({
  n,
  dessus,
  pignonChoisi = null,
  onChoisirPignon,
}: {
  n: Niveau;
  dessus: Niveau | null;
  /** Mur dont le pignon est sélectionné (surligné). */
  pignonChoisi?: string | null;
  /** Éditeur : clic sur un pignon pour le peindre (28/12/2026). */
  onChoisirPignon?: (murId: string) => void;
}) {
  const t = useMemo(() => toit3D(n, dessus), [n, dessus]);
  const couverture = useMemo(() => (t ? geometrieCouverture(t.pans, EPAISSEUR, RIVE) : null), [t]);
  const faitieres = useMemo(() => (t ? aretesHautes(t.pans) : []), [t]);
  useEffect(
    () => () => {
      couverture?.dessus.dispose();
      couverture?.rives.dispose();
    },
    [couverture],
  );
  // Fermetures sous le toit regroupées par mur d'origine (pignons) ; joues et acrotères ensemble.
  const groupes = useMemo(() => {
    if (!t) return [];
    const parMur = new Map<string, { origine: OriginePignon | null; polys: Point3[][] }>();
    t.murs.forEach((poly, i) => {
      const o = t.originesMurs[i] ?? null;
      const cle = o ? `${o.murId}:${o.face}` : '';
      const g = parMur.get(cle) ?? { origine: o, polys: [] };
      g.polys.push(versLExterieur(poly, t.pans));
      parMur.set(cle, g);
    });
    return [...parMur.values()].map((g) => ({
      ...g,
      geometrie: geometrie(g.polys, 0, directionHorizontale(n, g.origine, g.polys[0]!)),
    }));
  }, [t, n]);
  useEffect(() => () => groupes.forEach((g) => g.geometrie.dispose()), [groupes]);
  const famille = n.toiture?.couverture.famille ?? 'tuile';
  const teinte =
    COULEURS_COUVERTURE[famille as keyof typeof COULEURS_COUVERTURE] ?? COULEURS_COUVERTURE.tuile;
  const materiau = useMemo(() => materiauCouverture(famille, teinte), [famille, teinte]);
  // Pignons du même matériau que la face extérieure des murs : aucune différence de teinte.
  // Plein des deux côtés : vu du dehors comme de l'intérieur (combles, maison de poupée).
  // Un pignon prend la face extérieure du mur en dessous, ou son revêtement propre s'il a été
  // peint à part (`revetementDuPignon`).
  const materiaux = useMemo(
    () =>
      groupes.map((g) => {
        const m = materiauRevetement(
          g.origine ? revetementDuPignon(n, g.origine) : { famille: 'aucun' },
        ).clone();
        m.side = DoubleSide;
        return m;
      }),
    [groupes, n],
  );
  useEffect(() => () => materiaux.forEach((m) => m.dispose()), [materiaux]);
  if (!t || !couverture) return null;
  return (
    <group>
      <mesh geometry={couverture.dessus} material={materiau} castShadow receiveShadow />
      {/* Rives et sous-face : planches de rive claires, épaisseur réelle de la couverture. */}
      <mesh geometry={couverture.rives} material={materiauUni(COULEURS_3D.clair)} castShadow />
      {groupes.map((g, i) => {
        const murId = g.origine?.murId;
        return (
          <mesh
            key={murId ? `${murId}-${g.origine!.face}` : 'joues'}
            geometry={g.geometrie}
            material={materiaux[i]}
            castShadow
            receiveShadow
            userData={murId ? { pignon: murId } : {}}
            onClick={
              murId && onChoisirPignon
                ? (e: ThreeEvent<MouseEvent>) => {
                    if (e.delta > 6) return;
                    e.stopPropagation();
                    onChoisirPignon(murId);
                  }
                : undefined
            }
          >
            {murId && murId === pignonChoisi ? (
              <Edges color={COULEURS_PLAN.murSelection} lineWidth={3} />
            ) : null}
          </mesh>
        );
      })}
      {faitieres.map(([a, b], i) => {
        const l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
        const auSol = Math.hypot(b.x - a.x, b.y - a.y);
        return (
          <mesh
            key={`f${i}`}
            position={[
              M((a.x + b.x) / 2),
              M((a.z + b.z) / 2 + EPAISSEUR) + 0.02,
              M((a.y + b.y) / 2),
            ]}
            rotation={[
              0,
              -Math.atan2(b.y - a.y, b.x - a.x),
              Math.atan2(b.z - a.z, auSol) + Math.PI / 2,
              'YZX',
            ]}
            material={materiauUni(teinte)}
            castShadow
          >
            {/* Faîtière : rond à moitié noyé le long du faîtage ou de l'arêtier. */}
            <cylinderGeometry args={[0.08, 0.08, M(l), 12]} />
          </mesh>
        );
      })}
      {t.gouttieres.map(([a, b], i) => {
        const l = Math.hypot(b.x - a.x, b.y - a.y);
        return (
          <mesh
            key={`g${i}`}
            position={[M((a.x + b.x) / 2), M((a.z + b.z) / 2 - RIVE) - 0.03, M((a.y + b.y) / 2)]}
            rotation={[0, -Math.atan2(b.y - a.y, b.x - a.x), Math.PI / 2]}
            material={materiauUni(COULEURS_3D.quincaillerie)}
          >
            {/* Gouttière discrète, sous la rive. */}
            <cylinderGeometry args={[0.04, 0.04, M(l), 12]} />
          </mesh>
        );
      })}
      {t.fenetres.map((f, i) => (
        <mesh
          key={`f${i}`}
          position={[M(f.centre.x), M(f.centre.z), M(f.centre.y)]}
          rotation={[f.inclinaison, -f.angle, 0, 'YXZ']}
          material={materiauUni(COULEURS_3D.verre)}
        >
          <boxGeometry args={[M(f.taille.l), M(f.taille.h), M(f.taille.p)]} />
        </mesh>
      ))}
      {[
        ...t.cheminees.map((c) => ({ c, brique: true })),
        ...t.lucarnes.map((c) => ({ c, brique: false })),
      ].map(({ c, brique }, i) => (
        <mesh
          key={`c${i}`}
          position={[M(c.centre.x), M(c.centre.z), M(c.centre.y)]}
          rotation={[0, -c.angle, 0]}
          material={materiauUni(brique ? COULEURS_COUVERTURE.brique : COULEURS_COUVERTURE.facade)}
          castShadow
        >
          <boxGeometry args={[M(c.taille.l), M(c.taille.h), M(c.taille.p)]} />
        </mesh>
      ))}
    </group>
  );
}
