import { LIBELLES_MODELE_PROSPECTION } from '@ph/core/prospection';
import { appAdmin } from '@ph/firebase/admin';
import {
  lireModelesEmailProspection,
  lireStatsParModele,
  MODELES_MODIFIABLES,
} from '@ph/firebase/prospection';
import { Badge } from '@ph/ui';
import { getFirestore } from 'firebase-admin/firestore';
import type { Metadata } from 'next';
import type { Route } from 'next';
import Link from 'next/link';
import {
  CLASSES_PAGE_PROSPECTION,
  EnteteProspection,
} from '@/features/adminProspection/EnteteProspection';
import { StatsEmail } from '@/features/adminProspection/StatsEmail';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Emails · Prospection' };

export default async function PageEmailsProspection() {
  await pageAdmin('/admin/prospection/emails', 'prospection');
  const db = getFirestore(appAdmin());
  const [modifies, stats] = await Promise.all([
    lireModelesEmailProspection(db),
    lireStatsParModele(db),
  ]);
  return (
    <main className={CLASSES_PAGE_PROSPECTION}>
      <EnteteProspection actif="/admin/prospection/emails" />
      <ul className="m-0 grid list-none gap-2 p-0 lg:grid-cols-3">
        {MODELES_MODIFIABLES.map((nom) => (
          <li key={nom} className="grid gap-2 rounded-lg border border-neutre-300 bg-white p-4">
            <p className="m-0 font-semibold text-neutre-900">{LIBELLES_MODELE_PROSPECTION[nom]}</p>
            <p className="m-0">
              {modifies[nom] ? (
                <Badge tone="accent">Modifié</Badge>
              ) : (
                <Badge tone="neutre">Version d’origine</Badge>
              )}
            </p>
            <StatsEmail c={stats[nom]} b={stats[`${nom}:B`]} />
            <Link
              href={`/admin/prospection/emails/${nom}` as Route}
              className="text-sm font-semibold text-accent-700"
            >
              Modifier et prévisualiser
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
