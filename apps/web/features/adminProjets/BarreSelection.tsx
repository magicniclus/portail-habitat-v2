'use client';

import { Button } from '@ph/ui';
import { XIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import {
  daterProjetsAdmin,
  prolongerProjetsAdmin,
  publierProjetsAdmin,
  recalculerProjetsAdmin,
  supprimerProjetsAdmin,
} from './actions';

export type Retour = { ok: boolean; texte: string };

/**
 * Barre d'actions groupées, en bas de l'écran, visible seulement quand des projets sont cochés :
 * date de publication (brouillons), publication, suppression.
 */
export function BarreSelection({
  projetIds,
  aujourdhui,
  onFait,
  onVider,
}: {
  projetIds: string[];
  aujourdhui: string;
  onFait: (r: Retour, vider: boolean) => void;
  onVider: () => void;
}) {
  const [date, setDate] = useState(aujourdhui);
  const [envoi, setEnvoi] = useState(false);
  const n = projetIds.length;
  if (!n) return null;

  const QUESTIONS = {
    dater: null,
    prolonger: null,
    publier: `Publier ${n} projet(s) ? Les artisans du métier et du secteur seront prévenus par email.`,
    supprimer: `Supprimer définitivement ${n} projet(s), les coordonnées de leurs clients et les devis reçus ? Les projets ouverts disparaissent du site.`,
  };
  const lancer = async (quoi: keyof typeof QUESTIONS) => {
    const q = QUESTIONS[quoi];
    if (q && !confirm(q)) return;
    setEnvoi(true);
    const r =
      quoi === 'dater'
        ? await daterProjetsAdmin({ projetIds, date })
        : quoi === 'prolonger'
          ? await prolongerProjetsAdmin({ projetIds, jours: 7 })
          : quoi === 'publier'
            ? await publierProjetsAdmin({ projetIds })
            : await supprimerProjetsAdmin({ projetIds });
    setEnvoi(false);
    const fait = {
      dater: 'Date appliquée à',
      prolonger: 'Prolongés de 7 jours :',
      publier: 'Publiés :',
      supprimer: 'Supprimés :',
    }[quoi];
    onFait(
      r.ok ? { ok: true, texte: `${fait} ${r.data} projet(s).` } : { ok: false, texte: r.message },
      r.ok && (quoi === 'publier' || quoi === 'supprimer'),
    );
  };

  /** Textes et prix des projets importés plus tôt, avec la grille actuelle. */
  const recalculerPrix = async () => {
    setEnvoi(true);
    const r = await recalculerProjetsAdmin({ projetIds });
    setEnvoi(false);
    if (!r.ok) return onFait({ ok: false, texte: r.message }, false);
    const { maj, ignores } = r.data;
    onFait(
      {
        ok: true,
        texte: `Prix recalculés : ${maj} projet(s).${ignores.length ? ` Non importés, laissés tels quels : n°${ignores.join(', n°')}.` : ''}`,
      },
      false,
    );
  };

  return (
    <div
      role="region"
      aria-label="Actions sur la sélection"
      className="sticky bottom-4 z-30 flex w-full flex-wrap items-center gap-x-4 gap-y-3 rounded-[18px] bg-nuit px-4 py-3 text-blanc shadow-xl"
    >
      <span className="flex items-center gap-2 font-bold">
        <button
          type="button"
          onClick={onVider}
          aria-label="Tout désélectionner"
          className="flex size-11 items-center justify-center rounded-full text-blanc hover:bg-blanc/10"
        >
          <XIcon size={18} weight="bold" aria-hidden="true" />
        </button>
        {n} sélectionné{n > 1 ? 's' : ''}
      </span>
      <span className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm font-semibold">
          Date de publication
          <input
            type="date"
            value={date}
            max={aujourdhui}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-11 rounded-control border border-blanc/30 bg-blanc px-3 text-base text-texte"
          />
        </label>
        <Button variant="secondaire" disabled={envoi} onClick={() => void lancer('dater')}>
          Appliquer la date
        </Button>
      </span>
      <span className="ml-auto flex flex-wrap gap-2">
        <Button variant="secondaire" disabled={envoi} onClick={() => void lancer('prolonger')}>
          Prolonger de 7 jours
        </Button>
        <Button variant="secondaire" disabled={envoi} onClick={() => void recalculerPrix()}>
          Recalculer les prix
        </Button>
        <Button disabled={envoi} onClick={() => void lancer('publier')}>
          Publier la sélection
        </Button>
        <Button variant="danger" disabled={envoi} onClick={() => void lancer('supprimer')}>
          Supprimer la sélection
        </Button>
      </span>
    </div>
  );
}
