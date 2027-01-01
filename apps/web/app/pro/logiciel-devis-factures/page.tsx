import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageLanding } from '@/features/landings/PageLanding';
import { flagActif } from '@/server/flags';

// 5 min : les flags (admin) et les chiffres suivent vite, même juste après un déploiement.
// Coût (20/12/2026) : chaque mise à jour de la copie en cache est facturée ; une fois par mois.
// Fiche publiée, avis validé et interrupteurs de l'admin la rafraîchissent tout de suite.
export const revalidate = 2_592_000;

export const metadata: Metadata = {
  title: { absolute: 'Logiciel de devis et factures gratuit pour artisans · Portail Travaux Pro' },
  description:
    'Devis et factures du bâtiment avec mentions obligatoires vérifiées, conformes à la facture électronique 2027 (Factur-X, plateforme agréée), signature en ligne. Gratuit, sans limite.',
  alternates: { canonical: '/pro/logiciel-devis-factures' },
};

/** Ouverte avec le module devis et factures (flag `landingDevis`, lot 11b). */
export default async function LandingDevis() {
  if (!(await flagActif('landingDevis'))) notFound();
  return <PageLanding outil="devis" />;
}
