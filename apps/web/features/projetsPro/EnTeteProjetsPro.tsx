import { cn } from '@ph/ui';
import {
  ArrowDownIcon,
  ArrowRightIcon,
  CheckIcon,
  HandshakeIcon,
  TrendUpIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react/ssr';
import type { Route } from 'next';
import Link from 'next/link';
import { routes } from '@/lib/routes';

/** Quadrillage de plan sur fond nuit, comme les pages projets publiques. */
const FOND = {
  backgroundImage: [
    'radial-gradient(50% 90% at 100% 0%, color-mix(in srgb, var(--accent) 30%, transparent), transparent 70%)',
    'linear-gradient(color-mix(in srgb, var(--color-blanc) 6%, transparent) 1px, transparent 1px)',
    'linear-gradient(90deg, color-mix(in srgb, var(--color-blanc) 6%, transparent) 1px, transparent 1px)',
  ].join(', '),
  backgroundSize: 'auto, 28px 28px, 28px 28px',
};

const GARANTIES = [
  'Gratuit pour répondre',
  'Votre devis présenté au client',
  '5 % seulement s’il signe',
];
const bouton =
  'inline-flex min-h-11 items-center gap-2 rounded-control px-4 font-semibold no-underline';

/**
 * En-tête de « Projets à chiffrer » (espace pro) : le nombre de projets ouverts dans son secteur et
 * l'accès direct, puis deux portes d'entrée : les chantiers à places limitées (appels d'offres,
 * 3 artisans au plus) et « Confier un projet ».
 */
export function EnTeteProjetsPro({ secteur, autres }: { secteur: number; autres: number }) {
  const n = secteur || autres;
  return (
    <div className="grid gap-4">
      <section
        className="grid gap-4 overflow-hidden rounded-[22px] bg-nuit p-[clamp(18px,3vw,32px)] text-blanc shadow-lg"
        style={FOND}
      >
        <div className="grid gap-2">
          <h1 className="m-0 text-[clamp(26px,3vw,36px)] leading-[1.1] text-blanc">
            Projets à chiffrer
          </h1>
          <p className="m-0 text-[clamp(17px,1.8vw,21px)] font-semibold text-blanc">
            {n ? (
              <>
                <span className="text-accent-300">
                  {n} projet{n > 1 ? 's' : ''} ouvert{n > 1 ? 's' : ''}
                </span>{' '}
                {secteur ? 'dans votre secteur' : 'en France'} attendent votre devis.
              </>
            ) : (
              'Aucun projet ouvert pour l’instant : vous serez prévenu dès le prochain.'
            )}
          </p>
        </div>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {GARANTIES.map((g) => (
            <li
              key={g}
              className="flex items-center gap-1.5 rounded-pill border border-blanc/20 bg-blanc/10 px-3 py-1.5 text-[14px] font-semibold"
            >
              <CheckIcon size={14} weight="bold" aria-hidden="true" className="text-accent-300" />
              {g}
            </li>
          ))}
        </ul>
        {n ? (
          <a
            href={secteur ? '#secteur' : '#ailleurs'}
            className={cn(bouton, 'w-fit bg-accent-action text-blanc hover:bg-accent-700')}
          >
            {secteur ? 'Voir les projets de mon secteur' : 'Voir les projets'}
            <ArrowDownIcon size={16} weight="bold" aria-hidden="true" />
          </a>
        ) : null}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="relative grid content-start gap-3 overflow-hidden rounded-[18px] border border-accent-300 bg-blanc p-5 shadow-sm">
          <span className="absolute top-4 right-4 rounded-pill bg-accent px-2.5 py-1 text-[12px] font-bold text-blanc">
            3 places
          </span>
          <span className="flex size-11 items-center justify-center rounded-[12px] bg-accent-100 text-accent-700">
            <UsersThreeIcon size={24} weight="bold" aria-hidden="true" />
          </span>
          <h2 className="m-0 pr-20 text-[19px] leading-[1.25]">Chantiers à places limitées</h2>
          <p className="m-0 text-[15px] leading-[23px] text-neutre-800">
            Des particuliers de votre secteur cherchent un artisan maintenant. Trois artisans au
            plus par chantier : les premiers à se positionner obtiennent le contact.
          </p>
          <p className="m-0 flex items-center gap-2 rounded-[12px] bg-succes-fond px-3 py-2 text-[14.5px] font-semibold text-texte">
            <TrendUpIcon
              size={18}
              weight="bold"
              aria-hidden="true"
              className="flex-none text-succes"
            />
            Moins de concurrence, plus de chances de signer : face à 2 autres artisans seulement.
          </p>
          <Link
            href={routes.proAppelsOffres}
            className={cn(bouton, 'w-fit bg-accent-action text-blanc hover:bg-accent-700')}
          >
            Découvrir les chantiers
            <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
          </Link>
        </section>
        <section className="grid content-start gap-3 rounded-[18px] border border-trait bg-blanc p-5 shadow-sm">
          <span className="flex size-11 items-center justify-center rounded-[12px] bg-accent-100 text-accent-700">
            <HandshakeIcon size={24} weight="bold" aria-hidden="true" />
          </span>
          <h2 className="m-0 text-[19px] leading-[1.25]">
            Un client vous demande des travaux hors de votre métier ?
          </h2>
          <p className="m-0 text-[15px] leading-[23px] text-neutre-800">
            Confiez-nous le projet : nous vous proposons des partenaires, vous choisissez. Gratuit
            pour vous, et votre client reste satisfait.
          </p>
          <span className="flex flex-wrap gap-2">
            <Link
              href={`${routes.proProjets}/confier` as Route}
              className={cn(bouton, 'bg-nuit text-blanc hover:opacity-90')}
            >
              Confier un projet
            </Link>
            <Link
              href={`${routes.proProjets}/confies` as Route}
              className={cn(bouton, 'border border-neutre-400 text-texte hover:bg-neutre-100')}
            >
              Mes projets confiés
            </Link>
          </span>
        </section>
      </div>
    </div>
  );
}
