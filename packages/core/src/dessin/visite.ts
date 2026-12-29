import type { Niveau, Point, Scene } from '../schemas/dessinScene';
import { murPlein } from './ailesToit';
import { objetDuCatalogue } from './catalogue';
import { contourObjet } from './emprise';
import { formeObjet3D } from './formes3d';
import { aire, centroide, distance, pointDansPolygone, projeter, versRepere } from './geometrie';
import { niveauxTries } from './niveaux';
import { marchesEscalier } from './escaliers3d';
import { morceauxDeMur, type Pave } from './volumes';

/**
 * Visite à la première personne (DES-34) : obstacles au niveau du corps, déplacement qui
 * glisse le long des murs, passage des portes, marches qu'on monte, niveau sous les pieds.
 */

/** Hauteurs du corps au-dessus du sol : ce qui est plus bas s'enjambe, plus haut passe au-dessus. */
const BAS_DU_CORPS = 300;
const HAUT_DU_CORPS = 1_800;
/** Rayon du visiteur (épaules). */
export const RAYON_VISITEUR = 250;
/** Plus haute marche franchie d'un pas. */
const MARCHE_MAX = 260;
export const HAUTEUR_YEUX = 1_600;

const coinsPave = (p: Pave): Point[] => {
  const [c, s] = [Math.cos(p.angle), Math.sin(p.angle)];
  const { l, p: e } = p.taille;
  return [
    [-l / 2, -e / 2],
    [l / 2, -e / 2],
    [l / 2, e / 2],
    [-l / 2, e / 2],
  ].map(([x, y]) => ({ x: p.centre.x + x! * c - y! * s, y: p.centre.y + x! * s + y! * c }));
};

/**
 * Obstacles d'un niveau (polygones au sol) : morceaux de murs et meubles qui croisent la
 * hauteur du corps. Les baies de portes, les tapis et les meubles hauts ne bloquent pas.
 * `traverserMurs` : seuls les meubles bloquent (la visite passe à travers les murs).
 */
export function obstaclesVisite(n: Niveau, traverserMurs = false): Point[][] {
  const corps = (bas: number, haut: number) =>
    bas < n.altitude + HAUT_DU_CORPS && haut > n.altitude + BAS_DU_CORPS;
  const murs = (traverserMurs ? [] : n.murs)
    .flatMap((m) => morceauxDeMur(m, n))
    .filter((p) => corps(p.centre.z - p.taille.h / 2, p.centre.z + p.taille.h / 2))
    .map(coinsPave);
  const meubles = n.objets
    .filter((o) => objetDuCatalogue(o.catalogueId)?.symbole !== 'tapis')
    .filter((o) => corps(n.altitude + o.altitude, n.altitude + o.altitude + o.dimensions.h))
    .flatMap((o) => {
      const c = objetDuCatalogue(o.catalogueId);
      return c && SOUS_LESQUELS_ON_PASSE.has(c.symbole) ? poteauxDe(o, c) : [contourObjet(o)];
    });
  return [...murs, ...meubles];
}

/** Structures sous lesquelles on marche (29/12/2026) : seuls leurs poteaux bloquent. */
const SOUS_LESQUELS_ON_PASSE = new Set(['pergola', 'carport', 'parasol']);

/**
 * Poteaux d'une structure, au sol : les volumes de sa forme 3D posés au sol, étroits et assez
 * hauts pour arrêter le corps (poteaux, pied de parasol), dans le repère du plan.
 */
function poteauxDe(
  o: Niveau['objets'][number],
  c: NonNullable<ReturnType<typeof objetDuCatalogue>>,
): Point[][] {
  const versPlan = versRepere(o.position, o.rotation);
  return formeObjet3D(c.symbole, o.dimensions, c.style)
    .filter(
      (f) =>
        f.centre.z - f.taille.h / 2 < 50 &&
        f.taille.h > BAS_DU_CORPS &&
        Math.max(f.taille.l, f.taille.p) <= 400,
    )
    .map((f) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) =>
        versPlan({ x: f.centre.x + (i! * f.taille.l) / 2, y: f.centre.y + (j! * f.taille.p) / 2 }),
      ),
    );
}

function touche(p: Point, poly: readonly Point[], rayon: number): boolean {
  if (pointDansPolygone(p, poly)) return true;
  return poly.some(
    (a, i) => distance(p, projeter(p, a, poly[(i + 1) % poly.length]!).point) < rayon,
  );
}

/** Pas de calcul : un déplacement plus long est découpé pour ne jamais traverser un mur fin. */
const PAS = 100;

/** Avance de `d` ; contre un obstacle, glisse le long (un axe à la fois), sinon reste sur place. */
export function deplacerVisiteur(
  p: Point,
  d: Point,
  obstacles: readonly Point[][],
  rayon = RAYON_VISITEUR,
): Point {
  // Déjà dans un obstacle (arrivée par un escalier, changement de niveau) : on en sort librement.
  const coince = obstacles.some((o) => touche(p, o, rayon));
  const libre = (q: Point) => coince || !obstacles.some((o) => touche(q, o, rayon));
  const n = Math.max(1, Math.ceil(Math.hypot(d.x, d.y) / PAS));
  const pas = { x: d.x / n, y: d.y / n };
  let q = p;
  for (let i = 0; i < n; i++) {
    const suite = [
      { x: q.x + pas.x, y: q.y + pas.y },
      { x: q.x + pas.x, y: q.y },
      { x: q.x, y: q.y + pas.y },
    ].find(libre);
    if (!suite) break;
    q = suite;
  }
  return { x: Math.round(q.x), y: Math.round(q.y) };
}

/**
 * Altitude des pieds en `p` (DES-34, escaliers praticables) : la plus haute marche sous le
 * visiteur qu'on peut atteindre d'un pas depuis `zActuel`, sinon le sol du niveau.
 */
export function solSousLesPieds(scene: Scene, p: Point, zActuel: number): number {
  let z = Number.NEGATIVE_INFINITY;
  for (const n of niveauxTries(scene)) {
    if (
      n.altitude <= zActuel + MARCHE_MAX &&
      // Pièces, et l'épaisseur des murs (seuil d'une porte, mur traversé) : on ne tombe pas.
      [...n.pieces.map((pc) => pc.contour), ...n.murs.map(murPlein)].some((c) =>
        pointDansPolygone(p, c),
      )
    )
      z = Math.max(z, n.altitude);
    for (const e of n.escaliers)
      for (const m of marchesEscalier(e, n.altitude)) {
        const dessus = m.centre.z + m.taille.h / 2;
        if (dessus <= zActuel + MARCHE_MAX && pointDansPolygone(p, coinsPave(m)))
          z = Math.max(z, dessus);
      }
  }
  return Number.isFinite(z) ? z : zActuel;
}

/** Niveau où se trouve le visiteur (le plus haut sous ses pieds). */
export function niveauALaHauteur(scene: Scene, z: number): Niveau {
  const tries = niveauxTries(scene);
  return tries.filter((n) => n.altitude <= z + 1).at(-1) ?? tries[0]!;
}

/**
 * Point de départ : centre de la plus grande pièce du niveau (ou de ses murs), décalé vers la
 * place libre la plus proche si un meuble l'occupe.
 */
export function departVisite(n: Niveau): Point {
  const piece = [...n.pieces].sort((a, b) => aire(b.contour) - aire(a.contour))[0];
  const pts = n.murs.flatMap((m) => [m.a, m.b]);
  const brut = piece ? centroide(piece.contour) : pts.length ? centroide(pts) : { x: 0, y: 0 };
  const obstacles = obstaclesVisite(n);
  const libre = (q: Point) =>
    (!piece || pointDansPolygone(q, piece.contour)) &&
    !obstacles.some((o) => touche(q, o, RAYON_VISITEUR));
  // Anneaux de 30 cm autour du centre, 16 directions, jusqu'à 6 m.
  for (let r = 0; r <= 6_000; r += 300)
    for (let i = 0; i < (r ? 16 : 1); i++) {
      const a = (i / 16) * 2 * Math.PI;
      const q = {
        x: Math.round(brut.x + r * Math.cos(a)),
        y: Math.round(brut.y + r * Math.sin(a)),
      };
      if (libre(q)) return q;
    }
  return brut;
}

/**
 * Direction du premier regard (radians, sens du plan) : celle où la vue porte le plus loin
 * avant un mur, pour ne pas commencer la visite le nez contre une cloison.
 */
export function regardVisite(n: Niveau, p: Point): number {
  const obstacles = obstaclesVisite(n);
  const portee = (a: number) => {
    let d = 0;
    while (
      d < 8_000 &&
      !obstacles.some((o) =>
        pointDansPolygone({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }, o),
      )
    )
      d += 100;
    return d;
  };
  let meilleur = { a: -Math.PI / 2, d: -1 };
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI / 2 + (i / 16) * 2 * Math.PI;
    const d = portee(a);
    if (d > meilleur.d) meilleur = { a, d };
  }
  return meilleur.a;
}
