import 'server-only';

/**
 * Pages d'acquisition des particuliers (accueil, simulateur, annuaire…) : blocs Plans toujours
 * affichés depuis le 09/12/2026, `/dessin` et l'essai ouverts en production (flags `dessin` et
 * `dessinPublic` allumés par le propriétaire). Les pages en cache (ISR) construites sans pouvoir
 * lire les flags masquaient ces blocs ; les routes `/dessin` gardent leur propre contrôle.
 */
export function plansPublicsOuverts(): Promise<boolean> {
  return Promise.resolve(true);
}

/**
 * Pages artisans (/pro et landings) : bloc Plans toujours affiché depuis le 09/12/2026, outil
 * allumé en production (demande du propriétaire). Ce bloc ne mène qu'au formulaire d'inscription :
 * il ne dépend plus de la lecture du flag, qui échouait sur les pages publiques en cache (ISR).
 */
export function plansProOuverts(): Promise<boolean> {
  return Promise.resolve(true);
}
