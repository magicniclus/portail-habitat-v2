import { lirePeriode } from '@ph/core/prospection';
import { appAdmin } from '@ph/firebase/admin';
import { lireJoursProspection, lireStatsParModele } from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import type { Metadata } from 'next';
import {
  CLASSES_PAGE_PROSPECTION,
  EnteteProspection,
} from '@/features/adminProspection/EnteteProspection';
import { RapportProspection } from '@/features/adminProspection/RapportProspection';
import { maintenantServeur } from '@/server/adminLectures';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Rapports · Prospection' };

export default async function PageRapportsProspection({
  searchParams,
}: {
  searchParams: Promise<{ jours?: string | string[] }>;
}) {
  await pageAdmin('/admin/prospection/rapports', 'prospection');
  const periode = lirePeriode((await searchParams).jours);
  const db = getFirestore(appAdmin());
  const [jours, parModele] = await Promise.all([
    lireJoursProspection(db, periode, maintenantServeur()),
    lireStatsParModele(db),
  ]);
  return (
    <main className={CLASSES_PAGE_PROSPECTION}>
      <EnteteProspection actif="/admin/prospection/rapports" />
      <RapportProspection jours={jours} periode={periode} parModele={parModele} />
    </main>
  );
}
