import { appAdmin } from '@ph/firebase/admin';
import { lireTableauProspection } from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import type { Metadata } from 'next';
import {
  CLASSES_PAGE_PROSPECTION,
  EnteteProspection,
} from '@/features/adminProspection/EnteteProspection';
import { TableauProspection } from '@/features/adminProspection/TableauProspection';
import { maintenantServeur } from '@/server/adminLectures';
import { nomMetier } from '@/server/metiers';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Prospection' };

/** Prospection des entreprises du bâtiment : tableau de bord (objectif 4 000 artisans). */
export default async function PageProspection() {
  await pageAdmin('/admin/prospection', 'prospection');
  const tableau = await lireTableauProspection(getFirestore(appAdmin()), maintenantServeur());
  return (
    <main className={CLASSES_PAGE_PROSPECTION}>
      <EnteteProspection actif="/admin/prospection" />
      <TableauProspection t={tableau} nomMetier={nomMetier} />
    </main>
  );
}
