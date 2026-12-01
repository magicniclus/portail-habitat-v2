import { LANDING_PROJETS as L } from '@ph/core/projets';
import { cn } from '@ph/ui';
import { CheckIcon } from '@phosphor-icons/react/ssr';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FaqLanding } from '@/features/landings/FaqLanding';
import { EnTeteLanding } from '@/features/landings/Sections';
import { bande, conteneur, titre2 } from '@/features/landings/styles';
import { FormulaireInscription } from '@/features/pro/FormulaireInscription';
import { chantiersParMetier, groupesMetiers } from '@/features/pro/metiers';
import { piedPro } from '@/features/pro/navigation';
import { CatalogueProjets } from '@/features/projetsPublics/CatalogueProjets';
import { JsonLd } from '@/features/vitrine/JsonLd';
import { PiedPublic } from '@/features/vitrine/PiedPublic';
import { faqPage } from '@/features/vitrine/seo';
import { styleSerifTitres } from '@/features/vitrine/serifTitres';
import { maintenantServeur } from '@/server/adminLectures';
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

/** Quadrillage de plan sur fond nuit (comme l'en-tête d'un projet). */
const FOND = {
  backgroundImage: [
    'radial-gradient(45% 80% at 100% 0%, color-mix(in srgb, var(--accent) 28%, transparent), transparent 70%)',
    'linear-gradient(color-mix(in srgb, var(--color-blanc) 6%, transparent) 1px, transparent 1px)',
    'linear-gradient(90deg, color-mix(in srgb, var(--color-blanc) 6%, transparent) 1px, transparent 1px)',
  ].join(', '),
  backgroundSize: 'auto, 32px 32px, 32px 32px',
};

const GARANTIES = [
  'Gratuit pour répondre',
  '5 % seulement si le client signe',
  'Votre devis présenté au client par notre équipe',
];

/**
 * Catalogue des projets à chiffrer (D95, PROJETS §3) : un seul objectif, choisir un projet. En-tête
 * court, filtres et projets tout de suite ; en bas, les alertes du secteur et la FAQ.
 */
export default async function PageProjets() {
  if (!(await flagActif('projetsGratuits'))) notFound();
  const { vues } = await projetsPublies();
  const ouverts = vues.filter((v) => v.ouvert).length;
  const maintenant = maintenantServeur();
  return (
    <>
      <JsonLd donnees={faqPage(L.faq)} />
      <EnTeteLanding bandeau={L.bandeau} />
      <main style={styleSerifTitres}>
        <section className="bg-nuit text-blanc" style={FOND}>
          <div className={cn(conteneur, 'grid gap-3 py-[clamp(24px,3.5vw,44px)]')}>
            <h1 className="m-0 text-[clamp(28px,3.6vw,44px)] leading-[1.08] tracking-[-0.02em] text-blanc">
              Projets de travaux <span className="accent-editorial">{L.h1b}</span>
            </h1>
            <p className="m-0 text-[17px] text-blanc/85">
              <strong className="text-blanc">
                {ouverts} projet{ouverts > 1 ? 's' : ''} ouvert{ouverts > 1 ? 's' : ''}
              </strong>{' '}
              en ce moment. Choisissez-en un et soumettez votre devis en 3 minutes.
            </p>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {GARANTIES.map((g) => (
                <li
                  key={g}
                  className="flex items-center gap-2 rounded-pill border border-blanc/20 bg-blanc/10 px-3.5 py-1.5 text-[14px] font-semibold"
                >
                  <CheckIcon
                    size={15}
                    weight="bold"
                    aria-hidden="true"
                    className="text-accent-300"
                  />
                  {g}
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section
          id="projets"
          aria-label="Les projets à chiffrer"
          className="py-[clamp(24px,3vw,40px)]"
        >
          <div className={conteneur}>
            <CatalogueProjets projets={vues} maintenant={maintenant} />
          </div>
        </section>
        <section id="alertes" className={cn(bande, 'bg-accent-100')}>
          <div
            className={cn(
              conteneur,
              'grid items-center gap-8 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(340px,0.9fr)]',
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
          <div className={cn(conteneur, 'max-w-[880px]')}>
            <h2 className={cn(titre2, 'mb-6')}>Les questions qu’on nous pose</h2>
            <FaqLanding faq={L.faq} />
          </div>
        </section>
      </main>
      <PiedPublic {...piedPro} variantLogo="pro" clair />
    </>
  );
}
