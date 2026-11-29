'use client';

import { Button } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { daterProjetsAdmin, publierProjetsAdmin } from './actions';

export interface LigneBrouillon {
  id: string;
  numero: number;
  titre: string;
  lieu: string;
  /** Date de publication choisie, lisible (« 29/11/2026 »), ou `null`. */
  date: string | null;
  lien: string;
  courant: boolean;
}

/** Brouillons : sélection, date de publication pour tous d'un coup, publication groupée. */
export function SelectionBrouillons({
  lignes,
  aujourdhui,
}: {
  lignes: LigneBrouillon[];
  aujourdhui: string;
}) {
  const [choisis, setChoisis] = useState<Set<string>>(() => new Set(lignes.map((l) => l.id)));
  const [date, setDate] = useState(aujourdhui);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const projetIds = lignes.filter((l) => choisis.has(l.id)).map((l) => l.id);
  const basculer = (id: string) =>
    setChoisis((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const lancer = async (quoi: 'dater' | 'publier') => {
    if (
      quoi === 'publier' &&
      !confirm(
        `Publier ${projetIds.length} projet(s) ? Les artisans du métier et du secteur seront prévenus par email.`,
      )
    )
      return;
    setEnvoi(true);
    const r =
      quoi === 'dater'
        ? await daterProjetsAdmin({ projetIds, date })
        : await publierProjetsAdmin({ projetIds });
    setEnvoi(false);
    setMessage(
      r.ok
        ? {
            ok: true,
            texte:
              quoi === 'dater'
                ? `Date appliquée à ${r.data} projet(s).`
                : `${r.data} projet(s) publié(s).`,
          }
        : { ok: false, texte: r.message },
    );
  };

  if (!lignes.length) return <p className="text-sm text-neutre-700">Aucun brouillon.</p>;
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 rounded-[12px] border border-trait bg-neutre-100 p-3">
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            className="size-5 accent-accent-action"
            checked={projetIds.length === lignes.length}
            onChange={(e) => setChoisis(new Set(e.target.checked ? lignes.map((l) => l.id) : []))}
          />
          {projetIds.length} sélectionné{projetIds.length > 1 ? 's' : ''} sur {lignes.length}
        </label>
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-sm font-semibold">
            Date de publication
            <input
              type="date"
              value={date}
              max={aujourdhui}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-11 rounded-control border border-neutre-400 bg-blanc px-3 text-base"
            />
          </label>
          <Button
            variant="secondaire"
            disabled={envoi || !projetIds.length}
            onClick={() => void lancer('dater')}
          >
            Appliquer la date
          </Button>
          <Button disabled={envoi || !projetIds.length} onClick={() => void lancer('publier')}>
            Publier la sélection
          </Button>
        </div>
        {message ? (
          <p
            role={message.ok ? 'status' : 'alert'}
            className={`m-0 text-sm ${message.ok ? 'text-succes' : 'text-danger'}`}
          >
            {message.texte}
          </p>
        ) : null}
      </div>
      <ul aria-label="Projets" className="m-0 grid list-none gap-2 p-0">
        {lignes.map((x) => (
          <li key={x.id} className="flex items-stretch gap-2">
            <input
              type="checkbox"
              aria-label={`Sélectionner le projet n°${x.numero}`}
              className="size-5 flex-none self-center accent-accent-action"
              checked={choisis.has(x.id)}
              onChange={() => basculer(x.id)}
            />
            <Link
              href={x.lien as Route}
              aria-current={x.courant ? 'true' : undefined}
              className="grid flex-1 gap-1 rounded-[12px] border border-trait bg-blanc p-3 text-texte no-underline aria-[current=true]:border-accent-500 aria-[current=true]:bg-accent-100"
            >
              <strong>
                n°{x.numero} · {x.titre}
              </strong>
              <span className="text-[13px] text-neutre-700">
                {x.lieu} · {x.date ? `publication le ${x.date}` : 'publication le jour même'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
