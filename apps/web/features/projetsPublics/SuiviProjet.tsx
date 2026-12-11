'use client';

import { useEffect } from 'react';
import { mesurerProjets } from './mesure';

/**
 * Page projet : mesure de la visite, et lot du métier choisi dans le formulaire mis en avant plus
 * bas (`[data-lot]`), avec son compteur de fiches (`[data-compteur-lot]`). Rien n'est rendu.
 */
export function SuiviProjet({
  numero,
  lots,
}: {
  numero: number;
  lots: { id: string; presentees: number; limite: number; complet: boolean }[];
}) {
  useEffect(() => {
    mesurerProjets('projet_vue', { projet: numero });
    const choisir = (e: Event) => {
      const c = e.target;
      if (!(c instanceof HTMLSelectElement) || c.name !== 'metierPrincipal') return;
      const lot = lots.find((l) => l.id === c.value);
      document.querySelectorAll<HTMLElement>('[data-lot]').forEach((el) => {
        el.toggleAttribute('data-actif', Boolean(lot) && el.dataset.lot === lot!.id);
        if (lot && el.dataset.lot === lot.id) (el as HTMLDetailsElement).open = true;
      });
      if (!lot) return;
      document.querySelectorAll<HTMLElement>('[data-compteur-lot]').forEach((el) => {
        el.textContent = lot.complet
          ? 'Ce lot est complet'
          : `${lot.presentees} fiche${lot.presentees > 1 ? 's' : ''} présentée${lot.presentees > 1 ? 's' : ''} sur ${lot.limite}`;
      });
    };
    document.addEventListener('change', choisir);
    return () => document.removeEventListener('change', choisir);
  }, [numero, lots]);
  return null;
}
