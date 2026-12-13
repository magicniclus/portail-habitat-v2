import { LANDING_PROJETS as L, type VuePubliqueProjet } from '@ph/core/projets';
import { cn } from '@ph/ui';
import { FaqLanding } from '@/features/landings/FaqLanding';
import { EnTeteLanding } from '@/features/landings/Sections';
import { bande, conteneur, titre2 } from '@/features/landings/styles';
import { FormulaireInscription } from '@/features/pro/FormulaireInscription';
import { chantiersParMetier, groupesMetiers } from '@/features/pro/metiers';
import { piedPro } from '@/features/pro/navigation';
import { JsonLd } from '@/features/vitrine/JsonLd';
import { PiedPublic } from '@/features/vitrine/PiedPublic';
import { faqPage } from '@/features/vitrine/seo';
import { styleSerifTitres } from '@/features/vitrine/serifTitres';
import { AlertesProjets } from './AlertesProjets';
import { CarteOutilsGratuits } from './CarteOutilsGratuits';
import { CatalogueProjets } from './CatalogueProjets';
import { QuiSommesNous } from './QuiSommesNous';

/** Quadrillage de plan sur fond nuit (comme l'en-tête d'un projet). */
const FOND = {
  backgroundImage: [
    'linear-gradient(color-mix(in srgb, var(--color-blanc) 6%, transparent) 1px, transparent 1px)',
    'linear-gradient(90deg, color-mix(in srgb, var(--color-blanc) 6%, transparent) 1px, transparent 1px)',
  ].join(', '),
  backgroundSize: '32px 32px, 32px 32px',
};

/**
 * Liste des projets (10/12/2026), France entière ou un département : en-tête très court pour que le
 * premier projet soit visible sans défiler sur un téléphone (390 × 844), puis les filtres et les
 * cartes compactes (à droite sur ordinateur : l'outil 3D et les outils gratuits) ; en bas, « Comment ça marche », les alertes et la FAQ.
 */
export function PageListeProjets({
  vues,
  maintenant,
  metier,
  dept,
  departementFixe,
  nomDepartement,
}: {
  vues: VuePubliqueProjet[];
  maintenant: number;
  metier?: string;
  dept?: string;
  departementFixe?: string;
  nomDepartement?: string;
}) {
  const ouverts = vues.filter((v) => v.ouvert).length;
  const groupes = groupesMetiers();
  const chantiers = chantiersParMetier();
  return (
    <>
      <JsonLd donnees={faqPage(L.faq)} />
      <EnTeteLanding bandeau={L.bandeau} />
      <main style={styleSerifTitres}>
        <section className="bg-nuit text-blanc" style={FOND}>
          <div className={cn(conteneur, 'grid gap-1.5 py-4 md:gap-2 md:py-8')}>
            <h1 className="m-0 text-[clamp(23px,3.4vw,40px)] leading-[1.1] tracking-[-0.02em] text-blanc">
              {L.h1a}{' '}
              <span className="accent-editorial">
                {nomDepartement ? `en ${nomDepartement}` : L.h1b}
              </span>
            </h1>
            <p className="m-0 text-[15px] leading-[21px] text-blanc/85 md:text-[17px]">
              <strong className="text-blanc">
                {ouverts} projet{ouverts > 1 ? 's' : ''} ouvert{ouverts > 1 ? 's' : ''}.
              </strong>{' '}
              Proposez-vous gratuitement : le client reçoit votre fiche et vous appelle directement.
            </p>
            <p className="m-0 text-[13px] font-semibold text-blanc/80 md:text-[14px]">
              {L.arguments}
            </p>
          </div>
        </section>
        <section id="projets" aria-label="Les projets" className="py-4 md:py-8">
          <div
            className={cn(
              conteneur,
              'lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-8',
            )}
          >
            <div className="min-w-0">
              <CatalogueProjets
                projets={vues}
                maintenant={maintenant}
                metierInitial={metier ?? ''}
                deptInitial={dept ?? ''}
                {...(departementFixe ? { departementFixe } : {})}
              />
              <details id="comment-ca-marche" className="mt-6 border-t border-trait pt-3">
                <summary className="flex min-h-11 cursor-pointer items-center text-[15px] font-semibold text-neutre-800">
                  Comment ça marche en 30 secondes
                </summary>
                <ol className="m-0 mt-2 grid list-none gap-3 p-0 md:grid-cols-4">
                  {L.etapes.map((e, i) => (
                    <li key={e.titre} className="grid content-start gap-1">
                      <strong className="text-[15px]">
                        {i + 1}. {e.titre}
                      </strong>
                      <span className="text-[14px] leading-[21px] text-neutre-800">{e.texte}</span>
                    </li>
                  ))}
                </ol>
              </details>
            </div>
            {/* Ordinateur seulement : l'outil 3D et les outils gratuits, fixes au défilement. */}
            <div className="hidden self-stretch lg:block">
              <div className="sticky top-6 grid gap-3">
                <CarteOutilsGratuits />
                <AlertesProjets groupes={groupes} chantiers={chantiers} forme="carte" />
              </div>
            </div>
          </div>
        </section>
        <section id="alertes" className={cn(bande, 'bg-nuit text-blanc')} style={FOND}>
          <div
            className={cn(
              conteneur,
              'grid items-center gap-8 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(340px,0.9fr)]',
            )}
          >
            <div>
              <h2 className={cn(titre2, 'text-blanc')}>{L.alertes.titre}</h2>
              <p className="m-0 max-w-[52ch] text-[17px] leading-[28px] text-blanc/85">
                {L.alertes.texte}
              </p>
            </div>
            <div data-formulaire-landing>
              <FormulaireInscription
                groupes={groupes}
                chantiers={chantiers}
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
            <FaqLanding faq={L.faq} large />
          </div>
        </section>
      </main>
      {/* Téléphone et tablette : la même chose dans une feuille du bas. */}
      <AlertesProjets groupes={groupes} chantiers={chantiers} forme="bouton" />
      <QuiSommesNous />
      <PiedPublic {...piedPro} variantLogo="pro" clair />
    </>
  );
}
