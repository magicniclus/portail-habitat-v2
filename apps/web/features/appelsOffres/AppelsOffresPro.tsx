'use client';

import { EncartPremium } from '@/features/offres/EncartPremium';
import type { AppelsOffresPro as Donnees } from '@ph/firebase/matching';
import { Banner, bouton } from '@ph/ui';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import Link from 'next/link';
import { useState } from 'react';
import { routes } from '@/lib/routes';
import { CarteAppelOffresPro } from './CarteAppelOffresPro';
import { FeuilleDeblocage } from './FeuilleDeblocage';

/** Maquette « Appels d Offres » : bandeau Tout inclus, filtres par métier, cartes, déblocage. */
export function AppelsOffresPro({
  d,
  peutDebloquer,
  peutAcheterPack,
  paiementsOuverts,
  projetsOuverts = false,
}: {
  d: Donnees;
  peutDebloquer: boolean;
  peutAcheterPack: boolean;
  paiementsOuverts: boolean;
  /** Projets publiés ouverts (flag) : lien proposé quand aucune demande ne correspond. */
  projetsOuverts?: boolean;
}) {
  const [filtre, setFiltre] = useState('tous');
  const [ouvert, setOuvert] = useState<string | null>(null);
  const affichees = d.cartes.filter((c) => filtre === 'tous' || c.metier === filtre);
  const choisie = d.cartes.find((c) => c.id === ouvert);

  return (
    <div className="grid gap-5">
      {!d.premium && d.nbReserves > 0 ? (
        <EncartPremium
          formule="tout_inclus"
          titre="Avec Tout inclus, vous voyez ces chantiers 12 h avant les autres"
          cta="Voir Tout inclus"
          raison="L’accès anticipé aux demandes clients est inclus dans Tout inclus."
          icone="chantiers"
        >
          Sur les {d.cartes.length} demandes clients de votre zone, {d.nbReserves}{' '}
          {d.nbReserves > 1 ? 'sont encore réservés' : 'est encore réservé'} aux comptes Tout inclus
          : répondez avant que les places partent.
        </EncartPremium>
      ) : null}
      {!paiementsOuverts ? (
        <Banner tone="info">
          Le déblocage des demandes clients ouvre bientôt : vous pouvez déjà consulter les
          chantiers.
        </Banner>
      ) : null}
      {d.filtres.length > 2 ? (
        <div role="group" aria-label="Filtrer par métier" className="flex gap-2 overflow-x-auto">
          {d.filtres.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filtre === f.id}
              onClick={() => setFiltre(f.id)}
              className="min-h-11 flex-none cursor-pointer rounded-pill border border-trait bg-blanc px-4 text-sm font-semibold whitespace-nowrap aria-pressed:border-accent-action aria-pressed:bg-accent-action aria-pressed:text-blanc"
            >
              {f.label}
            </button>
          ))}
        </div>
      ) : null}
      {affichees.length ? (
        <p className="m-0 text-sm text-neutre-800" aria-live="polite">
          {affichees.length} chantier{affichees.length > 1 ? 's' : ''} affiché
          {affichees.length > 1 ? 's' : ''}
        </p>
      ) : null}
      {affichees.length ? (
        <ul aria-label="Demandes clients" className="m-0 grid list-none gap-3 p-0">
          {affichees.map((c) => (
            <CarteAppelOffresPro
              key={c.id}
              c={c}
              peutDebloquer={peutDebloquer && paiementsOuverts}
              ouvrir={() => setOuvert(c.id)}
            />
          ))}
        </ul>
      ) : (
        <section className="grid justify-items-center gap-3 rounded-[20px] border border-trait bg-blanc px-5 py-10 text-center shadow-sm">
          <span className="flex size-14 items-center justify-center rounded-full bg-accent-100 text-accent-700">
            <MagnifyingGlassIcon size={28} weight="bold" aria-hidden="true" />
          </span>
          <h2 className="m-0 text-[20px]">Rien qui vous corresponde pour l’instant</h2>
          <p className="m-0 max-w-[52ch] text-[15.5px] leading-[24px] text-neutre-800">
            Les nouvelles demandes arrivent chaque jour. Élargissez votre rayon d’intervention ou
            ajoutez des prestations à votre fiche pour en recevoir davantage : vous êtes prévenu par
            email dès qu’une demande vous correspond.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href={routes.proFiche} className={bouton()}>
              Élargir ma zone et mes prestations
            </Link>
            {projetsOuverts ? (
              <Link href={routes.proProjets} className={bouton({ variant: 'secondaire' })}>
                Voir les projets publiés
              </Link>
            ) : null}
          </div>
        </section>
      )}
      {choisie ? (
        <FeuilleDeblocage
          carte={choisie}
          premium={d.premium}
          portefeuille={d}
          peutAcheterPack={peutAcheterPack}
          fermer={() => setOuvert(null)}
        />
      ) : null}
    </div>
  );
}
