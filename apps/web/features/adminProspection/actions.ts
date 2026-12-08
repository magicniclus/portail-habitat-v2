'use server';

import {
  entreeArreterProspection,
  entreeLancerProspection,
  entreeReglagesProspection,
  entreeSequenceProspection,
} from '@ph/core/schemas';
import { LIBELLES_MODELE_PROSPECTION, validerSequence } from '@ph/core/prospection';
import type { z } from '@ph/core/zod';
import { appAdmin } from '@ph/firebase/admin';
import {
  arreterProspectionAdmin,
  lancerProspectionAdmin,
  reglerProspectionAdmin,
  reglerSequenceProspectionAdmin,
} from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import { actionAdmin } from '@/server/actionAdmin';

/** Back-office › Prospection : écritures avec motif et audit. */
const services = () => ({ db: getFirestore(appAdmin()), horloge: Date.now });
const fini = (r: { ok: boolean; message?: string }) => {
  revalidatePath('/admin/prospection', 'layout');
  return r.ok ? null : (r.message ?? 'Erreur');
};

const regler = actionAdmin(
  {
    schema: entreeReglagesProspection,
    nom: 'adminReglagesProspection',
    permission: 'conversion.configurer',
  },
  async ({ motif, ...reglages }, ctx) =>
    reglerProspectionAdmin(services(), { acteurUid: ctx.uid!, reglages, motif }),
);
// Allumer : le propriétaire seul (permission du rôle superadmin uniquement).
const lancer = actionAdmin(
  {
    schema: entreeLancerProspection,
    nom: 'adminLancerProspection',
    permission: 'prospection.lancer',
  },
  async ({ motif }, ctx) => lancerProspectionAdmin(services(), { acteurUid: ctx.uid!, motif }),
);
// Arrêter : toute personne qui pilote la conversion peut couper en urgence.
const arreter = actionAdmin(
  {
    schema: entreeArreterProspection,
    nom: 'adminArreterProspection',
    permission: 'conversion.piloter',
  },
  async ({ motif }, ctx) => arreterProspectionAdmin(services(), { acteurUid: ctx.uid!, motif }),
);

const sequence = actionAdmin(
  {
    schema: entreeSequenceProspection,
    nom: 'adminSequenceProspection',
    permission: 'conversion.configurer',
  },
  async ({ motif, etapes, cible }, ctx) => {
    await reglerSequenceProspectionAdmin(services(), { acteurUid: ctx.uid!, etapes, cible, motif });
  },
);

export async function enregistrerSequenceProspection(e: z.input<typeof entreeSequenceProspection>) {
  // Refus clair avant l'enveloppe : le message dit quelle étape corriger.
  const v = validerSequence(e.etapes ?? [], Object.keys(LIBELLES_MODELE_PROSPECTION));
  if (!v.ok) return v.message;
  return fini(await sequence(e));
}

export async function enregistrerReglagesProspection(e: z.input<typeof entreeReglagesProspection>) {
  return fini(await regler(e));
}
export async function lancerProspection(confirmation: string, motif: string) {
  return fini(await lancer({ confirmation, motif }));
}
export async function arreterProspection(motif: string) {
  return fini(await arreter({ motif }));
}
