import type { ContactProspect, EntrepriseRge } from './rge';
import type { EntrepriseSirene } from './sirene';

/** Entreprise issue des listes publiques, toutes sources réunies : ce que l'import charge en base. */
export interface EntrepriseListe {
  siret: string;
  siren: string;
  nom: string;
  adresse?: string;
  codePostal: string;
  commune: string;
  departement: string;
  geo?: { latitude: number; longitude: number };
  telephone?: string;
  email?: string;
  siteWeb?: string;
  metiers: string[];
  metierPrincipal: string;
  sources: ('sirene' | 'rge' | 'site')[];
  rge?: EntrepriseRge['rge'];
  codeNaf?: string;
  codeNaf25?: string;
  entrepreneurIndividuel?: boolean;
  contact: ContactProspect;
}

/**
 * Réunit ce que disent Sirene et la liste RGE d'un même SIRET. Sirene fait foi pour l'existence
 * et l'identité (nom, adresse, activité) : une entreprise que Sirene ne donne pas comme active et
 * diffusible n'a pas de fiche. Le RGE apporte les contacts, les qualifications et des métiers
 * plus précis que le code d'activité.
 */
export function fusionnerSources(
  sirene: EntrepriseSirene | undefined,
  rge: EntrepriseRge | undefined,
  site?: EmailDuSite,
): EntrepriseListe | null {
  const e = fusionnerListes(sirene, rge);
  // Adresse relevée sur le site de l'entreprise : seulement si aucune liste publique n'en donne.
  if (!e || e.email || !site?.email) return e;
  return {
    ...e,
    email: site.email,
    ...(e.siteWeb ? {} : { siteWeb: site.site }),
    sources: [...e.sources, 'site'],
    contact: 'a_verifier',
  };
}

/** Résultat de la recherche sur le site de l'entreprise (SIREN retrouvé dans ses pages). */
export interface EmailDuSite {
  email?: string;
  site: string;
}

function fusionnerListes(
  sirene: EntrepriseSirene | undefined,
  rge: EntrepriseRge | undefined,
): EntrepriseListe | null {
  if (!sirene) return null;
  if (!rge) return sirene;
  const geo = sirene.geo ?? rge.geo;
  return {
    ...sirene,
    ...(geo ? { geo } : {}),
    ...(rge.telephone ? { telephone: rge.telephone } : {}),
    ...(rge.email ? { email: rge.email } : {}),
    ...(rge.siteWeb ? { siteWeb: rge.siteWeb } : {}),
    metiers: [...new Set([...rge.metiers, ...sirene.metiers])],
    metierPrincipal: rge.metierPrincipal,
    sources: ['sirene', 'rge'],
    rge: rge.rge,
    contact: rge.contact,
  };
}
