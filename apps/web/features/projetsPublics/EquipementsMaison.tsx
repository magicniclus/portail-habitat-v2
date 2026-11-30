import { cn } from '@ph/ui';
import { anim, trait, type OutilsDessin } from './outilsMaison';

/** Vague de chaleur ou d'air (trait ondulé). */
const vague = (x: number, y: number) => `M${x} ${y} q 4 -6 0 -12 q -4 -6 0 -12`;

/**
 * Équipements et mobilier de la maison en coupe : fenêtres, canapé, plan de travail, lit ;
 * tableau électrique, câbles et lampes ; radiateur ; et, seulement s'ils font partie du projet,
 * VMC et pompe à chaleur. Chaque animation ne joue que sur une partie du projet.
 */
export function EquipementsMaison({ d }: { d: OutilsDessin }) {
  const { actif, zone, plein, ligne, anime } = d;
  return (
    <>
      {/* Électricité : tableau, câbles, lampes */}
      <rect
        x="276"
        y="350"
        width="18"
        height="30"
        rx="3"
        className={plein('electricite', 'fill-neutre-200')}
      />
      <path
        d="M287 355 l-5 9 h6 l-5 9"
        className={
          actif('electricite') ? 'fill-none stroke-blanc [stroke-width:2]' : cn('fill-none', trait)
        }
      />
      {actif('electricite') ? (
        <path
          d="M294 356 H420 V342 M420 352 V342 M294 372 H440 V446 M440 446 h10"
          className={cn(ligne('electricite'), anime('electricite', anim.trace))}
        />
      ) : null}
      {[420, 610].map((x) => (
        <g key={x}>
          <line x1={x} y1="340" x2={x} y2="350" className={trait} />
          {actif('electricite') ? (
            <circle cx={x} cy="358" r="16" className={cn('fill-accent-200', anim.lueur)} />
          ) : null}
          <circle cx={x} cy="356" r="7" className={zone('electricite', 'fill-neutre-100')} />
        </g>
      ))}
      <rect
        x="446"
        y="440"
        width="10"
        height="12"
        rx="2"
        className={zone('electricite', 'fill-blanc')}
      />
      {/* Chauffage : radiateur à colonnes sur pieds, robinet et tuyau */}
      <g
        className={
          actif('chauffage')
            ? 'fill-accent-100 stroke-accent [stroke-width:2]'
            : cn('fill-blanc', trait)
        }
      >
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <rect key={i} x={302 + i * 9.5} y="424" width="8" height="30" rx="4" />
        ))}
        <rect x="300" y="428" width="70" height="4" rx="2" />
        <rect x="300" y="446" width="70" height="4" rx="2" />
        <rect x="304" y="454" width="4" height="4" />
        <rect x="362" y="454" width="4" height="4" />
      </g>
      <path
        d="M371 448 h6 v10"
        className={cn(
          'fill-none [stroke-linecap:round]',
          actif('chauffage')
            ? 'stroke-accent-700 [stroke-width:3]'
            : 'stroke-neutre-400 [stroke-width:2.5]',
        )}
      />
      <circle
        cx="376"
        cy="444"
        r="3.5"
        className={actif('chauffage') ? 'fill-accent-700' : 'fill-neutre-400'}
      />
      {actif('chauffage')
        ? [316, 335, 354].map((x, i) => (
            <path
              key={x}
              d={vague(x, 424)}
              className={cn(
                'fill-none stroke-accent [stroke-width:2.5] [stroke-linecap:round]',
                anim.chaleur,
                i === 1 && anim.retard1,
                i === 2 && anim.retard2,
              )}
            />
          ))
        : null}
      {/* Ventilation : VMC dans les combles, gaines vers les pièces */}
      {actif('ventilation') ? (
        <>
          <path
            d="M600 300 V340 M600 300 H640"
            className={cn('fill-none stroke-accent [stroke-width:5] [stroke-linecap:round]')}
          />
          <rect
            x="574"
            y="286"
            width="52"
            height="28"
            rx="5"
            className="fill-accent-100 stroke-accent [stroke-width:2.5]"
          />
          <g className={anim.tourne}>
            <circle
              cx="600"
              cy="300"
              r="10"
              className="fill-blanc stroke-accent [stroke-width:2]"
            />
            <path d="M600 291 V309 M591 300 H609" className="stroke-accent [stroke-width:2]" />
          </g>
          {[0, 1].map((i) => (
            <path
              key={i}
              d={vague(648, 312)}
              transform="rotate(90 648 300)"
              className={cn(
                'fill-none stroke-accent [stroke-width:2]',
                anim.souffle,
                i === 1 && anim.retard1,
              )}
            />
          ))}
        </>
      ) : null}
      {/* Pompe à chaleur : unité extérieure */}
      {actif('pac') ? (
        <>
          <path
            d="M690 448 H718"
            className="stroke-accent [stroke-width:4] [stroke-linecap:round]"
          />
          <rect
            x="716"
            y="430"
            width="96"
            height="66"
            rx="8"
            className="fill-accent-100 stroke-accent [stroke-width:2.5]"
          />
          <circle cx="752" cy="463" r="24" className="fill-blanc stroke-accent [stroke-width:2]" />
          <g className={anim.tourne}>
            <path
              d="M752 441 C760 452 760 456 752 463 C744 456 744 452 752 441 Z M752 485 C744 474 744 470 752 463 C760 470 760 474 752 485 Z"
              className="fill-accent"
            />
          </g>
          {[788, 796].map((x) => (
            <line
              key={x}
              x1={x}
              y1="444"
              x2={x}
              y2="482"
              className="stroke-accent-300 [stroke-width:2]"
            />
          ))}
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M818 ${448 + i * 14} q 8 -4 16 0`}
              className={cn(
                'fill-none stroke-accent [stroke-width:2.5] [stroke-linecap:round]',
                anim.souffle,
                i === 1 && anim.retard1,
                i === 2 && anim.retard2,
              )}
            />
          ))}
        </>
      ) : null}
    </>
  );
}
