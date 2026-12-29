import type { SymboleObjet } from './catalogue';
import { boite, cylindre, douce, pan, type Dimensions, type Primitive } from './formes3dOutils';

/**
 * Tables de chevet générées (29/12/2026, demande du propriétaire), dans le style des canapés et
 * des lits : volumes aux arêtes adoucies, caisson à la couleur choisie (`principal`), bois et
 * poignées à part. Symbole `buffet` en 2D ; la variante vient du `style` du catalogue.
 */

/** Façade de tiroir : joint horizontal et bouton, sur la face avant (y = p/2). */
const tiroir = (l: number, p: number, z: number, h: number): Primitive[] => [
  boite(0, p / 2 + 2, z, l - 40, 4, 6, 'sombre'),
  cylindre(0, p / 2 + 10, z + h / 2 - 12, 26, 24, 'poignee'),
];

function chevet(d: Dimensions, style: string): Primitive[] | null {
  const { l, p, h } = d;
  switch (style) {
    case 'chevet-tiroir': {
      // Caisson sur quatre pieds courts : un tiroir en haut, une niche ouverte en bas.
      const pied = 120;
      const caisson = h - pied;
      return [
        ...[-1, 1].flatMap((i) =>
          [-1, 1].map((j) => cylindre(i * (l / 2 - 50), j * (p / 2 - 50), 0, 36, pied, 'bois')),
        ),
        douce(0, 0, pied, l, p, 30, 8),
        douce(0, 0, h - 30, l, p, 30, 8),
        douce(-l / 2 + 15, 0, pied, 30, p, caisson, 6),
        douce(l / 2 - 15, 0, pied, 30, p, caisson, 6),
        boite(0, -p / 2 + 10, pied, l - 60, 20, caisson, 'principal'),
        douce(0, 0, h - 30 - caisson * 0.38, l - 60, p - 20, caisson * 0.38 - 10, 6),
        ...tiroir(l, p, h - 30 - caisson * 0.38, caisson * 0.38),
      ];
    }
    case 'chevet-scandinave': {
      // Petit caisson à tiroir sur pieds fuselés inclinés.
      const pied = Math.round(h * 0.45);
      const ecart = 40;
      const long = Math.hypot(ecart, pied);
      const angle = Math.atan2(pied, ecart);
      return [
        ...[-1, 1].flatMap((i) =>
          [-1, 1].map((j) =>
            pan(
              i * (l / 2 - 70),
              j * (p / 2 - 70 - ecart / 2),
              pied / 2,
              32,
              long,
              32,
              j < 0 ? angle : -angle,
              'bois',
            ),
          ),
        ),
        douce(0, 0, pied, l, p, h - pied, 14),
        ...tiroir(l, p, pied + (h - pied) * 0.5, (h - pied) * 0.5),
      ];
    }
    case 'chevet-rond': {
      // Plateau rond sur un fût central, tablette basse et socle.
      const dia = Math.min(l, p);
      return [
        cylindre(0, 0, 0, dia * 0.7, 25, 'bois'),
        cylindre(0, 0, 25, 60, h - 55, 'bois'),
        cylindre(0, 0, h * 0.38, dia * 0.8, 20, 'principal'),
        cylindre(0, 0, h - 30, dia, 30, 'principal'),
      ];
    }
    case 'chevet-niche': {
      // Bloc plein posé au sol : tiroir en haut, niche ouverte au milieu, socle en retrait.
      const socle = 50;
      const niche = Math.round((h - socle) * 0.38);
      const haut = h - socle - niche;
      return [
        boite(0, 0, 0, l - 40, p - 40, socle, 'sombre'),
        douce(0, 0, socle, l, p, haut * 0.35, 10),
        douce(-l / 2 + 15, 0, socle + haut * 0.35, 30, p, niche, 6),
        douce(l / 2 - 15, 0, socle + haut * 0.35, 30, p, niche, 6),
        boite(0, -p / 2 + 10, socle + haut * 0.35, l - 60, 20, niche, 'bois'),
        douce(0, 0, socle + haut * 0.35 + niche, l, p, h - socle - haut * 0.35 - niche, 10),
        ...tiroir(l, p, socle + haut * 0.35 + niche, h - socle - haut * 0.35 - niche),
      ];
    }
    default:
      return null;
  }
}

export function formeChambre(
  symbole: SymboleObjet,
  d: Dimensions,
  style?: string,
): Primitive[] | null {
  return symbole === 'buffet' && style?.startsWith('chevet-') ? chevet(d, style) : null;
}
