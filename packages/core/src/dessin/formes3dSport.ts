import type { SymboleObjet } from './catalogue';
import {
  boite,
  cylindre,
  douce,
  pan,
  repartir,
  type Dimensions,
  type Primitive,
} from './formes3dOutils';

/**
 * Sport et bien-être générés (29/12/2026, demande du propriétaire) : simulateurs de golf
 * d'intérieur, appareils de sport, sauna. Même style que les meubles : volumes adoucis, métal
 * sombre, rembourrages à la couleur choisie (`principal`). Symbole `rectangle` en 2D.
 */

/** Cadre tubulaire : quatre montants et traverses hautes, ouvert devant (y > 0). */
function cadre(l: number, p: number, h: number, tube = 50): Primitive[] {
  const x = l / 2 - tube / 2;
  const y = p / 2 - tube / 2;
  return [
    ...[-1, 1].flatMap((i) => [-1, 1].map((j) => boite(i * x, j * y, 0, tube, tube, h, 'metal'))),
    boite(0, -y, h - tube, l, tube, tube, 'metal'),
    ...[-1, 1].map((i) => boite(i * x, 0, h - tube, tube, p, tube, 'metal')),
  ];
}

function golfLeger({ l, p, h }: Dimensions): Primitive[] {
  // Écran d'impact sur cadre au fond, filets sur les côtés, tapis de frappe devant.
  const fond = 900;
  const auFond = (f: Primitive): Primitive => ({
    ...f,
    centre: { ...f.centre, y: f.centre.y - p / 2 + fond / 2 },
  });
  return [
    ...cadre(l, fond, h).map(auFond),
    boite(0, -p / 2 + 60, 60, l - 140, 20, h - 160, 'clair'),
    ...[-1, 1].map((i) =>
      boite(i * (l / 2 - 30), -p / 2 + fond / 2, 60, 8, fond - 80, h - 160, 'textile'),
    ),
    boite(0, p / 2 - 900, 0, 1500, 1500, 25, 'vegetal'),
    boite(-250, p / 2 - 900, 25, 600, 1200, 12, 'sombre'),
    cylindre(-250, p / 2 - 1050, 37, 30, 40, 'clair'),
  ];
}

function golfComplet({ l, p, h }: Dimensions): Primitive[] {
  // Cabine : murs latéraux et plafond sombres, grand écran au fond, gazon au sol, tapis de
  // frappe, projecteur au plafond, borne de jeu à côté du tapis.
  const ep = 60;
  return [
    boite(0, 0, 0, l, p, 20, 'vegetal'),
    boite(0, -p / 2 + ep / 2, 20, l, ep, h - 20, 'sombre'),
    boite(0, -p / 2 + ep + 30, 120, l - 2 * ep - 120, 20, h - 320, 'clair'),
    ...[-1, 1].map((i) => boite(i * (l / 2 - ep / 2), 0, 20, ep, p, h - 20, 'sombre')),
    boite(0, -p / 2 + p * 0.3, h - ep, l, p * 0.6, ep, 'sombre'),
    boite(0, p / 2 - 300, h - 300, l, 60, 300, 'sombre'),
    boite(0, p / 2 - 1300, 20, 1500, 1500, 30, 'textile'),
    boite(-250, p / 2 - 1300, 50, 600, 1200, 12, 'vegetal'),
    douce(0, p / 2 - 700, h - ep - 220, 450, 350, 200, 30, 'clair'),
    cylindre(0, p / 2 - 520, h - ep - 150, 90, 30, 'verre'),
    douce(l / 2 - ep - 350, p / 2 - 1300, 20, 400, 400, 1000, 40, 'clair'),
    douce(l / 2 - ep - 350, p / 2 - 1300, 1020, 450, 120, 300, 20, 'sombre'),
    // Protections en mousse sur les murs latéraux, à hauteur de swing.
    ...[-1, 1].map((i) =>
      douce(i * (l / 2 - ep - 15), -p / 2 + p * 0.35, 400, 30, p * 0.5, 1800, 10, 'textile'),
    ),
  ];
}

function tapisCourse({ l, p, h }: Dimensions): Primitive[] {
  const deck = 220;
  return [
    douce(0, 0, 0, l, p, deck, 30, 'sombre'),
    boite(0, -80, deck, l - 160, p - 400, 8, 'textile'),
    ...[-1, 1].map((i) =>
      boite(i * (l / 2 - 50), p / 2 - 220, deck, 60, 80, h - deck - 250, 'metal'),
    ),
    douce(0, p / 2 - 230, h - 250, l, 300, 200, 40, 'sombre'),
    boite(0, p / 2 - 260, h - 60, l * 0.6, 20, 60, 'verre'),
  ];
}

/** Barre inclinée de (y0, z0) vers (y1, z1), dans le plan vertical x = 0. */
function barre(y0: number, z0: number, y1: number, z1: number, e: number): Primitive {
  const long = Math.hypot(y1 - y0, z1 - z0);
  return pan(0, (y0 + y1) / 2, (z0 + z1) / 2, e, long, e, Math.atan2(z1 - z0, y1 - y0), 'metal');
}

function velo({ l, p, h }: Dimensions): Primitive[] {
  // Repères : dos (selle) vers y < 0, avant (guidon, volant d'inertie) vers y > 0.
  const pied = 60;
  const cadreZ = pied + 70;
  const selle = { y: -p / 2 + 260, z: h * 0.68 };
  const guidon = { y: p / 2 - 230, z: h - 60 };
  return [
    boite(0, -p / 2 + 60, 0, l, 80, pied, 'metal'),
    boite(0, p / 2 - 60, 0, l, 80, pied, 'metal'),
    boite(0, 0, pied, 80, p - 120, 70, 'metal'),
    barre(-p / 2 + 380, cadreZ, selle.y, selle.z - 40, 60),
    barre(p / 2 - 380, cadreZ, guidon.y, guidon.z - 30, 60),
    douce(0, p / 2 - 300, cadreZ, 90, 440, 440, 200, 'sombre'),
    douce(0, selle.y, selle.z - 40, 230, 300, 80, 35, 'principal'),
    douce(0, guidon.y, guidon.z - 50, l * 0.85, 60, 50, 20, 'sombre'),
    douce(0, guidon.y + 10, guidon.z - 160, 140, 40, 110, 15, 'verre'),
  ];
}

function rameur({ l, p, h }: Dimensions): Primitive[] {
  return [
    boite(0, -100, 120, 140, p - 400, 60, 'metal'),
    ...[-1, 1].map((j) => boite(0, j * (p / 2 - 120), 0, l, 90, 120, 'metal')),
    douce(0, p / 2 - 300, 0, 380, 450, h, 120, 'sombre'),
    douce(0, -150, 180, 300, 320, 80, 30, 'principal'),
    ...[-1, 1].map((i) => douce(i * 120, p / 2 - 650, 120, 140, 300, 60, 20, 'sombre')),
  ];
}

function banc({ l, p, h }: Dimensions): Primitive[] {
  const pad = 90;
  return [
    douce(0, 0, h - pad, l * 0.45, p, pad, 30, 'principal'),
    boite(0, 0, h - pad - 60, 80, p - 200, 60, 'metal'),
    ...[-1, 1].map((j) => boite(0, j * (p / 2 - 120), 0, l, 70, 60, 'metal')),
    ...[-1, 1].map((j) => boite(0, j * (p / 2 - 220), 60, 70, 70, h - pad - 120, 'metal')),
  ];
}

function cage({ l, p, h }: Dimensions): Primitive[] {
  const barre = 1400;
  return [
    boite(0, 0, 0, l, p, 15, 'sombre'),
    ...cadre(l, p, h, 70),
    ...[-1, 1].map((i) => boite(i * (l / 2 - 35), 0, 750, 70, p, 50, 'metal')),
    // Barre chargée sur les crochets, disques à l'intérieur de la cage.
    boite(0, -p / 2 + 220, barre, l - 80, 30, 30, 'clair'),
    ...[-1, 1].map((i) =>
      douce(i * (l / 2 - 220), -p / 2 + 220, barre - 210, 60, 450, 450, 30, 'sombre'),
    ),
  ];
}

function halteres({ l, p, h }: Dimensions): Primitive[] {
  const etages = [h * 0.45, h * 0.85];
  const n = Math.max(3, Math.round(l / 220));
  return [
    ...[-1, 1].map((i) => boite(i * (l / 2 - 40), 0, 0, 60, p, h, 'metal')),
    ...etages.map((z) => pan(0, 0, z - 40, l - 80, p - 60, 40, -0.25, 'metal')),
    ...etages.flatMap((z, k) =>
      repartir(l - 220, n - k, 0).flatMap((x) => [
        boite(x, 0, z, 60, p - 160, 60, 'sombre'),
        boite(x, 0, z + 20, 30, p - 60, 20, 'metal'),
      ]),
    ),
  ];
}

function sauna({ l, p, h }: Dimensions): Primitive[] {
  // Cabine en bois : murs, toit, porte vitrée devant, deux banquettes au fond, poêle et pierres.
  const ep = 70;
  const porte = 650;
  const cote = (l - porte) / 2;
  return [
    boite(0, -p / 2 + ep / 2, 0, l, ep, h, 'bois'),
    ...[-1, 1].map((i) => boite(i * (l / 2 - ep / 2), 0, 0, ep, p, h, 'bois')),
    ...[-1, 1].map((i) => boite(i * (l / 2 - cote / 2), p / 2 - ep / 2, 0, cote, ep, h, 'bois')),
    boite(0, p / 2 - ep / 2, 1950, porte, ep, h - 1950, 'bois'),
    boite(0, p / 2 - ep / 2, 0, porte, 20, 1950, 'verre'),
    boite(porte / 2 - 60, p / 2 + 10, 950, 30, 40, 250, 'sombre'),
    douce(0, 0, h - ep, l, p, ep, 10, 'bois'),
    douce(0, -p / 2 + ep + 250, 0, l - 2 * ep, 500, 450, 15, 'bois'),
    douce(0, -p / 2 + ep + 250, 900, l - 2 * ep, 500, 60, 15, 'bois'),
    douce(l / 2 - ep - 260, p / 2 - ep - 260, 0, 400, 400, 650, 30, 'sombre'),
    douce(l / 2 - ep - 260, p / 2 - ep - 260, 650, 340, 340, 120, 60, 'clair'),
  ];
}

const FORMES: Record<string, (d: Dimensions) => Primitive[]> = {
  'golf-leger': golfLeger,
  'golf-complet': golfComplet,
  'tapis-course': tapisCourse,
  velo,
  rameur,
  banc,
  cage,
  halteres,
  sauna,
};

export function formeSport(
  symbole: SymboleObjet,
  d: Dimensions,
  style?: string,
): Primitive[] | null {
  if (symbole !== 'rectangle' || !style?.startsWith('sport-')) return null;
  return FORMES[style.slice(6)]?.(d) ?? null;
}
