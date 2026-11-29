import { LANDING_PROJETS as L } from '@ph/core/projets';
import { cn } from '@ph/ui';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BarreMobile } from '@/features/landings/BarreMobile';
import { FaqLanding } from '@/features/landings/FaqLanding';
import { EnTeteLanding, SousTitre } from '@/features/landings/Sections';
import { bande, coche, conteneur, titre2 } from '@/features/landings/styles';
import { FormulaireInscription } from '@/features/pro/FormulaireInscription';
import { chantiersParMetier, groupesMetiers } from '@/features/pro/metiers';
import { piedPro } from '@/features/pro/navigation';
import { ApercuProjets } from '@/features/projetsPublics/ApercuProjets';
import { ListeProjets } from '@/features/projetsPublics/ListeProjets';
import { CommissionProjets, EtapesProjets } from '@/features/projetsPublics/SectionsProjets';
import { JsonLd } from '@/features/vitrine/JsonLd';
import { PiedPublic } from '@/features/vitrine/PiedPublic';
import { faqPage } from '@/features/vitrine/seo';
import { styleSerifTitres } from '@/features/vitrine/serifTitres';
import { flagActif } from '@/server/flags';
import { projetsPublies } from '@/server/projets';

// Rendue à chaque visite : le flag du canal et les projets publiés (statut, nombre de
// propositions) sont toujours à jour ; une page en cache garderait un 404 après l'ouverture.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: L.titre },
  description: L.description,
  alternates: { canonical: '/pro/projets' },
};

/**
 * Landing des projets à chiffrer (D95, PROJETS §3) : projets publiés par l'équipe, gratuits pour
 * répondre, 5 % seulement à la signature ; l'objectif est l'inscription et une fiche complète.
 */
export default async function LandingProjets() {
  if (!(await flagActif('projetsGratuits'))) notFound();
  const { vues } = await projetsPublies();
  return (
    <>
      <JsonLd donnees={faqPage(L.faq)} />
      <EnTeteLanding bandeau={L.bandeau} />
      <main style={styleSerifTitres}>
        <section
          className={cn(
            conteneur,
            'grid items-center gap-x-[clamp(28px,4vw,60px)] gap-y-3 pt-[clamp(16px,4vw,56px)] pb-[clamp(20px,3vw,40px)] min-[900px]:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]',
          )}
        >
          <div className="grid gap-3">
            <p className="m-0 text-[14px] font-bold tracking-wide text-accent-700 uppercase">
              {L.surtitre}
            </p>
            <h1 className="m-0 max-w-[22ch] text-[clamp(28px,4.6vw,56px)] leading-[1.08]">
              {L.h1a} <span className="accent-editorial">{L.h1b}</span>
            </h1>
            <SousTitre texte={L.sousTitre} />
            <ul className="m-0 flex list-none flex-col gap-y-2.5 p-0 text-base leading-[22px] font-semibold">
              {L.points.map((p) => (
                <li key={p} className="flex items-center gap-2">
                  <span aria-hidden="true" className={coche}>
                    ✓
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <ApercuProjets
            projets={vues.filter((v) => v.ouvert).slice(0, 2)}
            total={vues.filter((v) => v.ouvert).length}
          />
        </section>
        <section id="projets" aria-labelledby="titre-projets" className={cn(bande, 'pt-4')}>
          <div className={conteneur}>
            <h2 id="titre-projets" className={titre2}>
              Les projets à chiffrer
            </h2>
            <ListeProjets projets={vues} />
          </div>
        </section>
        <EtapesProjets />
        <CommissionProjets />
        <section id="alertes" className={cn(bande, 'bg-accent-100')}>
          <div
            className={cn(
              conteneur,
              'grid items-start gap-8 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(340px,0.9fr)]',
            )}
          >
            <div>
              <h2 className={titre2}>{L.alertes.titre}</h2>
              <p className="m-0 max-w-[52ch] text-[17px] leading-[28px] text-neutre-800">
                {L.alertes.texte}
              </p>
            </div>
            <div data-formulaire-landing>
              <FormulaireInscription
                groupes={groupesMetiers()}
                chantiers={chantiersParMetier()}
                demandesMois={null}
                titre="Recevoir les nouveaux projets"
                cta={L.alertes.cta}
                source="projets"
              />
            </div>
          </div>
        </section>
        <section id="faq" className={bande}>
          <div className={conteneur}>
            <h2 className={cn(titre2, 'mb-6')}>Les questions qu’on nous pose</h2>
            <FaqLanding faq={L.faq} />
          </div>
        </section>
      </main>
      <PiedPublic {...piedPro} variantLogo="pro" clair />
      <div aria-hidden="true" className="h-[76px] md:hidden" />
      <BarreMobile libelle="M’inscrire gratuitement" />
    </>
  );
}
