import { contenuLanding, preuveHeroPro } from '@ph/core/landings';
import type { Metadata } from 'next';
import { chiffresVitrine } from '@/features/accueil/vitrine';
import { Traceur } from '@/features/comportement/Traceur';
import { BarreMobile } from '@/features/landings/BarreMobile';
import { Zone } from '@/features/comportement/Zone';
import { AvisDefilants } from '@/features/landings/AvisDefilants';
import { ETAPES_PRO, FAQ_PRO } from '@/features/pro/contenu';
import { CommentCaMarche } from '@/features/landings/CommentCaMarche';
import { FormulaireInscription } from '@/features/pro/FormulaireInscription';
import { BandeauMetier } from '@/features/pro/BandeauMetier';
import { chantiersParMetier, groupesMetiers } from '@/features/pro/metiers';
import { enTetePro, piedPro } from '@/features/pro/navigation';
import { AccrochePro, DetailsPro } from '@/features/pro/HeroPro';
import { VSL_CHANTIERS_COMPLET } from '@/features/landings/videosOutils';
import { VslPro } from '@/features/pro/VslPro';
import { ApplicationPro } from '@/features/pro/SectionApplication';
import { conteneurPro, EspaceArtisan, FaqPro } from '@/features/pro/Sections';
import { FilDemandes } from '@/features/pro/FilDemandes';
import { CalculPro } from '@/features/pro/CalculPro';
import { FichePro } from '@/features/pro/FichePro';
import { PlansPro } from '@/features/pro/PlansPro';
import { AppelFinal } from '@/features/landings/AppelFinal';
import { EnTetePublic } from '@/features/vitrine/EnTetePublic';
import { JsonLd } from '@/features/vitrine/JsonLd';
import { PiedPublic } from '@/features/vitrine/PiedPublic';
import { faqPage } from '@/features/vitrine/seo';
import { styleSerifTitres } from '@/features/vitrine/serifTitres';
import { preuvesMarketingActives } from '@/server/flags';
import { lirePreuveSociale, lireStatsPublic } from '@/server/vitrine';

// 5 min : les flags (admin) et les chiffres suivent vite, même juste après un déploiement.
// Coût (20/12/2026) : chaque mise à jour de la copie en cache est facturée ; une fois par mois.
// Fiche publiée, avis validé et interrupteurs de l'admin la rafraîchissent tout de suite.
export const revalidate = 2_592_000;

export const metadata: Metadata = {
  title: {
    absolute: 'Artisans : recevez les demandes de travaux de votre secteur · Portail Travaux Pro',
  },
  description:
    'Inscription gratuite, 0 % de commission : jusqu’à 10 demandes gratuites et exclusives par mois depuis votre fiche, et tous les outils pour gérer vos chantiers offerts.',
  alternates: { canonical: '/pro' },
};

export default async function AcquisitionArtisans() {
  const [stats, preuveSociale, preuves] = await Promise.all([
    lireStatsPublic(),
    lirePreuveSociale(),
    preuvesMarketingActives(),
  ]);
  // Avis de la maquette (fictifs) : en démonstration (dev, aperçus) ; en production, seulement avec le flag.
  const avis = contenuLanding('chantiers', { preuves }).avis;
  const chiffres = chiffresVitrine(stats);
  const groupes = groupesMetiers();
  return (
    <>
      <JsonLd donnees={faqPage(FAQ_PRO)} />
      <EnTetePublic {...enTetePro} />
      <main style={styleSerifTitres}>
        {/* Téléphone : titre, phrase, formulaire, puis le détail et la vidéo. Dès 900 px : texte et
            détail à gauche, formulaire collant à droite (disposition d'avant le 17/11/2026). */}
        <section
          data-ph-section="hero"
          className={`${conteneurPro} grid items-start gap-x-[clamp(28px,4vw,64px)] gap-y-3 pt-3 pb-[clamp(48px,6vw,80px)] max-md:pt-7 max-md:pb-16 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(320px,440px)] min-[900px]:grid-rows-[auto_auto_1fr] min-[900px]:gap-y-0 min-[900px]:pt-[clamp(24px,4vw,48px)]`}
        >
          <AccrochePro bandeau={<BandeauMetier groupes={groupes} />} />
          <div
            data-formulaire-landing
            className="max-md:[&>#inscription]:py-6 min-[900px]:sticky min-[900px]:top-24 min-[900px]:col-start-2 min-[900px]:row-span-3 min-[900px]:row-start-1"
          >
            <FormulaireInscription
              groupes={groupes}
              chantiers={chantiersParMetier()}
              demandesMois={chiffres?.demandes ?? null}
            />
          </div>
          <div className="min-[900px]:col-start-1 min-[900px]:row-start-2 min-[900px]:mb-9">
            <DetailsPro preuve={preuveHeroPro(preuveSociale)} />
          </div>
          {/* VSL affichée partout, à la demande du propriétaire (08/12/2026), y compris en production. */}
          <VslPro
            className="min-[900px]:col-start-1 min-[900px]:row-start-3"
            video={VSL_CHANTIERS_COMPLET}
          />
        </section>
        {/* Téléphone (08/12/2026) : haut de page, vidéo, étapes, outils, FAQ et appel final ;
            les autres sections restent sur ordinateur. */}
        <Zone id="exemples" className="max-md:hidden">
          <FilDemandes />
        </Zone>
        <Zone id="etapes">
          <CommentCaMarche
            etapes={ETAPES_PRO.map(({ titre, texte, ecran }) => ({ titre, texte, ecran }))}
          />
        </Zone>
        <Zone id="espace">
          <EspaceArtisan />
        </Zone>
        <Zone id="plans" className="max-md:hidden">
          <PlansPro />
        </Zone>
        <Zone id="fiche" className="max-md:hidden">
          <FichePro />
        </Zone>
        <Zone id="calcul" className="max-md:hidden">
          <CalculPro />
        </Zone>
        <Zone id="application" className="max-md:hidden">
          <ApplicationPro />
        </Zone>
        <Zone id="faq">
          <FaqPro />
        </Zone>
        <div className="max-md:hidden">
          <AvisDefilants avis={avis} />
        </div>
        <Zone id="appel-final">
          <AppelFinal
            titre="Des clients vous contactent gratuitement. Mais pas que."
            texte="Les particuliers vous envoient leurs demandes sans que vous payiez rien. Et tous les outils pour en faire des chantiers sont gratuits, eux aussi :"
            cta="Créer mon compte gratuit"
            outil="pro"
            rassurance="Sans engagement · Sans carte bancaire"
          />
        </Zone>
      </main>
      <Traceur page="acquisition-artisans" />
      <PiedPublic {...piedPro} variantLogo="pro" clair />
      {/* Place de la barre mobile fixe : le bas du pied de page reste visible. */}
      <div aria-hidden="true" className="h-[76px] md:hidden" />
      <BarreMobile libelle="Voir les demandes près de chez moi" />
    </>
  );
}
