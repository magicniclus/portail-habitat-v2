import 'server-only';
import type { FicheEntreprisePublique } from '@ph/core/prospection';
import { appAdmin } from '@ph/firebase/admin';
import {
  lireFicheEntreprise,
  lireSitemapEntreprises,
  nombreSitemapsEntreprises,
  slugFicheArtisan,
} from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import { cache } from 'react';
import { lire } from './lecture';

const db = () => getFirestore(appAdmin());

export type FicheEntreprise =
  { fiche: FicheEntreprisePublique; artisanId?: undefined } | { artisanId: string };

/** Fiche d'une entreprise non inscrite : une lecture par son identifiant ; `null` = pas en ligne. */
export const lireFicheEntreprisePublique = cache(
  async (slug: string): Promise<FicheEntreprise | null> =>
    lire('ficheEntreprise', () => lireFicheEntreprise(db(), slug, Date.now())),
);

/** Slug de la fiche d'un artisan inscrit (redirection depuis son ancienne fiche à revendiquer). */
export async function slugArtisan(artisanId: string): Promise<string | null> {
  return lire('slugArtisan', () => slugFicheArtisan(db(), artisanId));
}

export const nombrePlansEntreprises = async () =>
  (await lire('sitemapsEntreprises', () => nombreSitemapsEntreprises(db()))) ?? 0;

export const adressesPlanEntreprises = async (n: number) =>
  (await lire('sitemapEntreprises', () => lireSitemapEntreprises(db(), n))) ?? [];
