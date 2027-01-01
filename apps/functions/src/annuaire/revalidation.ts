import { slugifier } from '@ph/core/format';
import { logger } from 'firebase-functions';

/** Pages publiques où une fiche apparaît : sa page, et les listes métier + ville de son siège. */
export function cheminsPublics(slug: string, a: Record<string, unknown>): string[] {
  const ville = slugifier(String((a.adresseSiege as { ville?: string } | undefined)?.ville ?? ''));
  const metiers = [
    ...new Set(
      [a.metierPrincipal, ...((a.metiers as unknown[]) ?? [])].filter(
        (m): m is string => typeof m === 'string' && m.length > 0,
      ),
    ),
  ];
  return [
    `/artisans/${slug}`,
    ...(ville ? metiers.map((m) => `/metiers/${m}/${ville}`) : []),
  ].slice(0, 20);
}

const ROUTE = 'https://www.portailtravaux.fr/api/interne/revalider';

/**
 * Demande au site de rafraîchir des pages publiques (31/12/2026) : jeton d'identité Google du
 * compte de service, lu au serveur de métadonnées (aucun secret), destiné à cette seule adresse.
 * Production seulement ; ailleurs (émulateur, autre projet), rien.
 */
export async function demanderRevalidation(chemins: string[]): Promise<void> {
  if (!enProduction()) return;
  const r = await appelerSite(ROUTE, { chemins });
  if (!r.ok) logger.warn('Rafraîchissement des pages refusé', { statut: r.status, chemins });
  else logger.info('Pages publiques rafraîchies', { chemins });
}

/** Functions de production (hors émulateur) : seules autorisées à appeler le site. */
export function enProduction(): boolean {
  return projet() === 'portailtravaux-production' && process.env.FUNCTIONS_EMULATOR !== 'true';
}

/**
 * POST vers une route interne du site avec un jeton d'identité Google du compte de service
 * (serveur de métadonnées, aucun secret), destiné à cette seule adresse.
 */
export async function appelerSite(route: string, corps: unknown): Promise<Response> {
  // format=full : le jeton porte l'email du compte de service, vérifié par le site.
  const meta = await fetch(
    `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=${encodeURIComponent(route)}&format=full`,
    { headers: { 'Metadata-Flavor': 'Google' } },
  );
  if (!meta.ok) throw new Error(`Jeton d'identité indisponible (${meta.status})`);
  return fetch(route, {
    method: 'POST',
    headers: { authorization: `Bearer ${await meta.text()}`, 'content-type': 'application/json' },
    body: JSON.stringify(corps),
  });
}

/** Projet courant : GCLOUD_PROJECT, sinon FIREBASE_CONFIG (posé par Firebase au déploiement). */
function projet(): string | undefined {
  if (process.env.GCLOUD_PROJECT) return process.env.GCLOUD_PROJECT;
  try {
    return (JSON.parse(process.env.FIREBASE_CONFIG ?? '{}') as { projectId?: string }).projectId;
  } catch {
    return undefined;
  }
}
