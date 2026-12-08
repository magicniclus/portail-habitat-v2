import { appAdmin } from '@ph/firebase/admin';
import { lireReglagesProspection } from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import type { Metadata } from 'next';
import {
  CLASSES_PAGE_PROSPECTION,
  EnteteProspection,
} from '@/features/adminProspection/EnteteProspection';
import { ReglagesProspection } from '@/features/adminProspection/ReglagesProspection';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Réglages · Prospection' };

/** Interrupteur des envois, rythme et mise en ligne des fiches. */
export default async function PageReglagesProspection() {
  const s = await pageAdmin('/admin/prospection/reglages', 'prospection');
  const actuel = await lireReglagesProspection(getFirestore(appAdmin()));
  const peut = (p: string) => (s.permissions as readonly string[]).includes(p);
  return (
    <main className={CLASSES_PAGE_PROSPECTION}>
      <EnteteProspection actif="/admin/prospection/reglages" />
      <ReglagesProspection
        actuel={actuel}
        peutConfigurer={peut('conversion.configurer')}
        peutLancer={peut('prospection.lancer')}
        peutArreter={peut('conversion.piloter')}
      />
    </main>
  );
}
