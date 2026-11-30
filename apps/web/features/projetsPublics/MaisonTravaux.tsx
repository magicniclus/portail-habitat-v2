import { cn } from '@ph/ui';
import { DecorMaison } from './DecorMaison';
import { EquipementsMaison } from './EquipementsMaison';
import { MobilierMaison } from './MobilierMaison';
import { PiecesMaison } from './PiecesMaison';
import { anim, outilsDessin, type PartieMaison } from './outilsMaison';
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
export function MaisonTravaux({ parties }: { parties: Map<PartieMaison, number> }) {
  const d = outilsDessin(parties);
  return (
    <svg
      viewBox="50 40 880 500"
      role="img"
      className="block h-auto w-full"
      aria-labelledby="maison-titre"
    >
      <title id="maison-titre">Les travaux du projet, partie par partie</title>
      <DecorMaison />
      <StructureMaison d={d} />
      <MobilierMaison d={d} />
      <PiecesMaison d={d} />
      <EquipementsMaison d={d} />
      {[...parties.entries()].map(([p, n]) => {
        const [x, y] = REPERES[p];
        return (
          <g key={p} aria-hidden="true">
            <circle cx={x} cy={y} r="15" className={cn('fill-accent/40', anim.repere)} />
            <circle cx={x} cy={y} r="15" className="fill-accent stroke-blanc [stroke-width:3]" />
            <text x={x} y={y + 5} textAnchor="middle" className="fill-blanc text-[14px] font-bold">
              {n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
