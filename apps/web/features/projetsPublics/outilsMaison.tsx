import { cn } from '@ph/ui';
import styles from './maison.module.css';

/** Parties de la maison qu'un lot peut mettre en avant. */
export type PartieMaison =
  | 'electricite'
  | 'placo'
  | 'peinture'
  | 'sols'
  | 'couverture'
  | 'charpente'
  | 'maconnerie'
  | 'pac'
  | 'chauffage'
  | 'isolation'
  | 'solaire'
  | 'ventilation'
  | 'cuisine'
  | 'sdb'
  | 'plomberie'
  | 'menuiserie'
  | 'facade'
  | 'clim';

/** Classes d'animation du module CSS (noms connus : jamais `undefined`). */
export const anim = styles as Record<
  | 'nuage'
  | 'nuageLent'
  | 'soleil'
  | 'arbre'
  | 'fumee'
  | 'tourne'
  | 'chaleur'
  | 'lueur'
  | 'rouleau'
  | 'coulee'
  | 'reflet'
  | 'trace'
  | 'souffle'
  | 'repere'
  | 'retard1'
  | 'retard2',
  string
>;

/** Trait du décor et des parties hors projet. */
export const trait = 'stroke-neutre-400 [stroke-width:1.5] [stroke-linejoin:round]';

/**
 * Styles du dessin : une partie du projet passe en couleur d'accent (contour marqué), les autres
 * restent dans les tons neutres ; `anime` ne pose une animation que sur une partie du projet.
 */
export function outilsDessin(parties: Map<PartieMaison, number>) {
  const actif = (p: PartieMaison) => parties.has(p);
  const zone = (p: PartieMaison, base = 'fill-blanc') =>
    actif(p)
      ? 'fill-accent-100 stroke-accent [stroke-width:2.5] [stroke-linejoin:round]'
      : cn(base, trait);
  const plein = (p: PartieMaison, base = 'fill-neutre-300') =>
    actif(p) ? 'fill-accent stroke-accent-700 [stroke-width:1.5]' : cn(base, trait);
  const ligne = (p: PartieMaison) =>
    cn(actif(p) ? 'stroke-accent [stroke-width:2.5]' : trait, 'fill-none [stroke-linecap:round]');
  const anime = (p: PartieMaison, ...classes: string[]) => (actif(p) ? cn(...classes) : undefined);
  return { actif, zone, plein, ligne, anime };
}

export type OutilsDessin = ReturnType<typeof outilsDessin>;
