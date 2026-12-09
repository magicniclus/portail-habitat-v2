'use server';

import { entreeCreerCodePromo, entreeDesactiverCodePromo } from '@ph/core/schemas';
import { appAdmin } from '@ph/firebase/admin';
import { creerCodePromoAdmin, desactiverCodePromoAdmin } from '@ph/firebase/admin-serveur';
import { getFirestore } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import { actionAdmin } from '@/server/actionAdmin';
import { clientStripe } from '@/server/stripe';

const services = () => ({
  db: getFirestore(appAdmin()),
  stripe: clientStripe(),
  horloge: Date.now,
});

const creer = actionAdmin(
  { schema: entreeCreerCodePromo, nom: 'adminCreerCodePromo', permission: 'promos.gerer' },
  async (e, ctx) => creerCodePromoAdmin(services(), { ...e, acteurUid: ctx.uid! }),
);

const desactiver = actionAdmin(
  {
    schema: entreeDesactiverCodePromo,
    nom: 'adminDesactiverCodePromo',
    permission: 'promos.gerer',
  },
  async (e, ctx) => desactiverCodePromoAdmin(services(), { ...e, acteurUid: ctx.uid! }),
);

/** Finances › Codes promo : créer un code (Stripe, puis miroir et audit). `null` si réussi. */
export async function creerCodePromo(brut: unknown): Promise<string | null> {
  const r = await creer(brut);
  revalidatePath('/admin/finances');
  return r.ok ? null : r.message;
}

/** Finances › Codes promo : le code ne peut plus être saisi sur la page de paiement. */
export async function desactiverCodePromo(code: string): Promise<string | null> {
  const r = await desactiver({ code });
  revalidatePath('/admin/finances');
  return r.ok ? null : r.message;
}
