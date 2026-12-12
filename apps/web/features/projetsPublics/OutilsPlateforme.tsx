'use client';

import { OUTILS_INCLUS } from '@ph/core/landings';
import { useEffect, useRef } from 'react';
import { IconeLanding } from '@/features/landings/IconeLanding';

/** Animation muette de l'outil Plans (plan, meubles, 3D, visite), extraite du film : 12 s, ~120 Ko. */
const BOUCLE = '/landing/videos/outils/plans-boucle';

/** Outils montrés sous la 3D : tout sauf les demandes de chantiers (c'est la page elle-même). */
const OUTILS = OUTILS_INCLUS.filter((o) => o.id !== 'chantiers');

/**
 * L'outil Plans en action, en boucle. Rien n'est chargé tant que `lire` est faux (carte cachée sur
 * téléphone, fenêtre fermée) ; jamais lue avec « mouvement réduit » (l'image fixe reste).
 */
export function AnimationPlans({ lire }: { lire: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v || !lire || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    v.play().catch(() => {});
    return () => v.pause();
  }, [lire]);
  return (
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
  );
}

/** « Et aussi, sans abonnement » : les outils inclus avec le compte, en deux colonnes. */
export function ListeOutils() {
  return (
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
  );
}
