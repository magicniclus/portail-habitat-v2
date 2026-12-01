import type { VuePubliqueProjet } from '@ph/core/projets';
import { cn } from '@ph/ui';
import {
  ArrowRightIcon,
  CalendarBlankIcon,
  MapPinIcon,
  RulerIcon,
} from '@phosphor-icons/react/ssr';
import type { Route } from 'next';
import Link from 'next/link';

/** Publié depuis moins de 48 h : badge « Nouveau ». */
const NOUVEAU_MS = 48 * 3600 * 1000;

/**
 * Carte d'un projet à chiffrer (D95), pensée pour choisir vite : lieu et numéro, titre, budget en
 * avant, métiers concernés, bouton « Soumettre mon devis ». Toute la carte mène au projet. Jamais de
 * donnée du client ; clôturé : grisé, sans bouton.
 */
export function CarteProjet({
  p,
  titreNiveau = 3,
  maintenant,
}: {
  p: VuePubliqueProjet;
  titreNiveau?: 2 | 3;
  /** Pour le badge « Nouveau » (absent : pas de badge). */
  maintenant?: number;
}) {
  const Titre = titreNiveau === 2 ? 'h2' : 'h3';
  const nouveau =
    p.ouvert &&
    maintenant !== undefined &&
    p.publieMs !== null &&
    maintenant - p.publieMs < NOUVEAU_MS;
  const metiers = [p.metier, ...p.metiersSecondaires];
  return (
    <article
      aria-label={`Projet n°${p.numero}`}
      className={cn(
        'group relative grid h-full content-start gap-3.5 rounded-[18px] border bg-blanc p-[clamp(16px,2vw,20px)] shadow-sm transition-[border-color,box-shadow,transform]',
        p.ouvert
          ? 'border-trait hover:-translate-y-0.5 hover:border-accent-300 hover:shadow-lg'
          : 'border-trait opacity-70',
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-neutre-700">
        <span className="inline-flex items-center gap-1">
          <MapPinIcon size={15} weight="bold" aria-hidden="true" className="text-accent-700" />
          {p.lieu}
        </span>
        <span aria-hidden="true">·</span>
        <span>n°{p.numero}</span>
        {nouveau ? (
          <span className="ml-auto rounded-pill bg-accent px-2.5 py-0.5 text-[12px] font-bold text-blanc">
            Nouveau
          </span>
        ) : !p.ouvert ? (
          <span className="ml-auto rounded-pill bg-neutre-100 px-2.5 py-0.5 text-[12px] font-bold">
            Clôturé
          </span>
        ) : null}
      </div>
      <Titre className="m-0 text-[18px] leading-[1.3]">
        {p.ouvert ? (
          <Link
            href={p.lien as Route}
            className="text-texte no-underline after:absolute after:inset-0 after:rounded-[18px] after:content-['']"
          >
            {p.titre}
          </Link>
        ) : (
          p.titre
        )}
      </Titre>
      <p className="m-0 grid gap-0.5 rounded-[12px] bg-neutre-50 px-3 py-2.5">
        <span className="text-[12px] font-semibold tracking-wide text-neutre-700 uppercase">
          Budget du client
        </span>
        <span className="text-[19px] leading-[1.2] font-bold">{p.budget}</span>
      </p>
      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label="Métiers concernés">
        {metiers.slice(0, 3).map((m) => (
          <li
            key={m}
            className="rounded-pill border border-trait px-2.5 py-1 text-[13px] font-semibold"
          >
            {m}
          </li>
        ))}
        {metiers.length > 3 ? (
          <li className="rounded-pill bg-neutre-100 px-2.5 py-1 text-[13px] font-semibold">
            +{metiers.length - 3}
          </li>
        ) : null}
      </ul>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-trait pt-3 text-[13.5px] text-neutre-700">
        <span className="flex flex-wrap gap-x-3 gap-y-1">
          {p.surface ? (
            <span className="inline-flex items-center gap-1">
              <RulerIcon size={15} weight="bold" aria-hidden="true" />
              {p.surface}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1">
            <CalendarBlankIcon size={15} weight="bold" aria-hidden="true" />
            {p.delai}
          </span>
        </span>
        {p.ouvert ? (
          <span
            aria-hidden="true"
            className="inline-flex items-center gap-1.5 rounded-control bg-accent-action px-3.5 py-2 text-[14px] font-bold text-blanc transition-colors group-hover:bg-accent-700"
          >
            Soumettre mon devis
            <ArrowRightIcon size={14} weight="bold" />
          </span>
        ) : (
          <span>Projet attribué</span>
        )}
      </div>
    </article>
  );
}
