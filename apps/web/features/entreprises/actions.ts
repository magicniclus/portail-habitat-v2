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
    const r = await retirerFicheEntreprise(getFirestore(appAdmin()), siret, Date.now());
    if (r.issue === 'plafond') throw new ErreurMetier('TROP_DE_REQUETES');
    // L'adresse officielle de la fiche, pas celle reçue (seul le SIRET en fin d'adresse compte).
    if ('slug' in r) revalidatePath(routes.ficheEntreprise(r.slug));
    return {};
  },
);

export type EtatRetrait = Resultat<object> | null;

/** Formulaire « Faire supprimer cette fiche » : hors ligne tout de suite, plus jamais contactée. */
export async function retirerFiche(_: EtatRetrait, f: FormData): Promise<EtatRetrait> {
  return retirer({ slug: f.get('slug'), confirme: f.get('confirme') === 'on' });
}
