'use server';

import { validerNouveauDomaine } from '@ph/core/prospection';
import {
  entreeAjouterDomaineEnvoi,
  entreeDemarrerDomaineEnvoi,
  entreeDomaineEnvoiId,
  entreeReglerDomaineEnvoi,
} from '@ph/core/schemas';
import type { z } from '@ph/core/zod';
import { appAdmin } from '@ph/firebase/admin';
import {
  ajouterDomaineAdmin,
  demarrerDomaineAdmin,
  lireDomainesEnvoi,
  reglerDomaineAdmin,
  verifierDomaineAdmin,
} from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import { URL_SITE } from '@/features/vitrine/seo';
import { actionAdmin } from '@/server/actionAdmin';
import { verifierDnsDomaine } from '@/server/dnsDomaine';

/**
 * Back-office › Prospection › Domaines d'envoi. Ajouter, vérifier, régler : configuration de la
 * conversion. Démarrer la mise en réputation et lever une pause automatique : le propriétaire
 * seul (même permission que l'allumage). Mettre en pause : toute personne qui pilote.
 * Chaque action renvoie `null` si tout va bien, sinon le message à afficher.
 */
const services = () => ({ db: getFirestore(appAdmin()), horloge: Date.now });
const fini = (r: { ok: true; data: string | null } | { ok: false; message: string }) => {
  revalidatePath('/admin/prospection', 'layout');
  return r.ok ? r.data : r.message;
};

const ajouter = actionAdmin(
  {
    schema: entreeAjouterDomaineEnvoi,
    nom: 'adminAjouterDomaineEnvoi',
    permission: 'conversion.configurer',
  },
  async (e, ctx) => {
    // Jamais le domaine (ni son sous-domaine d'envoi) des emails du site.
    const hote = new URL(URL_SITE).hostname;
    const v = validerNouveauDomaine({
      domaine: e.domaine,
      nomExpediteur: e.nomExpediteur,
      reserves: [hote, `notifications.${hote}`],
    });
    if (!v.ok) return v.raison;
    const r = await ajouterDomaineAdmin(services(), {
      acteurUid: ctx.uid!,
      domaine: { id: v.id, domaine: v.domaine, de: v.de },
      plafondJour: e.plafondJour,
      motif: e.motif,
    });
    return r === 'existe' ? 'Ce domaine est déjà ajouté.' : null;
  },
);

const verifier = actionAdmin(
  {
    schema: entreeDomaineEnvoiId,
    nom: 'adminVerifierDomaineEnvoi',
    permission: 'conversion.configurer',
  },
  async ({ id }, ctx) => {
    const d = (await lireDomainesEnvoi(services().db)).find((x) => x.id === id);
    if (!d) return 'Domaine introuvable.';
    await verifierDomaineAdmin(services(), {
      acteurUid: ctx.uid!,
      id,
      verifie: await verifierDnsDomaine(d.domaine),
    });
    return null;
  },
);

const demarrer = actionAdmin(
  {
    schema: entreeDemarrerDomaineEnvoi,
    nom: 'adminDemarrerDomaineEnvoi',
    permission: 'prospection.lancer',
  },
  async ({ id, motif }, ctx) => {
    const r = await demarrerDomaineAdmin(services(), { acteurUid: ctx.uid!, id, motif });
    if (r === 'non_verifie') return 'Les trois signatures DNS doivent d’abord être vérifiées.';
    return r === 'absent' ? 'Domaine introuvable.' : null;
  },
);

const reglage = (
  nom: string,
  permission: 'conversion.piloter' | 'conversion.configurer' | 'prospection.lancer',
  garder: (e: z.output<typeof entreeReglerDomaineEnvoi>) => {
    statut?: 'actif' | 'pause';
    plafondJour?: number;
    leverPause?: boolean;
  },
) =>
  actionAdmin({ schema: entreeReglerDomaineEnvoi, nom, permission }, async (e, ctx) => {
    await reglerDomaineAdmin(services(), {
      acteurUid: ctx.uid!,
      id: e.id,
      reglage: garder(e),
      motif: e.motif,
    });
    return null;
  });
// Chaque action ne garde que son propre champ : une permission ne donne jamais accès à un autre réglage.
const pause = reglage('adminPauseDomaineEnvoi', 'conversion.piloter', (e) =>
  e.statut ? { statut: e.statut } : {},
);
const plafond = reglage('adminPlafondDomaineEnvoi', 'conversion.configurer', (e) =>
  e.plafondJour !== undefined ? { plafondJour: e.plafondJour } : {},
);
const lever = reglage('adminLeverPauseDomaineEnvoi', 'prospection.lancer', () => ({
  statut: 'actif',
  leverPause: true,
}));

export async function ajouterDomaine(e: z.input<typeof entreeAjouterDomaineEnvoi>) {
  return fini(await ajouter(e));
}
export async function verifierDomaine(id: string) {
  return fini(await verifier({ id }));
}
export async function demarrerDomaine(id: string, motif: string) {
  return fini(await demarrer({ id, motif }));
}
export async function mettreEnPauseDomaine(id: string, statut: 'actif' | 'pause', motif: string) {
  return fini(await pause({ id, statut, motif }));
}
export async function changerPlafondDomaine(id: string, plafondJour: number, motif: string) {
  return fini(await plafond({ id, plafondJour, motif }));
}
export async function leverPauseDomaine(id: string, motif: string) {
  return fini(await lever({ id, motif }));
}
