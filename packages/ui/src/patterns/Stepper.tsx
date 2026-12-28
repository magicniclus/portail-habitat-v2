import { CheckIcon } from '@phosphor-icons/react/ssr';
import { cn } from '../cn';

export interface StepperProps {
  etapes: string[];
  /** Index de l'étape courante (0 = première). */
  courante: number;
  className?: string;
}

/**
 * Étapes d'un parcours (simulateur, diagnostic, avis, onboarding). Barre compacte en pilule :
 * étapes reliées par un trait, étape courante mise en valeur, étapes faites cochées (refait le
 * 28/12/2026, demande du propriétaire). Sous 640 px : « Étape 2 sur 5 » + titre et barre.
 */
export function Stepper({ etapes, courante, className }: StepperProps) {
  return (
    <nav aria-label="Étapes" className={className}>
      <p className="m-0 text-sm font-semibold text-neutre-700 sm:hidden">
        Étape {courante + 1} sur {etapes.length} ·{' '}
        <span className="text-texte">{etapes[courante]}</span>
      </p>
      <div
        aria-hidden="true"
        className="mt-2 h-1.5 overflow-hidden rounded-pill bg-neutre-200 sm:hidden"
      >
        <div
          className="h-full rounded-pill bg-accent"
          style={{ width: `${((courante + 1) / etapes.length) * 100}%` }}
        />
      </div>
      <ol className="m-0 hidden w-fit max-w-full list-none items-center gap-1 rounded-pill border border-trait bg-blanc p-1.5 shadow-sm sm:flex">
        {etapes.map((etape, i) => {
          const etat = i < courante ? 'fait' : i === courante ? 'courant' : 'avenir';
          return (
            <li
              key={etape}
              aria-current={etat === 'courant' ? 'step' : undefined}
              className="flex items-center gap-1"
            >
              {i > 0 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-0.5 w-5 flex-none rounded-pill lg:w-8',
                    etat === 'avenir' ? 'bg-neutre-200' : 'bg-accent',
                  )}
                />
              ) : null}
              <span
                className={cn(
                  'flex items-center gap-2 rounded-pill py-1 pr-3.5 pl-1 text-sm whitespace-nowrap',
                  etat === 'courant' && 'bg-accent-100 font-bold text-accent-700',
                  etat === 'fait' && 'font-semibold text-texte',
                  etat === 'avenir' && 'text-neutre-700',
                )}
              >
                <span
                  className={cn(
                    'grid size-7 flex-none place-items-center rounded-pill text-[13px] font-bold',
                    etat === 'courant' && 'bg-accent text-blanc shadow-sm',
                    etat === 'fait' && 'bg-accent-100 text-accent-700',
                    etat === 'avenir' && 'bg-neutre-100 text-neutre-700',
                  )}
                >
                  {etat === 'fait' ? <CheckIcon weight="bold" aria-hidden="true" /> : i + 1}
                </span>
                {etape}
                {etat === 'fait' && <span className="sr-only"> (terminée)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
