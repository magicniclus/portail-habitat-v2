'use client';

import { Badge, Button } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { daterProjetsAdmin, publierProjetsAdmin, supprimerProjetsAdmin } from './actions';

export interface LigneBrouillon {
  id: string;
  numero: number;
  titre: string;
  lieu: string;
  statut: 'brouillon' | 'ouvert' | 'cloture';
  /** Sous le titre : date de publication prévue (brouillon) ou nombre de propositions. */
  detail: string;
  lien: string;
  courant: boolean;
}

const LIBELLES = { brouillon: 'Brouillon', ouvert: 'Ouvert', cloture: 'Clôturé' } as const;

/**
 * Liste des projets avec sélection (un, plusieurs ou tous) : date de publication et publication
 * des brouillons, suppression des brouillons. Rien n'est coché au départ.
 */
export function SelectionBrouillons({
  lignes,
  aujourdhui,
}: {
  lignes: LigneBrouillon[];
  aujourdhui: string;
}) {
  const [choisis, setChoisis] = useState<Set<string>>(() => new Set());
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

  const CONFIRMATIONS = {
    dater: null,
    publier: `Publier ${projetIds.length} projet(s) ? Les artisans du métier et du secteur seront prévenus par email.`,
    supprimer: `Supprimer définitivement ${projetIds.length} projet(s), les coordonnées de leurs clients et les devis reçus ? Les projets ouverts disparaissent du site.`,
  };
  const lancer = async (quoi: keyof typeof CONFIRMATIONS) => {
    const question = CONFIRMATIONS[quoi];
    if (question && !confirm(question)) return;
    setEnvoi(true);
    const r =
      quoi === 'dater'
        ? await daterProjetsAdmin({ projetIds, date })
        : quoi === 'publier'
          ? await publierProjetsAdmin({ projetIds })
          : await supprimerProjetsAdmin({ projetIds });
    setEnvoi(false);
    if (r.ok && quoi === 'supprimer') setChoisis(new Set());
    const fait = { dater: `Date appliquée à`, publier: 'Publiés :', supprimer: 'Supprimés :' }[
      quoi
    ];
    setMessage(
      r.ok ? { ok: true, texte: `${fait} ${r.data} projet(s).` } : { ok: false, texte: r.message },
    );
  };

  const retour = message ? (
    <p
      role={message.ok ? 'status' : 'alert'}
      className={`m-0 text-sm ${message.ok ? 'text-succes' : 'text-danger'}`}
    >
      {message.texte}
    </p>
  ) : null;
  // Liste vidée (tout supprimé ou publié) : le message du dernier geste reste affiché.
  if (!lignes.length)
    return (
      <div className="grid gap-2">
        {retour}
        <p className="m-0 text-sm text-neutre-700">Aucun projet.</p>
      </div>
    );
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
          Tout sélectionner · {projetIds.length} sélectionné{projetIds.length > 1 ? 's' : ''} sur{' '}
          {lignes.length}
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
          <Button
            variant="danger"
            disabled={envoi || !projetIds.length}
            onClick={() => void lancer('supprimer')}
          >
            Supprimer la sélection
          </Button>
        </div>
        {retour}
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
              <span className="flex flex-wrap items-start justify-between gap-2">
                <strong>
                  n°{x.numero} · {x.titre}
                </strong>
                <Badge tone={x.statut === 'ouvert' ? 'succes' : 'neutre'}>
                  {LIBELLES[x.statut]}
                </Badge>
              </span>
              <span className="text-[13px] text-neutre-700">
                {x.lieu} · {x.detail}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
