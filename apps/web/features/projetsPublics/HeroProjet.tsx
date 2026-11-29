import type { VuePubliqueProjet } from '@ph/core/projets';
import { cn } from '@ph/ui';
import {
  ArrowLeftIcon,
  CalendarBlankIcon,
  MapPinIcon,
  RulerIcon,
  WalletIcon,
} from '@phosphor-icons/react/ssr';
import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { conteneur } from '@/features/landings/styles';

/** « Électricité, placo… · maison de 120 m² » → travaux, puis le logement (en accent). */
function deuxParties(titre: string): [string, string | null] {
  const i = titre.lastIndexOf(' · ');
  return i < 0 ? [titre, null] : [titre.slice(0, i), titre.slice(i + 3)];
}

/**
 * En-tête d'un projet (même gabarit que les landings) : surtitre, grand titre avec le logement
 * en accent, métiers concernés, bandeau des informations clés ; le formulaire à droite, fixe.
 */
export function HeroProjet({ v, formulaire }: { v: VuePubliqueProjet; formulaire: ReactNode }) {
  const [travaux, bien] = deuxParties(v.titre);
  const infos = [
    { icone: MapPinIcon, libelle: 'Secteur', valeur: v.lieu },
    { icone: WalletIcon, libelle: 'Budget', valeur: v.budget },
    { icone: CalendarBlankIcon, libelle: 'Délai', valeur: v.delai },
    ...(v.surface ? [{ icone: RulerIcon, libelle: 'Surface', valeur: v.surface }] : []),
  ];
  return (
    <section
      className="relative overflow-hidden bg-[linear-gradient(180deg,var(--color-blanc)_0%,var(--accent-100)_100%)]"
      style={{
        backgroundImage:
          'radial-gradient(60% 55% at 90% 0%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 70%), linear-gradient(180deg, var(--color-blanc) 0%, var(--accent-100) 100%)',
      }}
    >
      <div
        className={cn(
          conteneur,
          'grid items-start gap-x-[clamp(28px,4vw,60px)] gap-y-8 py-[clamp(24px,4vw,56px)] min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]',
        )}
      >
        <div className="grid min-w-0 gap-5">
          <Link
            href={'/pro/projets' as Route}
            className="inline-flex w-fit items-center gap-1.5 text-[15px] font-semibold text-accent-700"
          >
            <ArrowLeftIcon size={16} weight="bold" aria-hidden="true" />
            Tous les projets à chiffrer
          </Link>
          <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] font-bold tracking-wide text-accent-700 uppercase">
            <span>Projet n°{v.numero}</span>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-[12px] normal-case',
                v.ouvert ? 'bg-succes-fond text-succes' : 'bg-neutre-100 text-neutre-800',
              )}
            >
              <span
                aria-hidden="true"
                className={cn('size-2 rounded-full', v.ouvert ? 'bg-succes' : 'bg-neutre-500')}
              />
              {v.ouvert ? 'Ouvert aux devis' : 'Clôturé'}
            </span>
            {v.publie ? (
              <span className="font-semibold tracking-normal text-neutre-700 normal-case">
                Publié {v.publie}
              </span>
            ) : null}
          </p>
          <h1 className="m-0 text-[clamp(28px,3.8vw,48px)] leading-[1.08] tracking-[-0.02em]">
            {travaux}
            {bien ? (
              <>
                {' '}
                <span className="accent-editorial">{bien}</span>
              </>
            ) : null}
          </h1>
          <ul aria-label="Métiers concernés" className="m-0 flex list-none flex-wrap gap-2 p-0">
            {[v.metier, ...v.metiersSecondaires].map((m) => (
              <li
                key={m}
                className="rounded-pill border border-accent-300 bg-blanc px-3.5 py-1.5 text-[14px] font-semibold"
              >
                {m}
              </li>
            ))}
          </ul>
          <dl className="m-0 grid grid-cols-2 gap-px overflow-hidden rounded-[18px] border border-trait bg-trait shadow-sm">
            {infos.map(({ icone: Icone, libelle, valeur }) => (
              <div
                key={libelle}
                className="flex items-start gap-3 bg-blanc p-[clamp(12px,1.6vw,16px)] max-[420px]:flex-col max-[420px]:gap-2"
              >
                <span className="flex size-10 flex-none items-center justify-center rounded-full bg-accent-100 text-accent-700">
                  <Icone size={20} weight="bold" aria-hidden="true" />
                </span>
                <div className="grid min-w-0 gap-0.5">
                  <dt className="text-[13px] text-neutre-700">{libelle}</dt>
                  <dd className="m-0 text-[16px] leading-[22px] font-bold">{valeur}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
        <div data-formulaire-landing className="grid gap-3 min-[900px]:sticky min-[900px]:top-24">
          {formulaire}
        </div>
      </div>
    </section>
  );
}
