import { cn } from '@ph/ui';
import { anim, trait, type OutilsDessin } from './outilsMaison';
import { ToitureMaison } from './ToitureMaison';

/** Symbole d'isolant : demi-cercles alternés, à la verticale (mur) ou à l'horizontale (plancher). */
function bobine(c: number, debut: number, fin: number, vertical: boolean): string {
  const n = Math.floor((fin - debut) / 12);
  const pas = Array.from({ length: n }, (_, i) =>
    vertical ? `a6 6 0 0 ${i % 2} 0 12` : `a6 6 0 0 ${i % 2} 12 0`,
  ).join(' ');
  return vertical ? `M${c} ${debut} ${pas}` : `M${debut} ${c} ${pas}`;
}

/**
 * Gros œuvre et second œuvre de la maison en coupe : soubassement, murs et isolation, planchers et
 * parquet, cloison en placo, mur à peindre, combles et charpente, toiture en tuiles, cheminée.
 */
export function StructureMaison({ d }: { d: OutilsDessin }) {
  const { actif, zone, plein, ligne, anime } = d;
  return (
    <>
      {/* Cheminée et fumée (derrière la toiture) */}
      <rect
        x="560"
        y="116"
        width="32"
        height="70"
        rx="2"
        className={cn('fill-neutre-300', trait)}
      />
      <rect
        x="555"
        y="110"
        width="42"
        height="10"
        rx="2"
        className={cn('fill-neutre-400', trait)}
      />
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx={576}
          cy={98}
          r={9}
          className={cn(
            'fill-neutre-300',
            anim.fumee,
            i === 1 && anim.retard1,
            i === 2 && anim.retard2,
          )}
        />
      ))}
      {/* Intérieur : combles et deux pièces */}
      <path d="M250 252 L470 110 L690 252 V470 H250 Z" className="fill-blanc" />
      <rect x="266" y="340" width="204" height="118" className="fill-neutre-100" />
      {/* Mur à peindre (pièce de droite) */}
      <rect
        x="482"
        y="340"
        width="192"
        height="118"
        className={zone('peinture', 'fill-neutre-100')}
      />
      {actif('peinture') ? (
        <>
          <rect
            x="500"
            y="346"
            width="34"
            height="106"
            rx="3"
            className={cn('fill-accent-300', anime('peinture', anim.coulee))}
          />
          <g className={anime('peinture', anim.rouleau)}>
            <rect
              x="542"
              y="352"
              width="44"
              height="16"
              rx="7"
              className="fill-accent stroke-accent-700 [stroke-width:1.5]"
            />
            <path
              d="M564 368 V392 H552"
              className="fill-none stroke-accent-700 [stroke-width:3] [stroke-linecap:round]"
            />
          </g>
        </>
      ) : null}
      {/* Murs extérieurs */}
      <rect x="250" y="252" width="16" height="218" className={cn('fill-neutre-200', trait)} />
      <rect x="674" y="252" width="16" height="218" className={cn('fill-neutre-200', trait)} />
      {/* Isolant (laine en boucles) : murs, plancher des combles et rampants, si le projet l'inclut */}
      {actif('isolation') ? (
        <g className="fill-none stroke-accent [stroke-width:2] [stroke-linecap:round]">
          <rect
            x="250"
            y="252"
            width="16"
            height="218"
            className="fill-accent-100 stroke-accent [stroke-width:2.5]"
          />
          <rect
            x="674"
            y="252"
            width="16"
            height="218"
            className="fill-accent-100 stroke-accent [stroke-width:2.5]"
          />
          <rect
            x="266"
            y="320"
            width="408"
            height="12"
            rx="2"
            className="fill-accent-100 stroke-accent [stroke-width:2]"
          />
          <path d={bobine(258, 258, 466, true)} />
          <path d={bobine(682, 258, 466, true)} />
          <path d={bobine(270, 326, 670, false)} />
          <path
            d="M268 246 L470 118 L672 246"
            className="stroke-accent-200 [stroke-width:12] [stroke-linejoin:round]"
          />
          <path
            d="M268 246 L470 118 L672 246"
            className="stroke-accent [stroke-width:2] [stroke-dasharray:2_8]"
          />
        </g>
      ) : null}
      {/* Plancher des combles */}
      <rect x="266" y="332" width="408" height="8" className={cn('fill-neutre-300', trait)} />
      {/* Cloison en placo */}
      <rect x="470" y="340" width="12" height="118" className={zone('placo', 'fill-neutre-200')} />
      {[362, 386, 410, 434].map((y) => (
        <line key={y} x1="470" y1={y} x2="482" y2={y} className={ligne('placo')} />
      ))}
      <path d="M266 340 H674" className={cn(ligne('placo'), anime('placo', anim.trace))} />
      {/* Sols : parquet du rez-de-chaussée, avec un reflet qui passe */}
      <rect x="266" y="458" width="408" height="12" className={zone('sols', 'fill-neutre-300')} />
      {[300, 340, 380, 420, 460, 500, 540, 580, 620, 660].map((x) => (
        <line key={x} x1={x} y1="458" x2={x - 8} y2="470" className={ligne('sols')} />
      ))}
      {actif('sols') ? (
        <g clipPath="url(#maison-sol)">
          <rect
            x="266"
            y="456"
            width="80"
            height="16"
            fill="url(#maison-reflet)"
            className={anim.reflet}
          />
        </g>
      ) : null}
      <clipPath id="maison-sol">
        <rect x="266" y="458" width="408" height="12" />
      </clipPath>
      {/* Dalle et soubassement en briques */}
      <rect x="250" y="470" width="440" height="10" className={cn('fill-neutre-400', trait)} />
      <rect
        x="240"
        y="480"
        width="460"
        height="24"
        className={plein('maconnerie', 'fill-neutre-200')}
      />
      {[0, 1].map((r) =>
        Array.from({ length: 11 }, (_, i) => (
          <line
            key={`${r}-${i}`}
            x1={262 + i * 42 + r * 21}
            y1={480 + r * 12}
            x2={262 + i * 42 + r * 21}
            y2={492 + r * 12}
            className={actif('maconnerie') ? 'stroke-accent-700 [stroke-width:1.5]' : trait}
          />
        )),
      )}
      <line
        x1="240"
        y1="492"
        x2="700"
        y2="492"
        className={actif('maconnerie') ? 'stroke-accent-700 [stroke-width:1.5]' : trait}
      />
      <ToitureMaison d={d} />
    </>
  );
}
