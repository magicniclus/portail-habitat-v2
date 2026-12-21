import type { VuePubliqueProjet } from '@ph/core/projets';
import { bouton } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { routes } from '@/lib/routes';

/**
 * Ma fiche ouverte depuis un projet (« Modifier ma fiche d'abord », D105) : le projet reste en vue,
 * en haut de l'écran, avec le bouton qui revient présenter la fiche modifiée.
 */
export function BandeauProjetFiche({ projet }: { projet: VuePubliqueProjet }) {
  return (
    <div
      data-bandeau-projet
      className="sticky top-0 z-10 flex flex-wrap items-center gap-3 rounded-[14px] border border-trait bg-nuit p-3 text-blanc shadow-md sm:p-4"
    >
      <p className="m-0 min-w-0 flex-1 text-[15px]">
        <span className="block text-[13px] opacity-80">Projet n°{projet.numero} · Gratuit</span>
        <strong>{projet.titre}</strong>, {projet.lieu.replace(/\s*\(.*\)$/, '')}
      </p>
      <Link
        href={`${routes.proProjets}/${projet.numero}?bienvenue=1` as Route}
        className={bouton({ taille: 'md' })}
      >
        Me proposer avec cette fiche
      </Link>
    </div>
  );
}
