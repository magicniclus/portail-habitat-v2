'use server';

import { ErreurMetier } from '@ph/core/erreurs';
import type { Resultat } from '@ph/core/resultat';
import {
  entreeDecisionProposition,
  entreeSaisieProjet,
  entreeSignatureProposition,
  entreeStatutProjet,
} from '@ph/core/schemas';
import type { z } from '@ph/core/zod';
import {
  changerStatutProjet,
  deciderProposition,
  enregistrerProjet,
  suivreSignature,
} from '@ph/firebase/projets';
import { revalidatePath } from 'next/cache';
import { actionAdmin } from '@/server/actionAdmin';
import { annoncerNouveauProjet, annoncerDecision } from '@/server/notificationsProjets';
import { centreCommune, servicesProjets } from '@/server/projets';

/** Projets à chiffrer (D95), back-office : chaque écriture est auditée dans sa transaction. */

const enregistrer = actionAdmin(
  { schema: entreeSaisieProjet, nom: 'adminEnregistrerProjet', permission: 'projets.gerer' },
  async (e, ctx) => {
    const centre = await centreCommune(e.codePostal, e.ville);
    if (!centre)
      throw new ErreurMetier('ENTREE_INVALIDE', 'Commune introuvable pour ce code postal.');
    return enregistrerProjet(servicesProjets(), { acteurUid: ctx.uid!, saisie: e, centre });
  },
);

const statut = actionAdmin(
  { schema: entreeStatutProjet, nom: 'adminStatutProjet', permission: 'projets.gerer' },
  async (e, ctx) => {
    const r = await changerStatutProjet(servicesProjets(), { acteurUid: ctx.uid!, ...e });
    // Première publication : les artisans du métier et du secteur sont prévenus.
    if (r.premierePublication) await annoncerNouveauProjet(e.projetId);
    return null;
  },
);

const decider = actionAdmin(
  {
    schema: entreeDecisionProposition,
    nom: 'adminDeciderProposition',
    permission: 'projets.gerer',
  },
  async (e, ctx) => {
    const r = await deciderProposition(servicesProjets(), { acteurUid: ctx.uid!, ...e });
    if (r.statutAvant !== e.decision) await annoncerDecision(e.projetId, e.artisanId, e.decision);
    return null;
  },
);

const signature = actionAdmin(
  {
    schema: entreeSignatureProposition,
    nom: 'adminSignatureProposition',
    permission: 'projets.gerer',
  },
  async (e, ctx) => {
    await suivreSignature(servicesProjets(), { acteurUid: ctx.uid!, ...e });
    return null;
  },
);

const fin = <T>(r: Resultat<T>) => {
  revalidatePath('/admin/projets');
  revalidatePath('/pro/projets');
  return r;
};

export async function enregistrerProjetAdmin(e: z.input<typeof entreeSaisieProjet>) {
  return fin(await enregistrer(e));
}
export async function statutProjetAdmin(e: z.input<typeof entreeStatutProjet>) {
  return fin(await statut(e));
}
export async function deciderPropositionAdmin(e: z.input<typeof entreeDecisionProposition>) {
  return fin(await decider(e));
}
export async function signaturePropositionAdmin(e: z.input<typeof entreeSignatureProposition>) {
  return fin(await signature(e));
}
