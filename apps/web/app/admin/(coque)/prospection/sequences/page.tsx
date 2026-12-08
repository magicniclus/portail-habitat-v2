import { ETAPES_PROSPECTION } from '@ph/core/prospection';
import { appAdmin } from '@ph/firebase/admin';
import { lireConfigProspection } from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import type { Metadata } from 'next';
import { EditeurSequence } from '@/features/adminProspection/EditeurSequence';
import {
  CLASSES_PAGE_PROSPECTION,
  EnteteProspection,
} from '@/features/adminProspection/EnteteProspection';
import { pageAdmin } from '@/server/sessionAdmin';
import { tousLesMetiers } from '@/server/metiers';

export const metadata: Metadata = { title: 'Séquence · Prospection' };

export default async function PageSequenceProspection() {
  const s = await pageAdmin('/admin/prospection/sequences', 'prospection');
  const config = await lireConfigProspection(getFirestore(appAdmin()));
  const peut = (p: string) => (s.permissions as readonly string[]).includes(p);
  return (
    <main className={CLASSES_PAGE_PROSPECTION}>
      <EnteteProspection actif="/admin/prospection/sequences" />
      <EditeurSequence
        initiale={config.sequence ?? ETAPES_PROSPECTION}
        cibleInitiale={config.cible}
        metiers={tousLesMetiers()}
        peutConfigurer={peut('conversion.configurer')}
      />
    </main>
  );
}
