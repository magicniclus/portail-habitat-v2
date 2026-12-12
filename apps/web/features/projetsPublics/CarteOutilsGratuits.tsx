'use client';

import { OUTILS_INCLUS } from '@ph/core/landings';
import { PlayIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { Curseur2D3D } from '@/features/dessin/public/Curseur2D3D';
import { FenetreVideoOutil, type OutilFilme } from '@/features/landings/FenetreVideoOutil';
import { IconeLanding } from '@/features/landings/IconeLanding';
import { mesurerProjets } from './mesure';

const PLANS: OutilFilme = {
  id: 'plans',
  titre: 'Plans 2D et 3D',
  texte:
    'Le plan du logement en quelques minutes, la visite en 3D, le métré et un PDF à l’échelle.',
};

/** Outils montrés sous la 3D : tout sauf les demandes de chantiers (c'est la page elle-même). */
const OUTILS = OUTILS_INCLUS.filter((o) => o.id !== 'chantiers');

/**
 * Colonne de droite de la liste des projets, sur ordinateur seulement (12/12/2026) : rassurer, on
 * n'est pas un vendeur de contacts. L'outil 3D en vrai (curseur 2D / 3D, film sur demande), puis
 * les outils gratuits inclus avec le compte. Fixe au défilement. Rien n'est chargé avant le clic
 * sur la vidéo (images en chargement différé).
 */
export function CarteOutilsGratuits() {
  const [video, setVideo] = useState(false);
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
      <Curseur2D3D />
      <button
        type="button"
        onClick={() => {
          setVideo(true);
          mesurerProjets('projets_outil3d_video', {});
        }}
        className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control border border-trait bg-blanc px-4 text-[14px] font-semibold text-texte hover:bg-neutre-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <PlayIcon size={16} weight="fill" aria-hidden="true" />
        Voir l’outil 3D en vidéo
      </button>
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
      <FenetreVideoOutil
        outil={video ? PLANS : null}
        suivant={null}
        onFermer={() => setVideo(false)}
        onSuivant={() => setVideo(false)}
      />
    </aside>
  );
}
