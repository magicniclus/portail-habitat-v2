'use client';

import { useEffect, useState } from 'react';
import { AnimationPlans, ListeOutils } from './OutilsPlateforme';

/**
 * Colonne de droite de la liste des projets, sur ordinateur seulement (12/12/2026) : rassurer, on
 * n'est pas un vendeur de contacts. L'outil 3D en action (animation muette en boucle), puis les
 * outils gratuits inclus avec le compte. Fixe au défilement. Sur téléphone : « Qui sommes-nous ? ».
 */
export function CarteOutilsGratuits() {
  const [grandEcran, setGrandEcran] = useState(false);
  useEffect(() => setGrandEcran(window.matchMedia('(min-width: 1024px)').matches), []);
  return (
    <aside
      aria-label="Les outils gratuits de Portail Travaux"
      data-carte-outils
      className="sticky top-6 grid gap-3 rounded-[18px] border border-trait bg-blanc p-4 shadow-sm"
    >
      <div className="grid gap-1">
        <span className="w-fit rounded-pill bg-succes-fond px-2.5 py-0.5 text-[12px] font-bold tracking-[0.04em] text-succes uppercase">
          Inclus gratuitement
        </span>
        <h2 className="m-0 text-[19px] leading-[1.25]">Bien plus que des chantiers</h2>
        <p className="m-0 text-[14px] leading-[20px] text-neutre-800">
          Faites le plan de la maison du client et montrez-la-lui en 3D, depuis votre espace.
        </p>
      </div>
      <AnimationPlans lire={grandEcran} />
      <ListeOutils />
    </aside>
  );
}
