import { cn } from '@ph/ui';
import { anim, trait, type OutilsDessin } from './outilsMaison';
import { ToitureMaison } from './ToitureMaison';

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
      {/* Isolation des combles et des murs */}
      <rect
        x="266"
        y="322"
        width="408"
        height="10"
        rx="2"
        className={zone('isolation', 'fill-neutre-100')}
      />
      <rect
        x="250"
        y="252"
        width="16"
        height="218"
        className={zone('isolation', 'fill-neutre-200')}
      />
      <rect
        x="674"
        y="252"
        width="16"
        height="218"
        className={zone('isolation', 'fill-neutre-200')}
      />
      <path
        d="M253 262 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10"
        className={ligne('isolation')}
      />
      <path
        d="M677 262 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10 l10 10 l-10 10"
        className={ligne('isolation')}
      />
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
