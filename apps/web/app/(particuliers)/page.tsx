import type { Metadata } from 'next';
import { ApercuSimulateur } from '@/features/accueil/ApercuSimulateur';
import { Application } from '@/features/accueil/Application';
import { ArtisansVedette } from '@/features/accueil/ArtisansVedette';
import { Avis } from '@/features/accueil/Avis';
import { CommentCaMarche } from '@/features/accueil/CommentCaMarche';
import { Traceur } from '@/features/comportement/Traceur';
import { Zone } from '@/features/comportement/Zone';
import { FAQ_ACCUEIL } from '@/features/accueil/contenu';
import { AppelFinal, BandeauArtisan, FaqAccueil, Villes } from '@/features/accueil/FinDePage';
import { Hero } from '@/features/accueil/Hero';
import { SectionPlansAccueil } from '@/features/dessin/public/PromoPlans';
import { Inspirations } from '@/features/accueil/Inspirations';
import { Metiers } from '@/features/accueil/Metiers';
import {
  chiffresVitrine,
  choisirInspirations,
  choisirTemoignages,
} from '@/features/accueil/vitrine';
import { JsonLd } from '@/features/vitrine/JsonLd';
import { EnTeteParticuliers, PiedParticuliers } from '@/features/vitrine/CadreParticuliers';
import { faqPage, organisation } from '@/features/vitrine/seo';
import { lireArtisansVedette, lireAvisRecents, lireStatsPublic } from '@/server/vitrine';
import { styleSerifTitres } from '@/features/vitrine/serifTitres';

// Chiffres et avis régénérés toutes les heures (ISR) : stats/public n'est recalculé que la nuit.
// 5 min : les flags (admin) et les chiffres suivent vite, même juste après un déploiement.
// Coût (20/12/2026) : chaque mise à jour de la copie en cache est facturée ; une fois par mois.
// Fiche publiée, avis validé et interrupteurs de l'admin la rafraîchissent tout de suite.
export const revalidate = 2_592_000;

export const metadata: Metadata = {
  title: { absolute: 'Portail Travaux · Trouvez le bon artisan pour vos travaux' },
  description:
    "Estimez votre budget travaux en 2 minutes et recevez jusqu'à 3 devis d'artisans vérifiés près de chez vous. Gratuit et sans engagement.",
  alternates: { canonical: '/' },
};

export default async function Accueil() {
  const [stats, artisans, avis] = await Promise.all([
    lireStatsPublic(),
    lireArtisansVedette(),
    lireAvisRecents(),
  ]);
  const chiffres = chiffresVitrine(stats);
  return (
    <>
      <JsonLd donnees={organisation()} />
      <JsonLd donnees={faqPage(FAQ_ACCUEIL)} />
      <EnTeteParticuliers />
      <main style={styleSerifTitres}>
        <Zone id="hero">
          <Hero chiffres={chiffres} />
        </Zone>
        <Zone id="plans">
          <SectionPlansAccueil />
        </Zone>
        <Zone id="metiers">
          <Metiers />
        </Zone>
        <Zone id="comment-ca-marche">
          <CommentCaMarche />
        </Zone>
        <Zone id="simulateur">
          <ApercuSimulateur />
        </Zone>
        <Zone id="artisans">
          <ArtisansVedette fiches={artisans ?? []} />
        </Zone>
        <Zone id="avis">
          <Avis chiffres={chiffres} temoignages={choisirTemoignages(avis ?? [])} />
        </Zone>
        <Zone id="inspirations">
          <Inspirations liste={choisirInspirations(avis ?? [])} />
        </Zone>
        <Zone id="application">
          <Application />
        </Zone>
        <Zone id="villes">
          <Villes chiffres={chiffres} />
        </Zone>
        <Zone id="bandeau-artisan">
          <BandeauArtisan />
        </Zone>
        <Zone id="faq">
          <FaqAccueil />
        </Zone>
        <Zone id="appel-final">
          <AppelFinal />
        </Zone>
      </main>
      <Traceur page="accueil" />
      <PiedParticuliers />
    </>
  );
}
