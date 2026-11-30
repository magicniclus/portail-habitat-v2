import { cn } from '@ph/ui';
import type { ReactNode } from 'react';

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
  | 'ventilation';

export const trait = 'stroke-neutre-400 [stroke-width:2]';
export const tourne =
  'motion-safe:animate-[spin_3s_linear_infinite] [transform-box:fill-box] origin-center';

/** Styles du dessin : une partie du projet passe en couleur d'accent, les autres restent grises. */
export function outilsDessin(parties: Map<PartieMaison, number>) {
  const actif = (p: PartieMaison) => parties.has(p);
  const zone = (p: PartieMaison, base = 'fill-blanc') =>
    cn(actif(p) ? 'fill-accent-100 stroke-accent [stroke-width:2.5]' : cn(base, trait));
  const ligne = (p: PartieMaison) =>
    cn(actif(p) ? 'stroke-accent [stroke-width:2.5]' : trait, 'fill-none');
  const groupe = (p: PartieMaison, contenu: ReactNode) => (
    <g className={cn('transition-opacity duration-500', actif(p) ? 'opacity-100' : 'opacity-60')}>
      {contenu}
    </g>
  );
  return { actif, zone, ligne, groupe };
}

export type OutilsDessin = ReturnType<typeof outilsDessin>;
