import { cn } from '@ph/ui';
import type { OutilsDessin } from './outilsMaison';

const TUILES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** Charpente des combles, toiture en tuiles et gouttières de la maison en coupe. */
export function ToitureMaison({ d }: { d: OutilsDessin }) {
  const { actif, plein, ligne } = d;
  return (
    <>
      {/* Charpente dans les combles */}
      <path
        d="M270 250 L470 122 L670 250 M470 122 V250 M378 191 H562 M470 186 L400 250 M470 186 L540 250 M266 250 H674"
        className={cn(ligne('charpente'), actif('charpente') && '[stroke-width:4]')}
      />
      {/* Toiture : tuiles et gouttières */}
      <path
        d="M226 256 L470 92 L714 256 H690 L470 110 L250 256 Z"
        className={plein('couverture', 'fill-neutre-400')}
      />
      {TUILES.map((i) => (
        <g
          key={i}
          className={
            actif('couverture')
              ? 'stroke-accent-100 [stroke-width:1.5]'
              : 'stroke-neutre-200 [stroke-width:1.5]'
          }
        >
          <line x1={250 + i * 20} y1={240 - i * 13.4} x2={232 + i * 20} y2={252 - i * 13.4} />
          <line x1={690 - i * 20} y1={240 - i * 13.4} x2={708 - i * 20} y2={252 - i * 13.4} />
        </g>
      ))}
      <rect
        x="216"
        y="254"
        width="22"
        height="8"
        rx="3"
        className={plein('couverture', 'fill-neutre-500')}
      />
      <rect
        x="702"
        y="254"
        width="22"
        height="8"
        rx="3"
        className={plein('couverture', 'fill-neutre-500')}
      />
    </>
  );
}
