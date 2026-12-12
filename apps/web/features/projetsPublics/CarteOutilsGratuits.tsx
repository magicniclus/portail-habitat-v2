'use client';

import { OUTILS_INCLUS } from '@ph/core/landings';
import { useEffect, useRef } from 'react';
import { IconeLanding } from '@/features/landings/IconeLanding';

/** Animation muette de l'outil Plans (plan, meubles, 3D, visite), extraite du film : 12 s, ~120 Ko. */
const BOUCLE = '/landing/videos/outils/plans-boucle';

/** Outils montrés sous la 3D : tout sauf les demandes de chantiers (c'est la page elle-même). */
const OUTILS = OUTILS_INCLUS.filter((o) => o.id !== 'chantiers');

/**
 * Colonne de droite de la liste des projets, sur ordinateur seulement (12/12/2026) : rassurer, on
 * n'est pas un vendeur de contacts. L'outil 3D en action (animation muette en boucle), puis les
 * outils gratuits inclus avec le compte. Fixe au défilement. L'animation ne se charge et ne démarre
 * que sur grand écran, et jamais avec « mouvement réduit » (l'image fixe reste).
 */
export function CarteOutilsGratuits() {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduit || !window.matchMedia('(min-width: 1024px)').matches) return;
    v.play().catch(() => {});
  }, []);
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
      <figure className="m-0 grid gap-1.5">
        <video
          ref={video}
          src={`${BOUCLE}.mp4`}
          poster={`${BOUCLE}.webp`}
          width={560}
          height={340}
          muted
          loop
          playsInline
          preload="none"
          aria-label="L’outil Plans en action : le plan se dessine, se meuble, puis passe en 3D et en visite"
          className="block aspect-[560/340] w-full rounded-[12px] border border-trait bg-neutre-100 object-cover shadow-sm"
        />
        <figcaption className="text-[12px] text-neutre-700">
          L’outil Plans, en vrai : du plan à la visite 3D.
        </figcaption>
      </figure>
      <div className="grid gap-2 border-t border-trait pt-2.5">
        <h3 className="m-0 text-[14px] font-bold">Et aussi, sans abonnement :</h3>
        <ul className="m-0 grid list-none grid-cols-2 gap-x-2 gap-y-1.5 p-0">
          {OUTILS.map((o) => (
            <li key={o.id} className="flex items-center gap-1.5 text-[13px] leading-[18px]">
              <span className="flex size-7 flex-none items-center justify-center rounded-[8px] bg-neutre-100 text-texte">
                <IconeLanding nom={o.icone} taille={16} />
              </span>
              <span className="font-semibold">{o.titre}</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
