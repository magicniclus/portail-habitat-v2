import { LIBELLES_MODELE_PROSPECTION } from '@ph/core/prospection';
import { appAdmin } from '@ph/firebase/admin';
import { lireModeleEmailProspection, MODELES_MODIFIABLES } from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import type { Route } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EditeurEmail } from '@/features/adminProspection/EditeurEmail';
import { MODELES_DE_DEPART } from '@/features/adminProspection/modelesDepart';
import {
  CLASSES_PAGE_PROSPECTION,
  EnteteProspection,
} from '@/features/adminProspection/EnteteProspection';
import { pageAdmin } from '@/server/sessionAdmin';

export default async function PageEmailProspection({
  params,
}: {
  params: Promise<{ nom: string }>;
}) {
  const { nom } = await params;
  if (!(MODELES_MODIFIABLES as readonly string[]).includes(nom)) notFound();
  const s = await pageAdmin(`/admin/prospection/emails/${nom}`, 'prospection');
  const enregistre = await lireModeleEmailProspection(getFirestore(appAdmin()), nom);
  const depart = MODELES_DE_DEPART[nom]!;
  return (
    <main className={CLASSES_PAGE_PROSPECTION}>
      <EnteteProspection actif="/admin/prospection/emails" />
      <p className="m-0 text-sm">
        <Link href={'/admin/prospection/emails' as Route} className="text-accent-700">
          ← Tous les emails
        </Link>{' '}
        · <strong>{LIBELLES_MODELE_PROSPECTION[nom]}</strong>
      </p>
      <EditeurEmail
        nom={nom}
        libelle={LIBELLES_MODELE_PROSPECTION[nom] ?? nom}
        initial={enregistre ?? depart}
        modifie={enregistre !== null}
        peutConfigurer={(s.permissions as readonly string[]).includes('conversion.configurer')}
      />
    </main>
  );
}
