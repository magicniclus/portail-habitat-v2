import { cn } from '@ph/ui';
import { EquipementsMaison } from './EquipementsMaison';
import { outilsDessin, trait, type PartieMaison } from './outilsMaison';

export type { PartieMaison } from './outilsMaison';

/** Repère numéroté de chaque partie (coordonnées du dessin 800 × 470). */
const REPERES: Record<PartieMaison, [number, number]> = {
  couverture: [250, 120],
  charpente: [380, 150],
  solaire: [520, 118],
  ventilation: [300, 182],
  isolation: [176, 300],
  electricite: [212, 250],
  placo: [380, 300],
  peinture: [500, 262],
  chauffage: [292, 372],
  sols: [470, 398],
  maconnerie: [600, 410],
  pac: [672, 330],
};

/**
 * Maison en coupe (SVG, couleurs du thème) : chaque partie concernée par le projet passe en couleur
 * d'accent avec un repère numéroté qui pulse ; ventilateurs et ampoule légèrement animés.
 * Les animations s'arrêtent avec `prefers-reduced-motion`.
 */
export function MaisonTravaux({ parties }: { parties: Map<PartieMaison, number> }) {
  const d = outilsDessin(parties);
  const { actif, zone, ligne, groupe } = d;
  return (
    <svg viewBox="0 0 800 470" role="img" className="h-auto w-full" aria-labelledby="maison-titre">
      <title id="maison-titre">Les travaux du projet, partie par partie</title>
      {/* Sol et jardin */}
      <rect x="0" y="420" width="800" height="50" className="fill-neutre-100" />
      <line x1="0" y1="420" x2="800" y2="420" className={trait} />
      {/* Maçonnerie : soubassement en briques */}
      {groupe(
        'maconnerie',
        <>
          <rect
            x="160"
            y="398"
            width="440"
            height="22"
            className={zone('maconnerie', 'fill-neutre-100')}
          />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <line
              key={i}
              x1={200 + i * 40}
              y1="398"
              x2={200 + i * 40}
              y2="420"
              className={ligne('maconnerie')}
            />
          ))}
        </>,
      )}
      {/* Murs et isolation dans l'épaisseur */}
      {groupe(
        'isolation',
        <>
          <rect
            x="160"
            y="210"
            width="20"
            height="188"
            className={zone('isolation', 'fill-neutre-100')}
          />
          <rect
            x="580"
            y="210"
            width="20"
            height="188"
            className={zone('isolation', 'fill-neutre-100')}
          />
          <rect
            x="180"
            y="200"
            width="400"
            height="10"
            className={zone('isolation', 'fill-neutre-100')}
          />
          <path
            d="M163 220 l14 12 l-14 12 l14 12 l-14 12 l14 12 l-14 12 l14 12 l-14 12 l14 12 l-14 12 l14 12 l-14 12 l14 12"
            className={ligne('isolation')}
          />
        </>,
      )}
      {/* Pièces : placo (cloison) et peinture (mur de droite) */}
      <rect x="180" y="210" width="400" height="188" className="fill-blanc" />
      {groupe(
        'peinture',
        <>
          <rect x="392" y="222" width="176" height="164" rx="4" className={zone('peinture')} />
          <g
            className={cn(
              actif('peinture') && 'motion-safe:animate-[bounce_3s_ease-in-out_infinite]',
            )}
          >
            <rect
              x="470"
              y="276"
              width="40"
              height="14"
              rx="5"
              className={zone('peinture', 'fill-neutre-100')}
            />
            <line x1="490" y1="290" x2="490" y2="318" className={ligne('peinture')} />
          </g>
        </>,
      )}
      {groupe(
        'placo',
        <>
          <rect
            x="372"
            y="210"
            width="16"
            height="188"
            className={zone('placo', 'fill-neutre-100')}
          />
          {[250, 290, 330, 370].map((y) => (
            <line key={y} x1="372" y1={y} x2="388" y2={y} className={ligne('placo')} />
          ))}
        </>,
      )}
      {/* Sols : lames de parquet */}
      {groupe(
        'sols',
        <>
          <rect
            x="180"
            y="386"
            width="400"
            height="12"
            className={zone('sols', 'fill-neutre-100')}
          />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <line
              key={i}
              x1={210 + i * 50}
              y1="386"
              x2={210 + i * 50}
              y2="398"
              className={ligne('sols')}
            />
          ))}
        </>,
      )}
      {/* Charpente (dans les combles) puis couverture */}
      {groupe(
        'charpente',
        <path
          d="M190 200 L380 88 L570 200 M380 88 V200 M285 144 L330 200 M475 144 L430 200 M190 200 H570"
          className={ligne('charpente')}
        />,
      )}
      {groupe(
        'couverture',
        <>
          <path
            d="M140 214 L380 66 L620 214 L600 214 L380 82 L160 214 Z"
            className={zone('couverture', 'fill-neutre-100')}
          />
          <path
            d="M175 190 L380 66 M210 214 L380 110"
            strokeDasharray="10 8"
            className={ligne('couverture')}
          />
        </>,
      )}
      <EquipementsMaison d={d} />
      {/* Repères numérotés (même ordre que les lots) */}
      {[...parties.entries()].map(([p, n]) => {
        const [x, y] = REPERES[p];
        return (
          <g key={p} aria-hidden="true">
            <circle
              cx={x}
              cy={y}
              r="17"
              className="fill-accent/30 motion-safe:animate-ping [transform-box:fill-box] origin-center"
            />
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
