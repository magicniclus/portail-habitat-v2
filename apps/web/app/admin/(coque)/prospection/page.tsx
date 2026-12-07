import { appAdmin } from '@ph/firebase/admin';
import { lireReglagesProspection } from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import type { Metadata } from 'next';
import { ReglagesProspection } from '@/features/adminProspection/ReglagesProspection';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Prospection' };

/** Prospection des entreprises du bâtiment : interrupteur des envois et mise en ligne des fiches. */
export default async function PageProspection() {
  const s = await pageAdmin('/admin/prospection', 'prospection');
  const actuel = await lireReglagesProspection(getFirestore(appAdmin()));
  const peut = (p: string) => (s.permissions as readonly string[]).includes(p);
  return (
    <main className="grid content-start gap-5 px-[clamp(16px,3vw,32px)] py-[clamp(20px,3vw,32px)]">
      <div>
        <h1 className="m-0 text-[clamp(26px,3vw,32px)]">Prospection</h1>
        <p className="m-0 text-sm text-neutre-800">
          Objectif : 4 000 artisans avec une fiche validée.
        </p>
      </div>
      <ReglagesProspection
        actuel={actuel}
        peutConfigurer={peut('conversion.configurer')}
        peutLancer={peut('prospection.lancer')}
        peutArreter={peut('conversion.piloter')}
      />
    </main>
  );
}
