'use client';

import type { VuePubliqueProjet } from '@ph/core/projets';
import { Badge, cn } from '@ph/ui';
import { ArrowRightIcon } from '@phosphor-icons/react';
import type { Route } from 'next';
import Link from 'next/link';
import { mesurerProjets } from './mesure';

/** Publié depuis moins de 24 h : badge « Nouveau ». */
const NOUVEAU_MS = 24 * 3600 * 1000;
const JOUR_MS = 86_400_000;
/** Étiquettes de métiers affichées sur la carte ; les suivantes deviennent « +N ». */
const ETIQUETTES_MAX = 2;

/** Lot affiché : celui du métier filtré s'il y en a un, sinon le lot principal. */
function lotAffiche(p: VuePubliqueProjet, metier?: string) {
  return p.lots.find((l) => l.id === metier) ?? p.lots[0];
}

/**
 * Carte compacte d'un projet (10/12/2026) : 2 à 3 par écran de téléphone. Ville et badge, titre,
 * budget estimé et tous les métiers demandés, places et échéance, bouton « Me proposer ». Toute la carte mène
 * au projet. Jamais de donnée du client.
 */
export function CarteProjet({
  p,
  maintenant,
  metier,
  titreNiveau = 3,
}: {
  p: VuePubliqueProjet;
  maintenant: number;
  /** Métier filtré : son lot passe en premier et donne l'état « Complet ». */
  metier?: string;
  titreNiveau?: 2 | 3;
}) {
  const Titre = titreNiveau === 2 ? 'h2' : 'h3';
  const lot = lotAffiche(p, metier);
  const complet = p.complet || Boolean(lot?.complet);
  const ouvert = p.ouvert && !complet;
  const nouveau = ouvert && p.publieMs !== null && maintenant - p.publieMs < NOUVEAU_MS;
  const jours = p.fin !== null ? Math.max(1, Math.ceil((p.fin - maintenant) / JOUR_MS)) : null;
  // Tous les métiers demandés, le métier filtré d'abord.
  const metiers = p.lots.length
    ? [...p.lots]
        .sort((x, y) => Number(y.id === lot?.id) - Number(x.id === lot?.id))
        .map((l) => l.nom)
    : [p.metier];
  return (
    <article
      aria-label={`Projet n°${p.numero}`}
      className={cn(
        // Même hauteur pour toutes les cartes (lignes égales de la liste) : le bas reste aligné.
        'relative grid h-full grid-rows-[auto_auto_auto_auto_1fr] gap-1 rounded-[14px] border border-trait bg-blanc px-3.5 py-2.5 shadow-sm',
        ouvert ? 'transition-shadow hover:shadow-md' : 'opacity-75',
      )}
    >
      <p className="m-0 flex items-center justify-between gap-2 text-[13px] font-semibold text-neutre-700">
        <span>{p.lieu}</span>
        {nouveau ? (
          <span className="rounded-pill bg-succes px-2.5 py-0.5 text-[12px] font-bold text-blanc">
            Nouveau
          </span>
        ) : !p.ouvert && !p.complet ? (
          <span className="rounded-pill border border-trait px-2.5 py-0.5 text-[12px] font-bold">
            Fermé
          </span>
        ) : null}
      </p>
      <Titre className="m-0 line-clamp-2 text-[16px] leading-[1.25] font-bold" title={p.titre}>
        <Link
          href={p.lien as Route}
          onClick={() => mesurerProjets('projets_carte_clic', { projet: p.numero })}
          className="text-texte no-underline after:absolute after:inset-0 after:rounded-[14px] after:content-['']"
        >
          {p.titre}
        </Link>
      </Titre>
      <p className="m-0 truncate text-[14px]">
        Budget estimé <strong className="whitespace-nowrap">{p.budget}</strong>
      </p>
      {/* Tous les métiers demandés, sur une ligne : au-delà de 2, « +N » (liste complète au survol
          et sur la page du projet) pour que toutes les cartes gardent la même hauteur. */}
      <p
        className="m-0 flex flex-nowrap items-center gap-1.5 overflow-hidden"
        title={metiers.join(', ')}
      >
        {metiers.slice(0, ETIQUETTES_MAX).map((m) => (
          <span
            key={m}
            data-metier
            className="truncate rounded-pill border border-trait px-2 py-0.5 text-[12px] font-semibold text-neutre-800"
          >
            {m}
          </span>
        ))}
        {metiers.length > ETIQUETTES_MAX ? (
          <span className="flex-none rounded-pill bg-neutre-100 px-2 py-0.5 text-[12px] font-bold text-neutre-800">
            +{metiers.length - ETIQUETTES_MAX}
            <span className="sr-only">
              {' '}
              autres métiers : {metiers.slice(ETIQUETTES_MAX).join(', ')}
            </span>
          </span>
        ) : null}
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 self-end">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-[18px] text-neutre-700">
          {ouvert ? <Badge tone="succes">Gratuit</Badge> : null}
          {ouvert && jours !== null ? `Fin dans ${jours} j` : null}
        </span>
        {ouvert ? (
          <span
            aria-hidden="true"
            className="pointer-events-none relative inline-flex min-h-11 items-center gap-1 rounded-control bg-accent-action px-3 text-[14px] font-bold whitespace-nowrap text-blanc"
          >
            Me proposer
            <ArrowRightIcon size={14} weight="bold" />
          </span>
        ) : complet ? (
          <span className="inline-flex min-h-11 items-center text-[14px] font-bold text-neutre-800">
            Complet
          </span>
        ) : null}
      </div>
    </article>
  );
}
