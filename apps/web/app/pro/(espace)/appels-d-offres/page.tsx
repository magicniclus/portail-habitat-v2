import { peut } from '@ph/core/equipe';
import { lireAppelsOffresPro } from '@ph/firebase/matching';
import { MapPinIcon } from '@phosphor-icons/react/ssr';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AppelsOffresPro } from '@/features/appelsOffres/AppelsOffresPro';
import { BandeauPro } from '@/features/espacePro/BandeauPro';
import { routes } from '@/lib/routes';
import { servicesEspace } from '@/server/espace';
import { flagActif } from '@/server/flags';
import { sessionPro } from '@/server/sessionPro';

export const metadata: Metadata = {
  title: 'Demandes clients',
  robots: { index: false },
};

/** Maquette « Appels d Offres » : chantiers anonymisés de la zone, à débloquer (PRO-04 à 06). */
export default async function PageAppelsOffres() {
  const s = await sessionPro(routes.proAppelsOffres);
  const active = s.espace.active;
  if (!active || !peut(active.membre, 'demandes.repondre')) redirect(routes.proTableauDeBord);
  const [d, paiementsOuverts, projetsOuverts] = await Promise.all([
    lireAppelsOffresPro(servicesEspace().db, active.artisanId, Date.now),
    flagActif('appelsOffresPayants'),
    flagActif('projetsGratuits'),
  ]);
  const n = d.cartes.length;
  // « CARIGNAN-DE-BORDEAUX · 50 km » → « Carignan-de-Bordeaux · 50 km » (la ville seulement).
  const [ville = '', ...reste] = (d.zone ?? '').split(' · ');
  const zone = [
    ville.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (m) => m.toUpperCase()),
    ...reste,
  ].join(' · ');
  return (
    <main className="grid gap-5 px-[clamp(16px,3vw,32px)] pt-[clamp(20px,3vw,32px)] pb-12">
      <BandeauPro
        titre="Demandes clients"
        accroche={
          n ? (
            <>
              <span className="text-accent-300">
                {n} demande{n > 1 ? 's' : ''} ouverte{n > 1 ? 's' : ''}
              </span>{' '}
              {d.zone ? `autour de ${zone}` : 'dans votre zone'} : choisissez celles qui vous
              intéressent.
            </>
          ) : (
            `Aucune demande ouverte ${d.zone ? `autour de ${zone}` : 'dans votre zone'} pour l’instant.`
          )
        }
        garanties={[
          'Des particuliers de votre zone',
          'Trois artisans au plus par chantier',
          'Moins de concurrence, plus de chances de signer',
        ]}
        actions={
          <Link
            href={routes.proFiche}
            className="inline-flex min-h-11 items-center gap-2 rounded-control border border-blanc/40 px-4 font-semibold text-blanc no-underline hover:bg-blanc/10"
          >
            <MapPinIcon size={18} weight="bold" aria-hidden="true" />
            Modifier ma zone
          </Link>
        }
      />
      <AppelsOffresPro
        d={d}
        peutDebloquer={peut(active.membre, 'leads.debloquer')}
        peutAcheterPack={peut(active.membre, 'abonnement.gerer')}
        paiementsOuverts={paiementsOuverts}
        projetsOuverts={projetsOuverts}
      />
    </main>
  );
}
