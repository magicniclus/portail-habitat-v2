'use client';

import { etatFinal, etatPlateforme, LIBELLES_ETAT_PLATEFORME } from '@ph/core/devis';
import { formatDate } from '@ph/core/format';
import { Badge, Banner, bouton, BoutonAction } from '@ph/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { posterJson } from '@/lib/posterJson';

/** Facture et plateforme agréée (D62) : état de la transmission, envoi manuel, statuts relus. */
export function PlateformeFacture({
  factureId,
  connecte,
  disponible,
  modifiable,
  plateforme,
}: {
  factureId: string;
  connecte: boolean;
  /** Plateforme configurée : sans compte relié, un encadré invite à le relier. */
  disponible: boolean;
  modifiable: boolean;
  plateforme?: {
    id?: number;
    codes: string[];
    erreur?: string;
    envoiIncertain?: boolean;
    envoyeeLe?: number;
  };
}) {
  const router = useRouter();
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const transmise = Boolean(plateforme?.id);
  if (!connecte && !transmise)
    return disponible && modifiable ? (
      <section
        aria-labelledby="plateforme"
        className="grid max-w-[720px] gap-2 rounded-[12px] border border-trait p-4"
      >
        <h2 id="plateforme" className="m-0 text-lg">
          Facture électronique
        </h2>
        <p className="m-0 text-[15px] text-neutre-800">
          Cette facture n’a pas été transmise à une plateforme agréée, obligatoire à partir du 1er
          septembre 2027. Reliez votre compte Super PDP : les prochaines factures partiront
          automatiquement, et celle-ci pourra être transmise d’un clic.
        </p>
        <div>
          <a href="/api/pro/superpdp/connexion" className={bouton({ variant: 'secondaire' })}>
            Relier mon compte Super PDP
          </a>
        </div>
      </section>
    ) : null;
  const etat = etatPlateforme(plateforme?.codes ?? []);
  const agir = async (action: 'envoyer' | 'actualiser') => {
    setEnCours(true);
    setErreur(null);
    const r = await posterJson<unknown>('/api/pro/factures/plateforme', { action, factureId });
    setEnCours(false);
    if (!r.ok) setErreur(r.message);
    router.refresh();
  };
  return (
    <section aria-labelledby="plateforme" className="grid max-w-[720px] gap-2">
      <h2 id="plateforme" className="m-0 text-lg">
        Facture électronique (Super PDP)
      </h2>
      {transmise ? (
        <p className="m-0 flex flex-wrap items-center gap-2 text-[15px]">
          <Badge tone={LIBELLES_ETAT_PLATEFORME[etat].ton}>
            {LIBELLES_ETAT_PLATEFORME[etat].libelle}
          </Badge>
          {plateforme?.envoyeeLe ? `Transmise le ${formatDate(plateforme.envoyeeLe)}` : null}
        </p>
      ) : (
        <p className="m-0 text-[15px] text-neutre-700">Pas encore transmise à la plateforme.</p>
      )}
      {plateforme?.erreur ? <Banner tone="danger">{plateforme.erreur}</Banner> : null}
      {erreur ? <Banner tone="danger">{erreur}</Banner> : null}
      {modifiable ? (
        <div className="flex flex-wrap gap-3">
          {!transmise && connecte && !plateforme?.envoiIncertain ? (
            <BoutonAction variant="secondaire" disabled={enCours} onClick={() => agir('envoyer')}>
              Transmettre à la plateforme
            </BoutonAction>
          ) : null}
          {transmise && !etatFinal(etat) ? (
            <BoutonAction
              variant="secondaire"
              disabled={enCours}
              onClick={() => agir('actualiser')}
            >
              Actualiser le statut
            </BoutonAction>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
