import 'server-only';
import {
  DEPARTEMENTS_GRANDES_VILLES,
  pagesGrandesVilles,
  type EntrepriseProche,
  type FicheEntreprisePublique,
} from '@ph/core/prospection';
import { appAdmin } from '@ph/firebase/admin';
import {
  lireEntreprisesEnLigne,
  lireFicheEntreprise,
  lireSitemapEntreprises,
  listerEntreprisesProches,
  nombreSitemapsEntreprises,
  slugFicheArtisan,
} from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import { unstable_cache } from 'next/cache';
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

const lireProches = unstable_cache(
  async (metier: string, latitude: number, longitude: number): Promise<EntrepriseProche[]> =>
    (await lire('entreprisesProches', () =>
      listerEntreprisesProches(db(), metier, { latitude, longitude }, Date.now()),
    )) ?? [],
  ['entreprises-proches'],
  { revalidate: 86_400 },
);

/**
 * Entreprises non inscrites du métier à moins de 50 km (annuaire, pages « métier à une ville »).
 * Gardées un jour en cache par métier et par zone d'environ 5 km : l'annuaire est une page
 * dynamique, et chaque visite (ou robot) relirait sinon plusieurs centaines de fiches (COUTS).
 */
export const entreprisesDuSecteur = (
  metier: string,
  centre: { latitude: number; longitude: number },
) =>
  lireProches(
    metier,
    Math.round(centre.latitude * 20) / 20,
    Math.round(centre.longitude * 20) / 20,
  );

/**
 * Pages « métier dans une grande ville » à proposer aux moteurs : celles dont le département
 * compte assez de fiches en ligne du métier. Une lecture par département (une quarantaine).
 */
export const pagesGrandesVillesSitemap = async () =>
  pagesGrandesVilles(
    (await lire('entreprisesEnLigne', () =>
      lireEntreprisesEnLigne(db(), DEPARTEMENTS_GRANDES_VILLES),
    )) ?? {},
  );
