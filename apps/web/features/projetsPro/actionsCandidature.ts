'use server';

import {
  entreeMessageCandidature,
  entreePresenterFiche,
  entreeRetirerCandidature,
} from '@ph/core/schemas';
import type { z } from '@ph/core/zod';
import {
  modifierMessageCandidature,
  presenterFiche,
  retirerCandidature,
} from '@ph/firebase/projets';
import { revalidatePath } from 'next/cache';
import { action } from '@/server/action';
import { entrepriseAutorisee } from '@/server/demandesPro';
import { servicesProjets } from '@/server/projets';

/** Candidatures (10/12/2026) : présenter sa fiche, changer son mot, se retirer. */

const presenter = action(
  {
    schema: entreePresenterFiche,
    nom: 'proPresenterFiche',
    rateLimit: { cle: 'projets-presenter', max: 60, fenetre: '1h' },
  },
  async (e, ctx) => {
    const artisanId = await entrepriseAutorisee(ctx.uid!, 'demandes.repondre');
    // Ajouter un métier change la fiche : droit de la modifier exigé en plus.
    if (e.ajouterMetiers) await entrepriseAutorisee(ctx.uid!, 'fiche.modifier');
    return presenterFiche(servicesProjets(), { artisanId, ...e });
  },
);

const changer = action(
  {
    schema: entreeMessageCandidature,
    nom: 'proMessageCandidature',
    rateLimit: { cle: 'projets-message', max: 60, fenetre: '1h' },
  },
  async (e, ctx) =>
    modifierMessageCandidature(servicesProjets(), {
      artisanId: await entrepriseAutorisee(ctx.uid!, 'demandes.repondre'),
      ...e,
    }),
);

const retirer = action(
  {
    schema: entreeRetirerCandidature,
    nom: 'proRetirerCandidature',
    rateLimit: { cle: 'projets-retirer', max: 30, fenetre: '1h' },
  },
  async (e, ctx) =>
    retirerCandidature(servicesProjets(), {
      artisanId: await entrepriseAutorisee(ctx.uid!, 'demandes.repondre'),
      ...e,
    }),
);

const rafraichir = (numero: number) => {
  revalidatePath('/pro/projets-a-chiffrer');
  revalidatePath(`/pro/projets/${numero}`);
  revalidatePath('/admin/projets');
};

/** Sans rafraîchir la page : l'écran garde la confirmation et les projets suivants. */
export async function presenterMaFiche(e: z.input<typeof entreePresenterFiche>) {
  return presenter(e);
}

export async function changerMonMessage(e: z.input<typeof entreeMessageCandidature>) {
  const r = await changer(e);
  rafraichir(e.numero);
  return r;
}

export async function retirerMaCandidature(e: z.input<typeof entreeRetirerCandidature>) {
  const r = await retirer(e);
  rafraichir(e.numero);
  return r;
}
