import { DecorMaison } from './DecorMaison';
import { EquipementsMaison } from './EquipementsMaison';
import { MobilierMaison } from './MobilierMaison';
import { PiecesMaison } from './PiecesMaison';
import { ReperesMaison } from './ReperesMaison';
import { outilsDessin, type PartieMaison } from './outilsMaison';
import { StructureMaison } from './StructureMaison';

export type { PartieMaison } from './outilsMaison';

/** Repère numéroté de chaque partie (coordonnées du dessin 960 × 560). */
const REPERES: Record<PartieMaison, [number, number]> = {
  couverture: [330, 176],
  charpente: [470, 160],
  solaire: [640, 148],
  ventilation: [470, 290],
  isolation: [258, 300],
  electricite: [285, 336],
  placo: [476, 396],
  peinture: [450, 340],
  chauffage: [335, 470],
  sols: [420, 476],
  maconnerie: [600, 492],
  pac: [764, 418],
  cuisine: [540, 392],
  sdb: [600, 262],
  plomberie: [283, 384],
  menuiserie: [372, 364],
  facade: [697, 330],
  clim: [319, 258],
};

/**
 * Maison en coupe (SVG, couleurs du thème) dans son décor : chaque partie concernée par le projet
 * passe en couleur d'accent, s'anime (chaleur, peinture, ventilateurs, reflets…) et porte un repère
 * numéroté comme les lots. Rien ne bouge hors du projet ; tout s'arrête si les animations sont
 * réduites.
 */
export function MaisonTravaux({
  parties,
}: {
  /** Partie → son numéro (celui du lot), son nom et son détail pour la bulle. */
  parties: Map<PartieMaison, { n: number; titre: string; detail?: string | undefined }>;
}) {
  const d = outilsDessin(new Map([...parties].map(([p, e]) => [p, e.n])));
  return (
    <svg
      viewBox="50 40 880 500"
      role="group"
      className="block h-auto w-full"
      aria-label="Les travaux du projet, partie par partie : survolez un numéro pour le détail"
    >
      <DecorMaison />
      <StructureMaison d={d} />
      <MobilierMaison d={d} />
      <PiecesMaison d={d} />
      <EquipementsMaison d={d} />
      <ReperesMaison
        reperes={[...parties.entries()].map(([p, e]) => ({
          ...e,
          x: REPERES[p][0],
          y: REPERES[p][1],
        }))}
      />
    </svg>
  );
}
