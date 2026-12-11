'use client';

import { Badge, cn } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { BarreSelection, type Retour } from './BarreSelection';

export interface LigneProjetAdmin {
  id: string;
  numero: number;
  titre: string;
  lieu: string;
  statut: 'brouillon' | 'ouvert' | 'cloture';
  /** Fiches par lot : « Plomberie 3/5 · Électricité 0/5 ». */
  fiches: string;
  /** Tous les lots sont complets. */
  complet: boolean;
  /** Envoi des fiches au client : pas encore, envoyées ou client relancé. */
  envoi: string;
  /** « 29/11/2026 » : publication (prévue pour un brouillon). */
  date: string;
  /** Clôture automatique d'un projet ouvert (« 07/12/2026 »), ou `null`. */
  fin: string | null;
  lien: string;
  courant: boolean;
}

const STATUTS = {
  brouillon: ['Brouillon', 'attention'],
  ouvert: ['Ouvert', 'succes'],
  cloture: ['Fermé', 'neutre'],
} as const;

/**
 * Liste des projets (back-office) : un projet par ligne, cases à cocher, et la barre d'actions
 * groupées qui n'apparaît qu'avec une sélection. `compacte` quand une fiche est ouverte à côté.
 */
export function ListeProjetsAdmin({
  lignes,
  aujourdhui,
  peutGerer,
  compacte,
}: {
  lignes: LigneProjetAdmin[];
  aujourdhui: string;
  peutGerer: boolean;
  compacte: boolean;
}) {
  const [choisis, setChoisis] = useState<Set<string>>(() => new Set());
  const [retour, setRetour] = useState<Retour | null>(null);
  const projetIds = lignes.filter((l) => choisis.has(l.id)).map((l) => l.id);
  const tous = lignes.length > 0 && projetIds.length === lignes.length;
  const basculer = (id: string) =>
    setChoisis((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="grid gap-2">
      {retour ? (
        <p
          role={retour.ok ? 'status' : 'alert'}
          className={cn(
            'm-0 rounded-[12px] border p-3 text-sm font-semibold',
            retour.ok ? 'border-succes bg-succes-fond' : 'border-danger bg-danger-fond',
          )}
        >
          {retour.texte}
        </p>
      ) : null}
      <div className="overflow-hidden rounded-[16px] border border-trait bg-blanc">
        <div className="flex min-h-12 items-center gap-3 border-b border-trait bg-neutre-50 px-3 text-[13px] font-bold tracking-wide text-neutre-700 uppercase">
          {peutGerer ? (
            <label className="flex min-h-11 items-center gap-3 normal-case tracking-normal">
              <input
                type="checkbox"
                className="size-5 accent-accent-action"
                checked={tous}
                disabled={!lignes.length}
                onChange={(e) =>
                  setChoisis(new Set(e.target.checked ? lignes.map((l) => l.id) : []))
                }
              />
              <span className="text-sm font-semibold text-texte">Tout sélectionner</span>
            </label>
          ) : null}
          <span className="ml-auto">
            {lignes.length} projet{lignes.length > 1 ? 's' : ''}
          </span>
        </div>
        {lignes.length ? null : (
          <p className="m-0 p-6 text-center text-sm text-neutre-700">Aucun projet ici.</p>
        )}
        <ul aria-label="Projets" className="m-0 list-none divide-y divide-trait p-0">
          {lignes.map((x) => (
            <li
              key={x.id}
              className={cn(
                'flex items-center gap-3 px-3 py-2 transition-colors hover:bg-neutre-50',
                x.courant && 'bg-accent-100 hover:bg-accent-100',
              )}
            >
              {peutGerer ? (
                <input
                  type="checkbox"
                  aria-label={`Sélectionner le projet n°${x.numero}`}
                  className="size-5 flex-none accent-accent-action"
                  checked={choisis.has(x.id)}
                  onChange={() => basculer(x.id)}
                />
              ) : null}
              <Link
                href={x.lien as Route}
                aria-current={x.courant ? 'true' : undefined}
                className="grid min-h-11 min-w-0 flex-1 gap-0.5 py-1 text-texte no-underline"
              >
                <span className="truncate font-semibold">
                  <span className="text-neutre-700">n°{x.numero}</span> · {x.titre}
                </span>
                <span className="truncate text-[13px] text-neutre-700">
                  {x.lieu}
                  {compacte
                    ? ''
                    : ` · ${x.statut === 'brouillon' ? 'publication prévue le' : 'publié le'} ${x.date}${x.fin ? ` · fin le ${x.fin}` : ''}`}
                </span>
              </Link>
              {compacte ? null : (
                <span className="grid w-56 flex-none gap-0.5 text-right text-[13px] text-neutre-800 max-md:hidden">
                  <span data-fiches>{x.fiches}</span>
                  <span>Client : {x.envoi}</span>
                </span>
              )}
              {x.statut === 'ouvert' && x.complet ? (
                <Badge tone="attention">Complet</Badge>
              ) : (
                <Badge tone={STATUTS[x.statut][1]}>{STATUTS[x.statut][0]}</Badge>
              )}
            </li>
          ))}
        </ul>
      </div>
      {peutGerer ? (
        <BarreSelection
          projetIds={projetIds}
          aujourdhui={aujourdhui}
          onVider={() => setChoisis(new Set())}
          onFait={(r, vider) => {
            setRetour(r);
            if (vider) setChoisis(new Set());
          }}
        />
      ) : null}
    </div>
  );
}
