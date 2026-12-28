import { echec, succes, type Resultat } from '../resultat';
import type { Mur, Niveau, Point, Revetement } from '../schemas/dessinScene';
import { appliquerRevetement, scinderMur, type Contexte } from './commandes';
import { distancePointSegment, projeter } from './geometrie';
import { longueurMur } from './murs';
import { contoursRaccordes } from './raccords';

/**
 * Pans de mur (DES-25) : la face d'un mur qui traverse plusieurs pièces est découpée par les
 * cloisons qui la rejoignent en T. On sélectionne et on peint un pan, pas tout le mur.
 */

/** Coupes (mm depuis a) et demi-épaisseur des murs qui rejoignent la face en T. */
function jonctions(n: Pick<Niveau, 'murs'>, m: Mur, face: 'a' | 'b') {
  const l = longueurMur(m);
  const nl = { x: -(m.b.y - m.a.y) / l, y: (m.b.x - m.a.x) / l };
  const cote = face === 'a' ? 1 : -1;
  return n.murs
    .filter((w) => w.id !== m.id && w.type !== 'separation' && w.type !== 'poutre')
    .flatMap((w) =>
      (['a', 'b'] as const).flatMap((bout) => {
        const q = w[bout];
        const autre = w[bout === 'a' ? 'b' : 'a'];
        if (distancePointSegment(q, m.a, m.b) > m.epaisseur / 2 + 1) return [];
        const s = projeter(q, m.a, m.b).t * l;
        if (s <= 1 || s >= l - 1) return [];
        // Le mur part du côté de cette face ?
        const sens = (autre.x - q.x) * nl.x + (autre.y - q.y) * nl.y;
        return sens * cote > 0 ? [{ s: Math.round(s), demi: w.epaisseur / 2 }] : [];
      }),
    )
    .sort((x, y) => x.s - y.s);
}

/**
 * Pan de la face sous le point `s` (mm depuis a) : `coupe` entre axes des cloisons (où scinder
 * le mur), `visible` entre leurs faces (ce qu'on voit et surligne).
 */
export function panDeMur(
  n: Pick<Niveau, 'murs'>,
  murId: string,
  face: 'a' | 'b',
  s: number,
): { coupe: [number, number]; visible: [number, number] } | null {
  const m = n.murs.find((x) => x.id === murId);
  if (!m) return null;
  const l = Math.round(longueurMur(m));
  const j = jonctions(n, m, face);
  const avant = [...j].reverse().find((x) => x.s <= s);
  const apres = j.find((x) => x.s > s);
  return {
    coupe: [avant?.s ?? 0, apres?.s ?? l],
    visible: [avant ? avant.s + avant.demi : 0, apres ? apres.s - apres.demi : l],
  };
}

/**
 * Côté d'un mur et position le long du mur (mm depuis a, bornée au mur) sous un point du plan :
 * a à gauche en allant de a vers b. Sert au clic sur une face, en 2D comme en 3D (28/12/2026).
 */
export function faceSousLePoint(m: Pick<Mur, 'a' | 'b'>, p: Point): { face: 'a' | 'b'; s: number } {
  const l = longueurMur(m as Mur) || 1;
  const u = { x: (m.b.x - m.a.x) / l, y: (m.b.y - m.a.y) / l };
  const d = { x: p.x - m.a.x, y: p.y - m.a.y };
  const s = Math.round(Math.min(l, Math.max(0, d.x * u.x + d.y * u.y)));
  return { face: d.x * -u.y + d.y * u.x >= 0 ? 'a' : 'b', s };
}

/** Tous les pans d'une face, de a vers b (un seul si aucune cloison ne la rejoint). */
export function pansDeFace(
  n: Pick<Niveau, 'murs'>,
  murId: string,
  face: 'a' | 'b',
): { coupe: [number, number]; visible: [number, number] }[] {
  const m = n.murs.find((x) => x.id === murId);
  if (!m) return [];
  const l = Math.round(longueurMur(m));
  const j = jonctions(n, m, face);
  const bornes = [{ s: 0, demi: 0 }, ...j, { s: l, demi: 0 }];
  return bornes.slice(1).map((fin, i) => {
    const debut = bornes[i]!;
    return {
      coupe: [debut.s, fin.s] as [number, number],
      visible: [debut.s + debut.demi, fin.s - fin.demi] as [number, number],
    };
  });
}

/**
 * Ligne d'une face de mur, sur le plan (DES-25) : toute la face entre ses angles raccordés, ou
 * seulement le pan sous `s` s'il est donné. Sert à montrer la face choisie en 2D et en 3D.
 */
export function ligneDeFace(
  n: Pick<Niveau, 'murs'>,
  murId: string,
  face: 'a' | 'b',
  s?: number,
): [Point, Point] | null {
  const m = n.murs.find((x) => x.id === murId);
  if (!m) return null;
  const l = longueurMur(m);
  const u = { x: (m.b.x - m.a.x) / l, y: (m.b.y - m.a.y) / l };
  const cote = face === 'a' ? 1 : -1;
  const d = (m.epaisseur / 2) * cote;
  // Étendue de la face d'après le contour raccordé : ses sommets du côté de cette face.
  const contour = contoursRaccordes(n.murs).get(murId) ?? [];
  const ts = contour
    .filter((q) => ((q.x - m.a.x) * -u.y + (q.y - m.a.y) * u.x) * cote > 0)
    .map((q) => (q.x - m.a.x) * u.x + (q.y - m.a.y) * u.y);
  let [t0, t1] = ts.length ? [Math.min(...ts), Math.max(...ts)] : [0, l];
  const pan = s === undefined ? null : panDeMur(n, murId, face, s);
  if (pan) [t0, t1] = [Math.max(t0, pan.visible[0]), Math.min(t1, pan.visible[1])];
  const p = (t: number): Point => ({
    x: Math.round(m.a.x + u.x * t - u.y * d),
    y: Math.round(m.a.y + u.y * t + u.x * d),
  });
  return [p(t0), p(t1)];
}

/**
 * Revêt un seul pan de la face (DES-25) : le mur est coupé aux cloisons qui bornent ce pan
 * (géométrie inchangée), puis seul le morceau visé reçoit le revêtement. Renvoie aussi le mur
 * revêtu, pour le garder sélectionné.
 */
export function revetirPan(
  n: Niveau,
  e: { murId: string; face: 'a' | 'b'; s: number; revetement: Revetement },
  ctx: Contexte,
): Resultat<Niveau & { murId: string }> {
  const m = n.murs.find((x) => x.id === e.murId);
  const pan = panDeMur(n, e.murId, e.face, e.s);
  if (!m || !pan) return echec('INTROUVABLE');
  const l = Math.round(longueurMur(m));
  // Point du pan, pour retrouver son morceau après les coupes.
  const t = (pan.coupe[0] + pan.coupe[1]) / 2 / l;
  const repere: Point = { x: m.a.x + (m.b.x - m.a.x) * t, y: m.a.y + (m.b.y - m.a.y) * t };
  let suite: Niveau = n;
  if (pan.coupe[1] < l) {
    const r = scinderMur(suite, e.murId, pan.coupe[1], ctx);
    if (!r.ok) return r;
    suite = r.data;
  }
  if (pan.coupe[0] > 0) {
    const r = scinderMur(suite, e.murId, pan.coupe[0], ctx);
    if (!r.ok) return r;
    suite = r.data;
  }
  const morceau = suite.murs.find(
    (w) =>
      distancePointSegment(repere, w.a, w.b) < 1 &&
      Math.abs((w.b.x - w.a.x) * (m.b.y - m.a.y) - (w.b.y - w.a.y) * (m.b.x - m.a.x)) <
        1e-3 * l * l,
  )!;
  const r = appliquerRevetement(
    suite,
    { genre: 'mur', murId: morceau.id, face: e.face },
    e.revetement,
  );
  return r.ok ? succes({ ...r.data, murId: morceau.id }) : r;
}
