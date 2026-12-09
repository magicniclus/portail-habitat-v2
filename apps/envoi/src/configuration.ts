import { readFileSync } from 'node:fs';

/**
 * Réglages de la machine (`/etc/envoi/config.json`, lisible par l'utilisateur `envoi` seulement),
 * écrits par `installation/installer.sh` : jeton partagé avec le site, adresse du site pour les
 * retours, dossier des clés DKIM.
 */
interface Configuration {
  jeton: string;
  urlSite: string;
  port: number;
  /** Postfix local (25) ; réglable pour les essais. */
  portSmtp: number;
  dossierDkim: string;
}

export function configuration(chemin = process.env.ENVOI_CONFIG ?? '/etc/envoi/config.json') {
  const c = JSON.parse(readFileSync(chemin, 'utf8')) as Partial<Configuration>;
  if (!c.jeton || c.jeton.length < 32) throw new Error('config : jeton absent ou trop court');
  if (!c.urlSite?.startsWith('https://')) throw new Error('config : urlSite doit être en https');
  return {
    jeton: c.jeton,
    urlSite: c.urlSite.replace(/\/$/, ''),
    port: c.port ?? 8080,
    portSmtp: c.portSmtp ?? 25,
    dossierDkim: c.dossierDkim ?? '/etc/envoi/dkim',
  } satisfies Configuration;
}
