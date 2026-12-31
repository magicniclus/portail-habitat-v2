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
  if (process.env.GCLOUD_PROJECT !== 'portailtravaux-production' || process.env.FUNCTIONS_EMULATOR)
    return;
  const meta = await fetch(
    `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience=${encodeURIComponent(ROUTE)}`,
    { headers: { 'Metadata-Flavor': 'Google' } },
  );
  if (!meta.ok) throw new Error(`Jeton d'identité indisponible (${meta.status})`);
  const r = await fetch(ROUTE, {
    method: 'POST',
    headers: { authorization: `Bearer ${await meta.text()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ chemins }),
  });
  if (!r.ok) logger.warn('Rafraîchissement des pages refusé', { statut: r.status, chemins });
}
