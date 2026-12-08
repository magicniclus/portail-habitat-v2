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
  sources: ('sirene' | 'rge' | 'site' | 'diagnostiqueurs')[];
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
  // Adresse relevée sur le site de l'entreprise ou dans un annuaire public : seulement si aucune
  // liste RGE n'en donne.
  if (!e || e.email || !site?.email) return e;
  return {
    ...e,
    email: site.email,
    ...(e.siteWeb || !site.site ? {} : { siteWeb: site.site }),
    ...(e.telephone || !site.telephone ? {} : { telephone: site.telephone }),
    sources: [...e.sources, site.source ?? 'site'],
    contact: 'a_verifier',
  };
}

/**
 * Contact trouvé hors des listes RGE : sur le site de l'entreprise (SIREN retrouvé dans ses
 * pages) ou dans l'annuaire public des diagnostiqueurs certifiés (rapproché par nom et code postal).
 */
export interface EmailDuSite {
  email?: string;
  site?: string;
  telephone?: string;
  source?: 'site' | 'diagnostiqueurs';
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
