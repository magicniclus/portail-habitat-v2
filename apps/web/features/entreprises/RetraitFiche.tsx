'use client';

import { Banner, Button } from '@ph/ui';
import { useActionState } from 'react';
import { retirerFiche, type EtatRetrait } from './actions';

/** Suppression d'une fiche à revendiquer par l'entreprise : une case, un bouton, effet immédiat. */
export function RetraitFiche({ slug }: { slug: string }) {
  const [etat, envoyer, enCours] = useActionState<EtatRetrait, FormData>(retirerFiche, null);
  if (etat?.ok) {
    return (
      <p role="status" className="m-0 text-sm leading-[22px] text-neutre-800">
        Cette fiche est supprimée. Elle ne sera pas recréée et nous ne vous contacterons pas.
      </p>
    );
  }
  return (
    <details className="text-sm text-neutre-700">
      <summary className="flex min-h-11 cursor-pointer items-center underline">
        Faire supprimer cette fiche
      </summary>
      <form action={envoyer} className="mt-2 grid gap-3">
        <input type="hidden" name="slug" value={slug} />
        <label className="flex min-h-11 items-start gap-2.5 leading-[22px] text-neutre-800">
          <input type="checkbox" name="confirme" required className="mt-1 size-5 shrink-0" />
          Je représente cette entreprise et je demande la suppression de sa fiche.
        </label>
        {etat && !etat.ok ? <Banner tone="danger">{etat.message}</Banner> : null}
        <Button type="submit" variant="secondaire" disabled={enCours}>
          {enCours ? 'Suppression…' : 'Supprimer la fiche'}
        </Button>
      </form>
    </details>
  );
}
