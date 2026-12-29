import { echec, succes, type Resultat } from '../resultat';
import {
  zoneDeco as schemaZone,
  type FINITIONS_PEINTURE,
  type FamilleRevetement,
  type Niveau,
  type Point,
  type Pose,
  type Revetement,
} from '../schemas/dessinScene';
import type { CibleRevetement, Contexte } from './commandes';
import { pointDansPolygone } from './geometrie';
import { longueurMur } from './murs';
import { pansDeFace, revetirPan } from './troncons';

/** Revêtements (DES-25 à DES-28) : familles par support, toute la pièce, pipette, zones. */

export const FAMILLES_SOL: readonly FamilleRevetement[] = [
  'parquet',
  'stratifie',
  'vinyle',
  'moquette',
  'carrelage',
  'beton_cire',
  'pierre',
];
export const FAMILLES_MUR: readonly FamilleRevetement[] = [
  'peinture',
  'papier_peint',
  'faience',
  'parement',
  'enduit',
  'bardage',
];

export const LIBELLES_FAMILLE: Partial<Record<FamilleRevetement, string>> = {
  peinture: 'Peinture',
  papier_peint: 'Papier peint',
  faience: 'Faïence',
  parement: 'Parement',
  enduit: 'Enduit',
  bardage: 'Bardage',
  parquet: 'Parquet',
  stratifie: 'Stratifié',
  vinyle: 'Sol vinyle',
  moquette: 'Moquette',
  carrelage: 'Carrelage',
  beton_cire: 'Béton ciré',
  pierre: 'Pierre',
  gazon: 'Gazon',
  gravier: 'Gravier',
  dalle: 'Dalles et pavés',
  bois: 'Bois (lames)',
};

export const LIBELLES_POSE: Record<Pose, string> = {
  droite: 'Droite',
  decalee: 'Décalée',
  diagonale: 'Diagonale',
  chevron: 'Chevrons',
  point_de_hongrie: 'Point de Hongrie',
  baton_rompu: 'Bâton rompu',
};

/** Familles posées en éléments (carreaux, lames) : pose et joint réglables. */
export type FinitionPeinture = (typeof FINITIONS_PEINTURE)[number];
export const LIBELLES_FINITION: Record<FinitionPeinture, string> = {
  mat: 'Mat',
  satin: 'Satin',
  brillant: 'Brillant',
};

/**
 * Peinture choisie librement (DES-25) : couleur hexadécimale à six chiffres et finition. Repart de la peinture
 * déjà posée (sa couleur ou sa finition est gardée si l'autre seule change) ; `null` si la
 * couleur est illisible.
 */
export function peinture(
  actuel: Revetement | null,
  modif: { couleur?: string; finition?: FinitionPeinture },
  /** Couleur de départ quand rien n'est peint (fournie par les jetons de l'interface). */
  blanc: string,
): Revetement | null {
  const avant = actuel?.famille === 'peinture' ? actuel : null;
  const couleur = (modif.couleur ?? avant?.couleur ?? blanc).toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(couleur)) return null;
  const finition = modif.finition ?? avant?.finition ?? 'mat';
  // Couleur saisie : ce n'est plus un matériau du catalogue.
  const materiauId = modif.couleur === undefined ? avant?.materiauId : undefined;
  return { famille: 'peinture', couleur, finition, ...(materiauId ? { materiauId } : {}) };
}

/** Largeur d'un panneau de bardage à joint debout, entre deux nervures (mm). */
export const LARGEUR_JOINT_DEBOUT = 430;

export type SensBardage = 'horizontal' | 'vertical';

/** Sens de pose et joint debout d'un bardage (horizontal, sans joint debout par défaut). */
export function reglagesBardage(r: Revetement): { sens: SensBardage; jointDebout: boolean } {
  return {
    sens: r.orientation === 900 ? 'vertical' : 'horizontal',
    jointDebout: r.jointDebout === true,
  };
}

/**
 * Règle un bardage (29/12/2026) : vertical = lames tournées d'un quart de tour (`orientation`
 * 900, en dixièmes de degré) ; joint debout marqué. Les réglages par défaut ne sont pas écrits.
 */
export function reglerBardage(
  r: Revetement,
  o: { sens?: SensBardage; jointDebout?: boolean },
): Revetement {
  const actuel = reglagesBardage(r);
  const sens = o.sens ?? actuel.sens;
  const jointDebout = o.jointDebout ?? actuel.jointDebout;
  const { orientation: _o, jointDebout: _j, ...reste } = r;
  return {
    ...reste,
    ...(sens === 'vertical' ? { orientation: 900 } : {}),
    ...(jointDebout ? { jointDebout: true } : {}),
  };
}

export const FAMILLES_A_POSE: readonly FamilleRevetement[] = [
  'parquet',
  'stratifie',
  'vinyle',
  'carrelage',
  'faience',
  'pierre',
  'parement',
  'dalle',
  'bois',
];

/**
 * Point juste devant une face de mur (a : à gauche en allant de a vers b), au milieu du mur ou
 * à `s` mm de a.
 */
export function devant(m: Niveau['murs'][number], face: 'a' | 'b', s?: number): Point {
  const l = longueurMur(m);
  const cote = face === 'a' ? 1 : -1;
  const d = m.epaisseur / 2 + 50;
  const t = s === undefined ? 0.5 : s / l;
  return {
    x: m.a.x + (m.b.x - m.a.x) * t + (-(m.b.y - m.a.y) / l) * d * cote,
    y: m.a.y + (m.b.y - m.a.y) * t + ((m.b.x - m.a.x) / l) * d * cote,
  };
}

/**
 * Faces de murs tournées vers une pièce, pan par pan (28/12/2026) : une face découpée par des
 * cloisons n'appartient à la pièce que sur les pans qui la bordent (`s` : milieu du pan, en mm
 * depuis a). Sans `s`, toute la face est dans la pièce.
 */
export function facesDeLaPiece(
  n: Niveau,
  pieceId: string,
): { murId: string; face: 'a' | 'b'; s?: number }[] {
  const piece = n.pieces.find((p) => p.id === pieceId);
  if (!piece) return [];
  return n.murs
    .filter((m) => m.type !== 'separation')
    .flatMap((m) =>
      (['a', 'b'] as const).flatMap((face) => {
        const pans = pansDeFace(n, m.id, face).map((p) => (p.coupe[0] + p.coupe[1]) / 2);
        const dedans = pans.filter((s) => pointDansPolygone(devant(m, face, s), piece.contour));
        if (!dedans.length) return [];
        if (dedans.length === pans.length) return [{ murId: m.id, face }];
        return dedans.map((s) => ({ murId: m.id, face, s: Math.round(s) }));
      }),
    );
}

/**
 * Tous les murs d'une pièce, en une fois (DES-28). Un mur partagé avec une autre pièce est coupé
 * aux cloisons et seul le pan de cette pièce est revêtu (sans `ctx`, toute la face, comme avant).
 */
export function revetirMursDeLaPiece(
  n: Niveau,
  pieceId: string,
  r: Revetement,
  ctx?: Contexte,
): Resultat<Niveau> {
  if (facesDeLaPiece(n, pieceId).length === 0)
    return echec('INTROUVABLE', { message: 'Aucun mur autour de cette pièce.' });
  let suite = n;
  // Pans partiels d'abord : chaque coupe rend le morceau visé entier, on recommence jusqu'au bout.
  for (let i = 0; ctx && i < 64; i++) {
    const pan = facesDeLaPiece(suite, pieceId).find((f) => f.s !== undefined);
    if (!pan) break;
    const p = revetirPan(
      suite,
      { murId: pan.murId, face: pan.face, s: pan.s!, revetement: r },
      ctx,
    );
    if (!p.ok) return p;
    const { murId: _id, ...niveau } = p.data;
    suite = niveau;
  }
  const faces = facesDeLaPiece(suite, pieceId);
  const cle = (f: 'a' | 'b') => (f === 'a' ? 'faceA' : 'faceB');
  return succes({
    ...suite,
    murs: suite.murs.map((m) =>
      faces.filter((f) => f.murId === m.id).reduce((acc, f) => ({ ...acc, [cle(f.face)]: r }), m),
    ),
  });
}

/** Pipette (DES-28) : le revêtement d'un sol, d'un plafond ou d'une face de mur. */
export function revetementDe(n: Niveau, cible: CibleRevetement): Revetement | null {
  if (cible.genre === 'mur') {
    const m = n.murs.find((x) => x.id === cible.murId);
    return m ? (cible.face === 'a' ? m.faceA : m.faceB) : null;
  }
  if (cible.genre === 'pignon') return n.murs.find((x) => x.id === cible.murId)?.pignon ?? null;
  const p = n.pieces.find((x) => x.id === cible.pieceId);
  return p ? p[cible.surface] : null;
}

/** Zone décorative au sol (tapis de carrelage, DES-27) : un polygone dans une pièce. */
/**
 * Second coin d'une zone au sol tracée depuis `a` : ramené dans la pièce de départ (son
 * rectangle englobant), pour que la zone reste dedans pendant le tracé ; `p` si `a` n'est dans
 * aucune pièce.
 */
export function coinZone(n: Pick<Niveau, 'pieces'>, a: Point, p: Point): Point {
  const piece = n.pieces.find((x) => pointDansPolygone(a, x.contour));
  if (!piece) return p;
  const xs = piece.contour.map((q) => q.x);
  const ys = piece.contour.map((q) => q.y);
  const borne = (v: number, min: number, max: number) => Math.min(max - 1, Math.max(min + 1, v));
  return {
    x: Math.round(borne(p.x, Math.min(...xs), Math.max(...xs))),
    y: Math.round(borne(p.y, Math.min(...ys), Math.max(...ys))),
  };
}

export function ajouterZoneSol(
  n: Niveau,
  e: { pieceId: string; contour: Point[]; revetement: Revetement },
  ctx: Contexte,
): Resultat<Niveau & { zoneId: string }> {
  const piece = n.pieces.find((p) => p.id === e.pieceId);
  if (!piece) return echec('INTROUVABLE');
  if (!e.contour.every((p) => pointDansPolygone(p, piece.contour)))
    return echec('PRECONDITION', { message: 'La zone doit rester dans la pièce.' });
  const r = schemaZone.safeParse({
    id: ctx.nouvelId('z'),
    support: { genre: 'piece', pieceId: e.pieceId, surface: 'sol' },
    contour: e.contour,
    revetement: e.revetement,
  });
  if (!r.success) return echec('ENTREE_INVALIDE', { message: r.error.issues[0]!.message });
  return succes({ ...n, zonesDeco: [...n.zonesDeco, r.data], zoneId: r.data.id });
}

export function revetirZone(n: Niveau, id: string, r: Revetement): Resultat<Niveau> {
  if (!n.zonesDeco.some((z) => z.id === id)) return echec('INTROUVABLE');
  return succes({
    ...n,
    zonesDeco: n.zonesDeco.map((z) => (z.id === id ? { ...z, revetement: r } : z)),
  });
}

export function supprimerZone(n: Niveau, id: string): Resultat<Niveau> {
  if (!n.zonesDeco.some((z) => z.id === id)) return echec('INTROUVABLE');
  return succes({ ...n, zonesDeco: n.zonesDeco.filter((z) => z.id !== id) });
}
