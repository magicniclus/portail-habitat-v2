'use server';

import { siretDuSlug } from '@ph/core/prospection';
import { ErreurMetier } from '@ph/core/erreurs';
import type { Resultat } from '@ph/core/resultat';
import { entreeRetraitFiche } from '@ph/core/schemas';
import { appAdmin } from '@ph/firebase/admin';
import { retirerFicheEntreprise } from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import { routes } from '@/lib/routes';
import { action } from '@/server/action';

const retirer = action(
  {
    schema: entreeRetraitFiche,
    nom: 'retirerFicheEntreprise',
    authentification: 'facultative',
    rateLimit: { cle: 'retrait-fiche', max: 5, fenetre: '1h' },
  },
  async (e) => {
    const siret = siretDuSlug(e.slug);
    if (!siret) throw new ErreurMetier('INTROUVABLE');
    // Déjà retirée : même réponse, la demande est satisfaite.
    await retirerFicheEntreprise(getFirestore(appAdmin()), siret, Date.now());
    revalidatePath(routes.ficheEntreprise(e.slug));
    return {};
  },
);

export type EtatRetrait = Resultat<object> | null;

/** Formulaire « Faire supprimer cette fiche » : hors ligne tout de suite, plus jamais contactée. */
export async function retirerFiche(_: EtatRetrait, f: FormData): Promise<EtatRetrait> {
  return retirer({ slug: f.get('slug'), confirme: f.get('confirme') === 'on' });
}
