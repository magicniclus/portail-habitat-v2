'use client';

import { joursAvantEffacement, TAILLE_APERCU } from '@ph/core/dessin';
import { formatDate } from '@ph/core/format';
import { ArrowUUpLeftIcon, ClockCountdownIcon, TrashIcon } from '@phosphor-icons/react';
import { Button } from '@ph/ui';
import type { PlanListe } from './api';

/**
 * Corbeille de « Mes plans » (DES-02) : chaque plan supprimé avec son aperçu grisé, la date de mise
 * à la corbeille, les jours restants avant la suppression définitive et « Restaurer ».
 */
export function CorbeillePlans({
  plans,
  maintenant,
  restaurer,
}: {
  plans: PlanListe[];
  /** Heure du chargement de la liste (lue côté navigateur, jamais au rendu). */
  maintenant: number;
  restaurer: (planId: string) => void;
}) {
  if (!plans.length)
    return (
      <div className="grid justify-items-center gap-2 rounded-[18px] border border-dashed border-neutre-400 px-5 py-10 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-neutre-100 text-neutre-700">
          <TrashIcon size={24} aria-hidden="true" />
        </span>
        <p className="m-0 font-semibold">La corbeille est vide</p>
        <p className="m-0 text-sm text-neutre-700">Les plans supprimés restent ici 30 jours.</p>
      </div>
    );
  return (
    <div className="grid gap-3">
      <p className="m-0 flex items-center gap-2 rounded-[12px] bg-neutre-100 px-3.5 py-2.5 text-[14.5px] text-neutre-800">
        <ClockCountdownIcon size={18} aria-hidden="true" className="flex-none" />
        Les plans de la corbeille sont supprimés définitivement 30 jours après leur suppression.
      </p>
      <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0 min-[700px]:grid-cols-2 min-[1100px]:grid-cols-3">
        {plans.map((p) => {
          const supprime = new Date(p.supprimeLe!).getTime();
          const jours = joursAvantEffacement(supprime, maintenant);
          return (
            <li
              key={p.planId}
              className="flex items-center gap-3 rounded-card border border-trait bg-neutre-50 p-3"
            >
              <svg
                aria-hidden="true"
                viewBox={`0 0 ${TAILLE_APERCU} ${TAILLE_APERCU}`}
                className="size-16 flex-none rounded-lg bg-neutre-100 opacity-50 grayscale"
              >
                {p.apercu ? <path d={p.apercu} className="fill-texte" /> : null}
              </svg>
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="truncate text-[16px] font-bold text-neutre-800">{p.titre}</span>
                <span className="text-[13px] text-neutre-700">
                  Supprimé le {formatDate(supprime)}
                </span>
                <span
                  className={
                    jours <= 3
                      ? 'text-[13px] font-semibold text-danger'
                      : 'text-[13px] text-neutre-700'
                  }
                >
                  {jours
                    ? `Effacé dans ${jours} jour${jours > 1 ? 's' : ''}`
                    : 'Effacé aujourd’hui'}
                </span>
              </span>
              <Button taille="sm" variant="secondaire" onClick={() => restaurer(p.planId)}>
                <ArrowUUpLeftIcon aria-hidden="true" /> Restaurer
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
