'use client';

import type { ModeleEmailEdite } from '@ph/core/prospection';
import { Button } from '@ph/ui';
import { useEffect, useState } from 'react';
import { apercuEmailProspection } from './actionsEmails';

/** Aperçu de l'email tel qu'il partira (données d'exemple), sur ordinateur ou sur mobile. */
export function ApercuEmail({ nom, contenu }: { nom: string; contenu: ModeleEmailEdite }) {
  const [rendu, setRendu] = useState<{ html: string; sujet: string } | { erreur: string } | null>(
    null,
  );
  const [mobile, setMobile] = useState(false);
  const cle = JSON.stringify(contenu);
  useEffect(() => {
    // Un seul appel après une courte pause de frappe.
    const t = setTimeout(() => {
      void apercuEmailProspection(nom, JSON.parse(cle)).then(setRendu);
    }, 400);
    return () => clearTimeout(t);
  }, [nom, cle]);
  return (
    <section className="grid content-start gap-2 rounded-lg border border-neutre-300 bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="m-0 text-sm font-semibold uppercase tracking-wide text-neutre-700">
          Aperçu
        </h3>
        <div className="flex gap-1">
          <Button
            type="button"
            variant={mobile ? 'secondaire' : 'primaire'}
            onClick={() => setMobile(false)}
          >
            Ordinateur
          </Button>
          <Button
            type="button"
            variant={mobile ? 'primaire' : 'secondaire'}
            onClick={() => setMobile(true)}
          >
            Mobile
          </Button>
        </div>
      </div>
      {rendu && 'erreur' in rendu ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {rendu.erreur}
        </p>
      ) : (
        <>
          <p className="m-0 text-sm text-neutre-800">
            <strong>Objet :</strong> {rendu?.sujet ?? '…'}
          </p>
          <iframe
            title="Aperçu de l’email"
            sandbox=""
            srcDoc={rendu?.html ?? ''}
            className="mx-auto h-[640px] w-full rounded-md border border-neutre-300 bg-white"
            style={{ maxWidth: mobile ? 375 : 680 }}
          />
        </>
      )}
    </section>
  );
}
