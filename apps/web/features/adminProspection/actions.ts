'use server';

import {
  entreeArreterProspection,
  entreeLancerProspection,
  entreeReglagesProspection,
} from '@ph/core/schemas';
import type { z } from '@ph/core/zod';
import { appAdmin } from '@ph/firebase/admin';
import {
  arreterProspectionAdmin,
  lancerProspectionAdmin,
  reglerProspectionAdmin,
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

export async function enregistrerReglagesProspection(e: z.input<typeof entreeReglagesProspection>) {
  return fini(await regler(e));
}
export async function lancerProspection(confirmation: string, motif: string) {
  return fini(await lancer({ confirmation, motif }));
}
export async function arreterProspection(motif: string) {
  return fini(await arreter({ motif }));
}
