'use client';

import { Button } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { statutProjetAdmin } from './actions';

/** Publier (les artisans du secteur sont prévenus la première fois), clôturer ou rouvrir. */
export function ActionsProjet({
  projetId,
  statut,
  dejaPublie,
}: {
  projetId: string;
  statut: 'brouillon' | 'ouvert' | 'cloture';
  dejaPublie: boolean;
}) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const changer = async (s: 'ouvert' | 'cloture') => {
    if (
      s === 'ouvert' &&
      !dejaPublie &&
      !confirm(
        'Publier ce projet ? Les artisans de ce métier et de ce secteur seront prévenus par email.',
      )
    )
      return;
    setEnvoi(true);
    const r = await statutProjetAdmin({ projetId, statut: s });
    setEnvoi(false);
    setErreur(r.ok ? null : r.message);
  };
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        {statut !== 'ouvert' ? (
          <Button disabled={envoi} onClick={() => void changer('ouvert')}>
            {statut === 'brouillon' ? 'Publier le projet' : 'Rouvrir le projet'}
          </Button>
        ) : (
          <Button variant="secondaire" disabled={envoi} onClick={() => void changer('cloture')}>
            Clôturer le projet
          </Button>
        )}
        <Link
          href={`/admin/projets/${projetId}/modifier` as Route}
          className="inline-flex min-h-11 items-center rounded-control border border-neutre-400 px-5 font-semibold text-texte no-underline hover:bg-neutre-100"
        >
          Modifier
        </Link>
      </div>
      {erreur ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {erreur}
        </p>
      ) : null}
    </div>
  );
}
