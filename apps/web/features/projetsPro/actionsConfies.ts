'use server';

import { entreeChoixPartenaire, entreeDeposerProjet } from '@ph/core/schemas';
import type { z } from '@ph/core/zod';
import { revalidatePath } from 'next/cache';
import { action } from '@/server/action';
import { choisirLePartenaire, confierProjet, ROUTE_CONFIES } from '@/server/projetsConfies';

/** Projets confiés (PROJETS §7) : dépôt depuis l'espace, choix du partenaire. */

const confier = action(
  {
    schema: entreeDeposerProjet,
    nom: 'proConfierProjet',
    rateLimit: { cle: 'projets-confier', max: 20, fenetre: '1h' },
  },
  async (e, ctx) => confierProjet(ctx.uid!, e),
);

const choisir = action(
  {
    schema: entreeChoixPartenaire,
    nom: 'proChoisirPartenaire',
    rateLimit: { cle: 'projets-choisir', max: 30, fenetre: '1h' },
  },
  async (e, ctx) => choisirLePartenaire(ctx.uid!, e),
);

export async function confierProjetPro(e: z.input<typeof entreeDeposerProjet>) {
  const r = await confier(e);
  revalidatePath(ROUTE_CONFIES);
  revalidatePath('/admin/projets');
  return r;
}

export async function choisirPartenairePro(e: z.input<typeof entreeChoixPartenaire>) {
  const r = await choisir(e);
  revalidatePath(ROUTE_CONFIES);
  revalidatePath('/admin/projets');
  return r;
}
