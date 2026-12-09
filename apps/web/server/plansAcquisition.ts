import 'server-only';
import { flagActif } from './flags';

/**
 * Pages d'acquisition : les blocs qui mettent Plans en avant ne s'affichent que si la page publique
 * et l'essai sont ouverts (flags `dessin` et `dessinPublic`), pour ne jamais mener à une 404.
 */
export async function plansPublicsOuverts(): Promise<boolean> {
  return (await flagActif('dessin')) && (await flagActif('dessinPublic'));
}

/**
 * Pages artisans (/pro et landings) : bloc Plans toujours affiché depuis le 09/12/2026, outil
 * allumé en production (demande du propriétaire). Ce bloc ne mène qu'au formulaire d'inscription :
 * il ne dépend plus de la lecture du flag, qui échouait sur les pages publiques en cache (ISR).
 */
export function plansProOuverts(): Promise<boolean> {
  return Promise.resolve(true);
}
