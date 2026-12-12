'use client';

import { consentementActuel } from '@/features/cookies/consentement';
import { pousserEvenement } from '@/lib/dataLayer';

/**
 * Mesure du parcours des projets (vue de la liste, clic sur un projet, page projet, bouton fixe,
 * formulaire, fiche créée, candidature). Rien ne part sans l'accord « mesure d'audience » du
 * bandeau cookies. La source (`utm_source` de l'URL : email, vidéo, Facebook…) est gardée pour la
 * session et jointe à chaque événement.
 */
const CLE_SOURCE = 'ph:projets:source';

function retenirSource(): string {
  try {
    const u = new URLSearchParams(location.search).get('utm_source')?.slice(0, 40);
    if (u) sessionStorage.setItem(CLE_SOURCE, u);
    return u ?? sessionStorage.getItem(CLE_SOURCE) ?? 'direct';
  } catch {
    return 'direct';
  }
}

export type EvenementProjets =
  | 'projets_liste_vue'
  | 'projets_carte_clic'
  | 'projet_vue'
  | 'projet_bouton_fixe_clic'
  | 'projet_formulaire_envoi'
  | 'projet_fiche_creee'
  | 'projets_outil3d_video'
  | 'projet_candidature';

export function mesurerProjets(
  event: EvenementProjets,
  donnees: Record<string, string | number> = {},
): void {
  try {
    if (!consentementActuel()?.audienceDetaillee) return;
  } catch {
    return;
  }
  pousserEvenement({ event, source: retenirSource(), ...donnees });
}
