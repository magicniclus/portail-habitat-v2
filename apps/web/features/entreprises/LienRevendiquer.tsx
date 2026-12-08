'use client';

import { bouton } from '@ph/ui';
import Link from 'next/link';
import { routes } from '@/lib/routes';
import { CLE_SIREN_FICHE } from './sirenFiche';

/**
 * « C'est mon entreprise » : mène à l'inscription gratuite et retient le SIREN de la fiche (dans
 * l'onglet seulement), pour que l'étape « Votre entreprise » la retrouve sans rien retaper.
 */
export function LienRevendiquer({ siren, metier }: { siren: string; metier: string }) {
  return (
    <Link
      href={routes.proDepuisFiche(metier)}
      className={bouton({ variant: 'secondaire', pleineLargeur: true })}
      onClick={() => {
        try {
          sessionStorage.setItem(CLE_SIREN_FICHE, siren);
        } catch {
          // Stockage refusé (navigation privée) : l'artisan cherchera son entreprise à la main.
        }
      }}
    >
      C’est mon entreprise
    </Link>
  );
}
