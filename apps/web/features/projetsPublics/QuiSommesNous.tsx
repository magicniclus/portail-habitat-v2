'use client';

import { LANDING_PROJETS as L } from '@ph/core/projets';
import { Button, FermerFeuille, Modal } from '@ph/ui';
import { QuestionIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { AnimationPlans, ListeOutils } from './OutilsPlateforme';

/**
 * Téléphone et tablette (la carte de droite n'y tient pas, 12/12/2026) : bouton fixe en bas
 * « Qui sommes-nous ? » qui ouvre une feuille du bas : qui nous sommes, comment marchent les
 * chantiers en 4 étapes, l'outil 3D en action et les outils gratuits. On la ferme pour revenir
 * à la liste.
 */
export function QuiSommesNous() {
  const [ouvert, setOuvert] = useState(false);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOuvert(true)}
        data-qui-sommes-nous
        className="fixed right-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-30 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-pill border border-trait bg-blanc py-2 pr-4 pl-2.5 text-[14px] font-bold text-texte shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-nuit text-blanc">
          <QuestionIcon size={16} weight="bold" aria-hidden="true" />
        </span>
        Qui sommes-nous ?
      </button>
      <Modal
        open={ouvert}
        onOpenChange={setOuvert}
        titre="Qui sommes-nous ?"
        description="Portail Travaux met en relation les particuliers et les artisans, et donne aux artisans des outils gratuits pour leur entreprise."
        actions={
          <FermerFeuille asChild>
            <Button>Voir les chantiers</Button>
          </FermerFeuille>
        }
      >
        <div className="grid gap-4">
          <section className="grid gap-2">
            <h3 className="m-0 text-[15px] font-bold">Les chantiers, comment ça marche</h3>
            <ol className="m-0 grid list-none gap-2 p-0">
              {L.etapes.map((e, i) => (
                <li key={e.titre} className="grid grid-cols-[28px_minmax(0,1fr)] gap-2">
                  <span className="flex size-7 items-center justify-center rounded-full bg-neutre-100 text-[13px] font-bold">
                    {i + 1}
                  </span>
                  <span className="text-[14px] leading-[20px]">
                    <strong>{e.titre}.</strong> {e.texte}
                  </span>
                </li>
              ))}
            </ol>
          </section>
          <section className="grid gap-2">
            <h3 className="m-0 text-[15px] font-bold">Bien plus que des chantiers</h3>
            <p className="m-0 text-[14px] leading-[20px] text-neutre-800">
              Faites le plan de la maison du client et montrez-la-lui en 3D, depuis votre espace.
            </p>
            <AnimationPlans lire={ouvert} />
          </section>
          <ListeOutils />
        </div>
      </Modal>
    </div>
  );
}
