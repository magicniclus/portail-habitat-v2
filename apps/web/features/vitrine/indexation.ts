import { LANDINGS, OUTILS_LANDING } from '@ph/core/landings';
import type { MetadataRoute } from 'next';
import { COMMUNES } from '@/features/diagnostic/communes';
import { tousLesDocuments } from '@/features/legal/documents';
import { routes } from '@/lib/routes';
import { absolue } from './seo';

/** Landings par outil : publiques et indexables, alors que le reste de `/pro/` est privé. */
const ROUTES_LANDINGS = OUTILS_LANDING.map((o) => LANDINGS[o].route);

/**
 * Pages publiques indexables : vitrine, annuaire, fiches des artisans en ligne (`slugs`) et
 * landings ouvertes (`landings`, selon leurs flags), pages locales métier ou travaux (`locales`).
 */
export function pagesDuSitemap(
  maintenant: Date,
  slugs: readonly string[] = [],
  landings: readonly string[] = [],
  locales: readonly string[] = [],
): MetadataRoute.Sitemap {
  const page = (
    chemin: string,
    priority: number,
    changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly',
  ) => ({
    url: absolue(chemin),
    lastModified: maintenant,
    changeFrequency,
    priority,
  });
  return [
    page(routes.accueil, 1, 'daily'),
    page(routes.pro, 0.9, 'weekly'),
    ...landings.map((l) => page(l, 0.8, 'weekly')),
    page(routes.artisans, 0.9, 'daily'),
    ...slugs.map((slug) => page(routes.ficheArtisan(slug), 0.7, 'weekly')),
    ...locales.map((l) => page(l, 0.6, 'weekly')),
    page(routes.diagnostic, 0.9, 'weekly'),
    ...COMMUNES.map((c) => page(routes.diagnosticCommune(c.slug), 0.8, 'monthly')),
    page(routes.aide, 0.5, 'monthly'),
    ...tousLesDocuments().map((d) => page(routes.legal(d.public, d.doc), 0.2, 'yearly')),
  ];
}

const ROBOTS_BLOQUES = [
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'CCBot',
  'anthropic-ai',
  'ClaudeBot',
  'Claude-Web',
  'Bytespider',
  'Amazonbot',
  'meta-externalagent',
  'FacebookBot',
  'PerplexityBot',
  'Google-Extended',
  'Applebot-Extended',
  'cohere-ai',
  'Diffbot',
  'ImagesiftBot',
  'Omgilibot',
  'PetalBot',
  'AhrefsBot',
  'SemrushBot',
  'MJ12bot',
  'DotBot',
  'BLEXBot',
  'DataForSeoBot',
  'serpstatbot',
  'SeekportBot',
] as const;

/** Hors production (préproduction, aperçus), rien n'est indexé. */
export function reglesRobots(production: boolean): MetadataRoute.Robots {
  if (!production) return { rules: [{ userAgent: '*', disallow: '/' }] };
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', ...ROUTES_LANDINGS],
        disallow: [
          '/api/',
          '/admin',
          '/pro/',
          '/mon-espace',
          '/preferences',
          '/connexion',
          '/maintenance',
          '/mes-plans',
        ],
      },
      // Robots d'IA et d'outils de référencement : aucun client, mais chaque page qu'ils visitent
      // est calculée et réécrite en cache, donc facturée (pic du 13/12/2026). Google et Bing restent.
      { userAgent: [...ROBOTS_BLOQUES], disallow: '/' },
    ],
    // Le second est l'index des fiches d'entreprises non inscrites, ouvertes par vagues.
    sitemap: [absolue('/sitemap.xml'), absolue(PLAN_ENTREPRISES)],
  };
}

/** Index des plans de site des fiches d'entreprises (un plan par tranche de 5 000 adresses). */
const PLAN_ENTREPRISES = '/sitemaps/entreprises.xml';
const cheminPlanEntreprises = (n: number) => `/sitemaps/entreprises/${n}`;
const XML = '<?xml version="1.0" encoding="UTF-8"?>';
const NS = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
const echapper = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Index : une ligne par plan entamé (aucune tant que rien n'est indexable). */
export function xmlIndexEntreprises(nombre: number): string {
  const lignes = Array.from(
    { length: Math.max(0, nombre) },
    (_, n) => `<sitemap><loc>${absolue(cheminPlanEntreprises(n))}</loc></sitemap>`,
  );
  return `${XML}<sitemapindex ${NS}>${lignes.join('')}</sitemapindex>`;
}

/** Un plan : les fiches indexables d'une tranche, avec leur jour de mise en ligne. */
export function xmlPlanEntreprises(fiches: { slug: string; jour: string }[]): string {
  const lignes = fiches.map(
    (f) =>
      `<url><loc>${echapper(absolue(routes.ficheEntreprise(f.slug)))}</loc>` +
      (/^\d{4}-\d{2}-\d{2}$/.test(f.jour) ? `<lastmod>${f.jour}</lastmod>` : '') +
      '</url>',
  );
  return `${XML}<urlset ${NS}>${lignes.join('')}</urlset>`;
}
