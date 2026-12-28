import type { Niveau, Revetement } from '../schemas/dessinScene';

const SANS: Revetement = { famille: 'aucun' };

/** Mur et face sous une fermeture du toit (pignon, bande, côté de monopente). */
export interface OriginePignon {
  murId: string;
  /** Face extérieure du mur, sur laquelle le pignon se prolonge. */
  face: 'a' | 'b';
}

/**
 * Revêtement d'un pignon (28/12/2026) : le sien s'il a été peint à part, sinon celui de la face
 * extérieure du mur en dessous (la façade monte jusqu'au toit, d'une seule teinte).
 */
export function revetementDuPignon(n: Pick<Niveau, 'murs'>, o: OriginePignon): Revetement {
  const m = n.murs.find((x) => x.id === o.murId);
  if (!m) return SANS;
  return m.pignon ?? (o.face === 'a' ? m.faceA : m.faceB);
}
