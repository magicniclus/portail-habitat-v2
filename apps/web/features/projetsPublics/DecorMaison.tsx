import { cn } from '@ph/ui';
import { anim, trait } from './outilsMaison';

/** Nuage : trois bulles blanches. */
function Nuage({
  x,
  y,
  k = 1,
  lent = false,
}: {
  x: number;
  y: number;
  k?: number;
  lent?: boolean;
}) {
  return (
    <g className={lent ? anim.nuageLent : anim.nuage}>
      <g transform={`translate(${x} ${y}) scale(${k})`} className="fill-blanc">
        <ellipse cx="0" cy="10" rx="46" ry="16" />
        <circle cx="-16" cy="2" r="18" />
        <circle cx="12" cy="-4" r="24" />
      </g>
    </g>
  );
}

/**
 * Décor de la maison en coupe : ciel en dégradé, soleil, nuages qui dérivent, collines, arbre qui
 * se balance, clôture et sol. Les couleurs viennent du thème (aucune valeur en dur).
 */
export function DecorMaison() {
  return (
    <>
      <defs>
        <linearGradient id="maison-ciel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--color-accent-100)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-blanc)' }} />
        </linearGradient>
        <linearGradient id="maison-reflet" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--color-blanc)', stopOpacity: 0 }} />
          <stop offset="0.5" style={{ stopColor: 'var(--color-blanc)', stopOpacity: 0.9 }} />
          <stop offset="1" style={{ stopColor: 'var(--color-blanc)', stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <rect width="960" height="560" fill="url(#maison-ciel)" />
      {/* Soleil */}
      <circle cx="850" cy="92" r="62" className={cn('fill-accent-200 opacity-50', anim.soleil)} />
      <circle cx="850" cy="92" r="36" className="fill-accent-300" />
      <Nuage x={160} y={86} />
      <Nuage x={690} y={56} k={0.75} lent />
      <Nuage x={420} y={40} k={0.55} />
      {/* Collines */}
      <path
        d="M0 450 Q 170 380 380 430 T 760 410 T 960 430 V560 H0 Z"
        className="fill-neutre-100"
      />
      <path
        d="M0 480 Q 240 440 520 470 T 960 462 V560 H0 Z"
        className="fill-neutre-200 opacity-60"
      />
      {/* Arbre */}
      <g className={anim.arbre}>
        <rect x="118" y="392" width="14" height="112" rx="4" className="fill-neutre-500" />
        <circle cx="125" cy="372" r="50" className="fill-succes opacity-30" />
        <circle cx="92" cy="400" r="32" className="fill-succes opacity-40" />
        <circle cx="160" cy="398" r="34" className="fill-succes opacity-35" />
      </g>
      {/* Haie et clôture */}
      <ellipse cx="200" cy="500" rx="34" ry="16" className="fill-succes opacity-30" />
      <g className={trait}>
        {[838, 862, 886, 910, 934].map((x) => (
          <rect key={x} x={x} y="452" width="10" height="50" rx="3" className="fill-blanc" />
        ))}
        <line x1="832" y1="468" x2="952" y2="468" />
        <line x1="832" y1="488" x2="952" y2="488" />
      </g>
      {/* Sol */}
      <rect x="0" y="502" width="960" height="58" className="fill-neutre-200" />
      <path d="M0 502 H960" className={trait} />
    </>
  );
}
