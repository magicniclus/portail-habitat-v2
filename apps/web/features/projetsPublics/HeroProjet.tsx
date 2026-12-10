import { enteteProjet, structurerDescription, type VuePubliqueProjet } from '@ph/core/projets';
import { cn } from '@ph/ui';
import {
  CalendarBlankIcon,
  CaretRightIcon,
  MapPinIcon,
  RulerIcon,
  WalletIcon,
} from '@phosphor-icons/react/ssr';
import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { conteneur } from '@/features/landings/styles';

/** Quadrillage de plan sur fond nuit, et un halo de la couleur d'accent. */
const FOND = {
  backgroundImage: [
    'linear-gradient(color-mix(in srgb, var(--color-blanc) 6%, transparent) 1px, transparent 1px)',
    'linear-gradient(90deg, color-mix(in srgb, var(--color-blanc) 6%, transparent) 1px, transparent 1px)',
  ].join(', '),
  backgroundSize: '32px 32px, 32px 32px',
};

/**
 * En-tête d'une page projet, façon plan de chantier : le logement et la ville en grand, le nombre
 * de corps de métier (ou les travaux) en accent, les métiers recherchés et les informations clés ;
 * le formulaire pour proposer son devis à droite.
 */
export function HeroProjet({ v, formulaire }: { v: VuePubliqueProjet; formulaire: ReactNode }) {
  const d = structurerDescription(v.description);
  const ville = v.lieu.replace(/\s*\(.*\)$/, '');
  const { ligne1, ligne2 } = enteteProjet(v.titre, ville, d.lots.length);
  const infos = [
    { icone: MapPinIcon, libelle: 'Secteur', valeur: v.lieu },
    { icone: RulerIcon, libelle: 'Surface', valeur: v.surface ?? 'À préciser' },
    { icone: WalletIcon, libelle: 'Budget estimé', valeur: v.budget },
    { icone: CalendarBlankIcon, libelle: 'Délai', valeur: v.delai },
  ];
  return (
    <section className="relative overflow-hidden bg-nuit text-blanc" style={FOND}>
      <div
        className={cn(
          conteneur,
          'grid items-start gap-x-[clamp(28px,4vw,64px)] gap-y-8 py-[clamp(28px,5vw,72px)] min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(340px,0.8fr)]',
        )}
      >
        <div className="grid min-w-0 gap-6">
          <nav aria-label="Fil d’Ariane" className="text-[14px] text-blanc/75">
            <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0">
              <li>
                <Link href={'/pro/projets' as Route} className="text-blanc/85 hover:text-blanc">
                  Projets
                </Link>
              </li>
              <CaretRightIcon size={12} aria-hidden="true" />
              <li>
                <Link
                  href={`/pro/projets/departement/${v.departement}` as Route}
                  className="text-blanc/85 hover:text-blanc"
                >
                  Département {v.departement}
                </Link>
              </li>
              <CaretRightIcon size={12} aria-hidden="true" />
              <li aria-current="page" className="font-semibold text-blanc">
                Projet n°{v.numero}
              </li>
            </ol>
          </nav>
          <span
            className={cn(
              'inline-flex w-fit items-center gap-2 rounded-pill border px-3.5 py-1.5 text-[14px] font-bold',
              v.ouvert
                ? 'border-succes/60 bg-succes/20 text-blanc'
                : 'border-blanc/25 bg-blanc/10 text-blanc/85',
            )}
          >
            <span
              aria-hidden="true"
              className={cn('size-2 rounded-full', v.ouvert ? 'bg-succes' : 'bg-blanc/60')}
            />
            {v.ouvert ? 'Ouvert aux candidatures' : v.complet ? 'Complet' : 'Fermé'}
            {v.publie ? (
              <span className="font-semibold text-blanc/75">· publié {v.publie}</span>
            ) : null}
          </span>
          <h1 className="m-0 text-[clamp(32px,4.6vw,60px)] leading-[1.04] tracking-[-0.025em] text-blanc">
            {ligne1}
            <span className="accent-editorial mt-1 block text-[0.78em] leading-[1.1]">
              {ligne2}
            </span>
          </h1>
          {d.intro && d.lots.length ? (
            <p className="m-0 max-w-[56ch] text-[clamp(17px,1.6vw,19px)] leading-[1.55] text-blanc/85 max-md:hidden">
              {d.intro}
            </p>
          ) : null}
          <div className="grid gap-2.5 max-md:hidden">
            <p className="m-0 text-[13px] font-bold tracking-[0.08em] text-blanc/70 uppercase">
              Métiers recherchés
            </p>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {[v.metier, ...v.metiersSecondaires].map((m) => (
                <li
                  key={m}
                  className="rounded-pill border border-blanc/20 bg-blanc/10 px-3.5 py-1.5 text-[15px] font-semibold"
                >
                  {m}
                </li>
              ))}
            </ul>
          </div>
          <dl className="m-0 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {infos.map(({ icone: Icone, libelle, valeur }) => (
              <div
                key={libelle}
                className="grid content-start gap-2 rounded-[16px] border border-blanc/15 bg-blanc/[0.07] p-3.5 backdrop-blur-sm"
              >
                <dt className="flex items-center gap-2 text-[13px] font-semibold text-blanc/70">
                  <Icone size={18} weight="bold" aria-hidden="true" className="text-blanc/70" />
                  {libelle}
                </dt>
                <dd className="m-0 text-[16px] leading-[21px] font-bold text-blanc">{valeur}</dd>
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
