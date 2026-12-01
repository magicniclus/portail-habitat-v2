import { cn } from '@ph/ui';
import { CheckIcon } from '@phosphor-icons/react/ssr';
import type { ReactNode } from 'react';

/** Quadrillage de plan sur fond nuit, comme les pages projets publiques. */
const FOND = {
  backgroundImage: [
    'radial-gradient(50% 90% at 100% 0%, color-mix(in srgb, var(--accent) 30%, transparent), transparent 70%)',
    'linear-gradient(color-mix(in srgb, var(--color-blanc) 6%, transparent) 1px, transparent 1px)',
    'linear-gradient(90deg, color-mix(in srgb, var(--color-blanc) 6%, transparent) 1px, transparent 1px)',
  ].join(', '),
  backgroundSize: 'auto, 28px 28px, 28px 28px',
};

/**
 * Bandeau d'en-tête des pages « Trouver des clients » de l'espace pro (Demandes clients, Projets
 * publiés) : titre, phrase d'accroche (le chiffre en couleur), garanties en pastilles, actions.
 */
export function BandeauPro({
  titre,
  accroche,
  garanties,
  actions,
}: {
  titre: string;
  accroche: ReactNode;
  garanties: readonly string[];
  actions?: ReactNode;
}) {
  return (
    <section
      className="grid gap-4 overflow-hidden rounded-[22px] bg-nuit p-[clamp(18px,3vw,32px)] text-blanc shadow-lg"
      style={FOND}
    >
      <div className="grid gap-2">
        <h1 className="m-0 text-[clamp(26px,3vw,36px)] leading-[1.1] text-blanc">{titre}</h1>
        <p className="m-0 text-[clamp(17px,1.8vw,21px)] font-semibold text-blanc">{accroche}</p>
      </div>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {garanties.map((g) => (
          <li
            key={g}
            className="flex items-center gap-1.5 rounded-pill border border-blanc/20 bg-blanc/10 px-3 py-1.5 text-[14px] font-semibold"
          >
            <CheckIcon size={14} weight="bold" aria-hidden="true" className="text-accent-300" />
            {g}
          </li>
        ))}
      </ul>
      {actions ? <div className={cn('flex flex-wrap gap-2')}>{actions}</div> : null}
    </section>
  );
}
