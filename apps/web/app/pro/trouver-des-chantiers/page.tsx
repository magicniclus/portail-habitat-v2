import type { Metadata } from 'next';
import { PageLanding } from '@/features/landings/PageLanding';

// 5 min : les flags (admin) et les chiffres suivent vite, même juste après un déploiement.
// Coût (20/12/2026) : chaque mise à jour de la copie en cache est facturée ; une fois par mois.
// Fiche publiée, avis validé et interrupteurs de l'admin la rafraîchissent tout de suite.
export const revalidate = 2_592_000;

export const metadata: Metadata = {
  title: { absolute: 'Trouver des chantiers gratuitement · Portail Travaux Pro' },
  description:
    'Les demandes de travaux des particuliers de votre secteur, réservées aux membres du réseau. Inscription gratuite, 0 % de commission.',
  alternates: { canonical: '/pro/trouver-des-chantiers' },
};

export default function LandingChantiers() {
  return <PageLanding outil="chantiers" />;
}
