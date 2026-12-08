import { appAdmin } from '@ph/firebase/admin';
import { lireTableauDomaines } from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import type { Metadata } from 'next';
import { DomainesEnvoi } from '@/features/adminProspection/DomainesEnvoi';
import {
  CLASSES_PAGE_PROSPECTION,
  EnteteProspection,
} from '@/features/adminProspection/EnteteProspection';
import { maintenantServeur } from '@/server/adminLectures';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Domaines d’envoi · Prospection' };

export default async function PageDomainesProspection() {
  const s = await pageAdmin('/admin/prospection/domaines', 'prospection');
  const lignes = await lireTableauDomaines(getFirestore(appAdmin()), maintenantServeur());
  const peut = (p: string) => (s.permissions as readonly string[]).includes(p);
  return (
    <main className={CLASSES_PAGE_PROSPECTION}>
      <EnteteProspection actif="/admin/prospection/domaines" />
      <DomainesEnvoi
        lignes={lignes}
        peutConfigurer={peut('conversion.configurer')}
        peutLancer={peut('prospection.lancer')}
        peutPiloter={peut('conversion.piloter')}
      />
    </main>
  );
}
