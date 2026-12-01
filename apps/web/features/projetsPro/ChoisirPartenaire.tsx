'use client';

import { Button } from '@ph/ui';
import { useState } from 'react';
import { choisirPartenairePro } from './actionsConfies';

/** « Choisir ce partenaire » : ses coordonnées client lui sont données, les autres sont prévenus. */
export function ChoisirPartenaire(props: { projetId: string; artisanId: string; nom: string }) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const choisir = async () => {
    if (
      !confirm(
        `Choisir ${props.nom} ? Les coordonnées de votre client lui seront données et le projet sera clôturé.`,
      )
    )
      return;
    setEnvoi(true);
    const r = await choisirPartenairePro({ projetId: props.projetId, artisanId: props.artisanId });
    setEnvoi(false);
    setErreur(r.ok ? null : r.message);
  };
  return (
    <div className="grid gap-1">
      <Button taille="sm" disabled={envoi} onClick={() => void choisir()}>
        Choisir ce partenaire
      </Button>
      {erreur ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {erreur}
        </p>
      ) : null}
    </div>
  );
}
