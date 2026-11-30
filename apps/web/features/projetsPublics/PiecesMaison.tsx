import { cn } from '@ph/ui';
import { anim, trait, type OutilsDessin } from './outilsMaison';

/**
 * Pièces d'eau et confort de la maison en coupe : réseau d'eau et chauffe-eau (plomberie), cuisine
 * équipée, salle de bain des combles, climatisation. Chaque partie passe en couleur si elle est au
 * projet ; les tuyaux et la climatisation n'apparaissent qu'avec leur lot.
 */
export function PiecesMaison({ d }: { d: OutilsDessin }) {
  const { actif, zone, plein, ligne, anime } = d;
  const meuble = (p: 'cuisine' | 'sdb', base = 'fill-blanc') =>
    actif(p) ? 'fill-accent-100 stroke-accent [stroke-width:2]' : cn(base, trait);
  return (
    <>
      {/* Plomberie : réseau d'eau (derrière les meubles) et chauffe-eau */}
      {actif('plomberie') ? (
        <path
          d="M283 452 V464 H529 V404 M529 464 H588 V332 H612 V300"
          className={cn(
            'fill-none stroke-accent [stroke-width:3.5] [stroke-linejoin:round]',
            anime('plomberie', anim.trace),
          )}
        />
      ) : null}
      <rect
        x="270"
        y="390"
        width="26"
        height="62"
        rx="12"
        className={zone('plomberie', 'fill-blanc')}
      />
      <line x1="270" y1="404" x2="296" y2="404" className={ligne('plomberie')} />
      {/* Cuisine : meubles hauts, plan de travail, évier, plaque, meubles bas */}
      <rect x="500" y="350" width="80" height="26" rx="3" className={meuble('cuisine')} />
      {[526, 553].map((x) => (
        <line
          key={x}
          x1={x}
          y1="350"
          x2={x}
          y2="376"
          className={actif('cuisine') ? 'stroke-accent' : trait}
        />
      ))}
      <rect
        x="498"
        y="418"
        width="168"
        height="40"
        rx="3"
        className={meuble('cuisine', 'fill-neutre-200')}
      />
      {[526, 554, 582, 610, 638].map((x) => (
        <line
          key={x}
          x1={x}
          y1="422"
          x2={x}
          y2="454"
          className={actif('cuisine') ? 'stroke-accent' : trait}
        />
      ))}
      <rect
        x="494"
        y="410"
        width="176"
        height="8"
        rx="2"
        className={plein('cuisine', 'fill-neutre-300')}
      />
      <rect x="512" y="410" width="34" height="5" rx="2" className="fill-blanc" />
      <path
        d="M529 410 v-12 h9"
        className={cn(
          'fill-none [stroke-linecap:round]',
          actif('cuisine')
            ? 'stroke-accent-700 [stroke-width:3]'
            : 'stroke-neutre-400 [stroke-width:2.5]',
        )}
      />
      <rect x="600" y="406" width="44" height="4" rx="2" className="fill-nuit" />
      {/* Salle de bain sous les combles : cloison, carrelage, baignoire, douche */}
      <rect x="566" y="256" width="6" height="64" className={cn('fill-neutre-300', trait)} />
      <rect x="572" y="256" width="94" height="64" className={zone('sdb', 'fill-neutre-100')} />
      {[588, 604, 620, 636, 652].map((x) => (
        <line
          key={x}
          x1={x}
          y1="256"
          x2={x}
          y2="296"
          className={actif('sdb') ? 'stroke-accent-300' : 'stroke-neutre-200'}
        />
      ))}
      {[268, 282].map((y) => (
        <line
          key={y}
          x1="572"
          y1={y}
          x2="666"
          y2={y}
          className={actif('sdb') ? 'stroke-accent-300' : 'stroke-neutre-200'}
        />
      ))}
      <path
        d="M580 298 H660 V310 Q660 320 650 320 H590 Q580 320 580 310 Z"
        className={meuble('sdb')}
      />
      <path
        d="M650 298 V264 H640 v6"
        className={cn(
          'fill-none [stroke-linecap:round]',
          actif('sdb')
            ? 'stroke-accent-700 [stroke-width:2.5]'
            : 'stroke-neutre-400 [stroke-width:2]',
        )}
      />
      {actif('sdb')
        ? [636, 640, 644].map((x, i) => (
            <line
              key={x}
              x1={x}
              y1="274"
              x2={x - 2}
              y2="286"
              className={cn(
                'stroke-accent [stroke-width:2] [stroke-linecap:round]',
                anim.chaleur,
                i === 1 && anim.retard1,
                i === 2 && anim.retard2,
              )}
            />
          ))
        : null}
      {/* Climatisation : unité intérieure dans la chambre, unité extérieure */}
      {actif('clim') ? (
        <>
          <rect
            x="290"
            y="262"
            width="58"
            height="16"
            rx="5"
            className="fill-accent-100 stroke-accent [stroke-width:2.5]"
          />
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M${298 + i * 18} 282 q 4 6 0 12`}
              className={cn(
                'fill-none stroke-accent [stroke-width:2] [stroke-linecap:round]',
                anim.chaleur,
                i === 1 && anim.retard1,
                i === 2 && anim.retard2,
              )}
            />
          ))}
          <path d="M690 386 H718" className="stroke-accent [stroke-width:3]" />
          <rect
            x="718"
            y="368"
            width="62"
            height="40"
            rx="6"
            className="fill-accent-100 stroke-accent [stroke-width:2.5]"
          />
          <g className={anim.tourne}>
            <circle
              cx="740"
              cy="388"
              r="13"
              className="fill-blanc stroke-accent [stroke-width:2]"
            />
            <path d="M740 377 V399 M729 388 H751" className="stroke-accent [stroke-width:2]" />
          </g>
        </>
      ) : null}
    </>
  );
}
