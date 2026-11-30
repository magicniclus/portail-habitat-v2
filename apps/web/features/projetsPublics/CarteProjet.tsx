import type { VuePubliqueProjet } from '@ph/core/projets';
import { Badge, cn } from '@ph/ui';
import { CalendarBlankIcon, MapPinIcon, RulerIcon, WalletIcon } from '@phosphor-icons/react/ssr';
import type { Route } from 'next';
import Link from 'next/link';
import { FinDans } from './CompteRebours';

/**
 * Carte d'un projet à chiffrer (D95) : numéro, type de travaux, secteur, budget, délai ; jamais de
 * donnée du client. Clôturé : grisé, sans bouton (il reste affiché comme référence).
 */
export function CarteProjet({ p, titreNiveau = 3 }: { p: VuePubliqueProjet; titreNiveau?: 2 | 3 }) {
  const Titre = titreNiveau === 2 ? 'h2' : 'h3';
  const info = (Icone: typeof MapPinIcon, texte: string) => (
    <li className="flex items-center gap-1.5">
      <Icone size={18} weight="bold" aria-hidden="true" className="flex-none text-accent-700" />
      {texte}
    </li>
  );
  return (
    <article
      aria-label={`Projet n°${p.numero}`}
      className={cn(
        'relative grid content-start gap-3 rounded-[16px] border bg-blanc p-[clamp(16px,2vw,22px)] shadow-sm transition-shadow',
        p.ouvert ? 'border-trait hover:shadow-md' : 'border-trait opacity-75',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] font-bold tracking-wide text-neutre-700 uppercase">
          Projet n°{p.numero}
        </span>
        <Badge tone={p.ouvert ? 'succes' : 'neutre'}>{p.ouvert ? 'Ouvert' : 'Clôturé'}</Badge>
      </div>
      <div className="grid gap-1">
        <span className="text-sm font-semibold text-accent-700">{p.metier}</span>
        <Titre className="m-0 text-[19px] leading-[1.25]">
          {p.ouvert ? (
            <Link
              href={p.lien as Route}
              className="text-texte no-underline after:absolute after:inset-0 after:content-[''] hover:underline"
            >
              {p.titre}
            </Link>
          ) : (
            p.titre
          )}
        </Titre>
      </div>
      <ul className="m-0 grid list-none gap-1.5 p-0 text-[15px] text-neutre-800 sm:grid-cols-2">
        {info(MapPinIcon, p.lieu)}
        {info(WalletIcon, p.budget)}
        {info(CalendarBlankIcon, p.delai)}
        {p.surface ? info(RulerIcon, p.surface) : null}
      </ul>
      <p className="m-0 flex flex-wrap items-center justify-between gap-2 border-t border-trait pt-3 text-sm">
        {p.ouvert && p.fin ? (
          <FinDans fin={p.fin} className="font-semibold text-danger" />
        ) : (
          <span className="text-neutre-700">
            {p.ouvert ? 'Ouvert aux devis' : 'Projet attribué'}
          </span>
        )}
        {p.ouvert ? (
          <span aria-hidden="true" className="font-bold text-accent-700">
            Soumettre mon devis →
          </span>
        ) : null}
      </p>
    </article>
  );
}
