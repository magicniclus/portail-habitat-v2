'use client';

import { LANDING_PROJETS as L } from '@ph/core/projets';
import { cn, Modal } from '@ph/ui';
import { BellRingingIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { FormulaireInscription } from '@/features/pro/FormulaireInscription';
import type { ChantierMetier, GroupeMetiers } from '@/features/pro/metiers';

/**
 * « Aucun chantier pour vous ? » (12/12/2026) : sous la carte des outils sur ordinateur (`carte`),
 * ou en petit bouton fixe au-dessus de « Qui sommes-nous ? » sur téléphone (`bouton`). Les deux
 * ouvrent une fenêtre avec le formulaire d'inscription aux nouveaux projets du secteur.
 */
export function AlertesProjets({
  groupes,
  chantiers,
  forme,
}: {
  groupes: GroupeMetiers[];
  chantiers: ChantierMetier[];
  forme: 'carte' | 'bouton';
}) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      {forme === 'carte' ? (
        <button
          type="button"
          onClick={() => setOuvert(true)}
          data-alertes-carte
          className="grid w-full cursor-pointer gap-1 rounded-[18px] border border-accent-300 bg-accent-100 p-4 text-left text-texte shadow-sm transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="flex items-center gap-2 text-[16px] font-bold">
            <BellRingingIcon
              size={20}
              weight="bold"
              aria-hidden="true"
              className="text-accent-700"
            />
            Aucun chantier pour vous ?
          </span>
          <span className="text-[14px] leading-[20px] text-neutre-800">
            Recevez gratuitement les nouvelles demandes de votre secteur, par email.
          </span>
          <span className="mt-1.5 inline-flex min-h-11 items-center justify-center rounded-control bg-accent-action px-4 text-[14px] font-bold text-blanc">
            Recevoir les demandes
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOuvert(true)}
          data-alertes-bouton
          className={cn(
            'fixed right-4 bottom-[calc(max(16px,env(safe-area-inset-bottom))+56px)] z-30 lg:hidden',
            'inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-pill border border-blanc/20 bg-nuit py-2 pr-4 pl-3 text-[13px] font-bold text-blanc shadow-lg',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          )}
        >
          <BellRingingIcon size={16} weight="bold" aria-hidden="true" />
          Recevoir les demandes
        </button>
      )}
      <Modal
        open={ouvert}
        onOpenChange={setOuvert}
        titre="Aucun chantier pour vous ?"
        description="Recevez gratuitement par email chaque nouveau projet de votre secteur et de votre métier, dès sa publication."
      >
        <FormulaireInscription
          groupes={groupes}
          chantiers={chantiers}
          demandesMois={null}
          titre="Recevoir les nouveaux projets"
          cta={L.alertes.cta}
          source="projets"
          nu
        />
      </Modal>
    </>
  );
}
