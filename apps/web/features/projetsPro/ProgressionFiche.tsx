import { POINTS_FICHE_PROJETS } from '@ph/core/projets';
import { ArrowRightIcon, CheckCircleIcon, CircleIcon } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { routes } from '@/lib/routes';

/**
 * Progression de la fiche (Projets à chiffrer) : une barre et ce qu'il reste à faire, présentés
 * comme un levier (une fiche complète est regardée en premier par l'équipe). Rien si elle est complète.
 */
export function ProgressionFiche({ conseils }: { conseils: { cle: string; libelle: string }[] }) {
  if (!conseils.length) return null;
  const faits = POINTS_FICHE_PROJETS - conseils.length;
  const pourcent = Math.round((faits / POINTS_FICHE_PROJETS) * 100);
  return (
    <section className="grid gap-4 rounded-[18px] border border-trait bg-blanc p-5 shadow-sm md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
      <div className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="m-0 text-[18px]">
            Votre fiche est complète à <span className="text-accent-700">{pourcent} %</span>
          </h2>
          <span className="text-[14px] text-neutre-700">
            {faits}/{POINTS_FICHE_PROJETS} étapes
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={pourcent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Complétude de la fiche"
          className="h-2.5 overflow-hidden rounded-pill bg-neutre-100"
        >
          <div className="h-full rounded-pill bg-accent" style={{ width: `${pourcent}%` }} />
        </div>
        <p className="m-0 text-[15px] text-neutre-800">
          Notre équipe regarde votre fiche en premier avant de présenter votre devis au client. Plus
          elle est complète, plus vous avez de chances d’être retenu.
        </p>
        <ul className="m-0 grid list-none gap-1.5 p-0 sm:grid-cols-2">
          {conseils.map((c) => (
            <li key={c.cle} className="flex items-start gap-2 text-[14.5px]">
              <CircleIcon
                size={18}
                aria-hidden="true"
                className="mt-px flex-none text-neutre-500"
              />
              {c.libelle}
            </li>
          ))}
          {faits ? (
            <li className="flex items-start gap-2 text-[14.5px] text-neutre-700">
              <CheckCircleIcon
                size={18}
                weight="fill"
                aria-hidden="true"
                className="mt-px flex-none text-succes"
              />
              {faits} étape{faits > 1 ? 's' : ''} déjà faite{faits > 1 ? 's' : ''}
            </li>
          ) : null}
        </ul>
      </div>
      <Link
        href={routes.proFiche}
        className="inline-flex min-h-11 w-fit items-center gap-2 rounded-control bg-accent-action px-4 font-semibold text-blanc no-underline hover:bg-accent-700"
      >
        Compléter ma fiche
        <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
      </Link>
    </section>
  );
}
