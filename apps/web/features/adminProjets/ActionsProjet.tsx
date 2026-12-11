'use client';

import { Button } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { envoiClientProjetAdmin, prolongerProjetsAdmin, statutProjetAdmin } from './actions';

type Resultat = { ok: boolean; message?: string };

/**
 * Publier (les artisans du secteur sont prévenus la première fois), clôturer, rouvrir, prolonger,
 * et noter l'envoi des fiches au client ou sa relance (faits à la main par l'équipe).
 */
export function ActionsProjet({
  projetId,
  statut,
  dejaPublie,
  envoye,
}: {
  projetId: string;
  statut: 'brouillon' | 'ouvert' | 'cloture';
  dejaPublie: boolean;
  /** Les fiches ont déjà été envoyées au client : la relance devient possible. */
  envoye: boolean;
}) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const faire = async (p: () => Promise<Resultat>) => {
    setEnvoi(true);
    const r = await p();
    setEnvoi(false);
    setErreur(r.ok ? null : (r.message ?? 'Action impossible.'));
  };
  const changer = (s: 'ouvert' | 'cloture') => {
    if (
      s === 'ouvert' &&
      !dejaPublie &&
      !confirm(
        'Publier ce projet ? Les artisans de ce métier et de ce secteur seront prévenus par email.',
      )
    )
      return;
    void faire(() => statutProjetAdmin({ projetId, statut: s }));
  };
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        {statut !== 'ouvert' ? (
          <Button disabled={envoi} onClick={() => changer('ouvert')}>
            {statut === 'brouillon' ? 'Publier le projet' : 'Rouvrir le projet'}
          </Button>
        ) : (
          <Button variant="secondaire" disabled={envoi} onClick={() => changer('cloture')}>
            Clôturer le projet
          </Button>
        )}
        {statut === 'ouvert' ? (
          <Button
            variant="secondaire"
            disabled={envoi}
            onClick={() =>
              void faire(() => prolongerProjetsAdmin({ projetIds: [projetId], jours: 7 }))
            }
          >
            Prolonger de 7 jours
          </Button>
        ) : null}
        <Link
          href={`/admin/projets/${projetId}/modifier` as Route}
          className="inline-flex min-h-11 items-center rounded-control border border-neutre-400 px-5 font-semibold text-texte no-underline hover:bg-neutre-100"
        >
          Modifier
        </Link>
      </div>
      {statut !== 'brouillon' ? (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondaire"
            disabled={envoi}
            onClick={() => void faire(() => envoiClientProjetAdmin({ projetId, quoi: 'envoi' }))}
          >
            {envoye ? 'Fiches renvoyées au client' : 'Fiches envoyées au client'}
          </Button>
          {envoye ? (
            <Button
              variant="secondaire"
              disabled={envoi}
              onClick={() =>
                void faire(() => envoiClientProjetAdmin({ projetId, quoi: 'relance' }))
              }
            >
              Client relancé
            </Button>
          ) : null}
        </div>
      ) : null}
      {erreur ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {erreur}
        </p>
      ) : null}
    </div>
  );
}
