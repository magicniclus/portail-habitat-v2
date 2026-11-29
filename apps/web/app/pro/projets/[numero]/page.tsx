import { LANDING_PROJETS as L } from '@ph/core/projets';
import { Badge, cn } from '@ph/ui';
import { HandshakeIcon } from '@phosphor-icons/react/ssr';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { OutilsGratuits } from '@/features/landings/OutilsGratuits';
import { notFound } from 'next/navigation';
import { BarreMobile } from '@/features/landings/BarreMobile';
import { EnTeteLanding } from '@/features/landings/Sections';
import { bande, conteneur } from '@/features/landings/styles';
import { FormulaireInscription } from '@/features/pro/FormulaireInscription';
import { chantiersParMetier, groupesMetiers } from '@/features/pro/metiers';
import { piedPro } from '@/features/pro/navigation';
import { CommissionProjets, EtapesProjets } from '@/features/projetsPublics/SectionsProjets';
import { PiedPublic } from '@/features/vitrine/PiedPublic';
import { styleSerifTitres } from '@/features/vitrine/serifTitres';
import { flagActif } from '@/server/flags';
import { projetPublie } from '@/server/projets';

// Rendue à chaque visite : le flag du canal et les projets publiés (statut, nombre de
// propositions) sont toujours à jour ; une page en cache garderait un 404 après l'ouverture.
export const dynamic = 'force-dynamic';

type Params = Promise<{ numero: string }>;

const lire = async (numero: string) =>
  /^\d{4,7}$/.test(numero) ? projetPublie(Number(numero)) : null;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await lire((await params).numero);
  if (!p) return { title: 'Projet introuvable', robots: { index: false } };
  const v = p.vue;
  return {
    title: { absolute: `Projet n°${v.numero} : ${v.metier} à ${v.lieu} · Portail Travaux Pro` },
    description: `${v.titre}. Budget : ${v.budget}. ${v.delai}. Proposez votre devis gratuitement : 5 % seulement si le client signe.`,
    alternates: { canonical: v.lien },
    // Un projet clôturé reste visible (référence) mais sort des moteurs de recherche.
    robots: { index: v.ouvert, follow: true },
  };
}

/** Page d'un projet à chiffrer (D95, PRJ-02) : tout sauf le client, et le bouton pour proposer. */
export default async function PageProjet({ params }: { params: Params }) {
  if (!(await flagActif('projetsGratuits'))) notFound();
  const p = await lire((await params).numero);
  if (!p) notFound();
  const v = p.vue;
  const ligne = (l: string, x: string | null) =>
    x ? (
      <div className="grid gap-0.5 rounded-[12px] border border-trait bg-blanc px-4 py-3">
        <dt className="text-[13px] text-neutre-700">{l}</dt>
        <dd className="m-0 text-[17px] font-bold">{x}</dd>
      </div>
    ) : null;
  return (
    <>
      <EnTeteLanding bandeau={L.bandeau} />
      <main style={styleSerifTitres}>
        <section
          className={cn(
            conteneur,
            'grid items-start gap-x-[clamp(28px,4vw,60px)] gap-y-6 py-[clamp(16px,4vw,48px)] min-[900px]:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]',
          )}
        >
          <article className="grid gap-5">
            <Link
              href={'/pro/projets' as Route}
              className="text-[15px] font-semibold text-accent-700"
            >
              ← Tous les projets à chiffrer
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-bold tracking-wide text-neutre-700 uppercase">
                Projet n°{v.numero}
              </span>
              <Badge tone={v.ouvert ? 'succes' : 'neutre'}>{v.ouvert ? 'Ouvert' : 'Clôturé'}</Badge>
              {v.publie ? <span className="text-sm text-neutre-700">Publié {v.publie}</span> : null}
            </div>
            <div className="grid gap-1">
              <span className="font-semibold text-accent-700">{v.metier}</span>
              <h1 className="m-0 text-[clamp(26px,4vw,44px)] leading-[1.1]">{v.titre}</h1>
            </div>
            <dl className="m-0 grid gap-3 sm:grid-cols-2">
              {ligne('Secteur', v.lieu)}
              {ligne('Budget', v.budget)}
              {ligne('Délai', v.delai)}
              {ligne('Surface', v.surface)}
              {ligne('Autres travaux', v.metiersSecondaires.join(', ') || null)}
            </dl>
            <section className="grid gap-2">
              <h2 className="m-0 text-xl">Le projet</h2>
              <p className="m-0 text-[17px] leading-[28px] whitespace-pre-line">{v.description}</p>
            </section>
            {v.pointsCles.length ? (
              <section className="grid gap-2">
                <h2 className="m-0 text-xl">À savoir pour chiffrer</h2>
                <ul className="m-0 grid gap-1.5 pl-5 text-[16px]">
                  {v.pointsCles.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </section>
            ) : null}
            <p className="m-0 text-sm text-neutre-700">{v.origine}.</p>
            <p className="m-0 flex items-start gap-3 rounded-[14px] border border-accent-300 bg-accent-100 p-4 text-[15px] leading-[24px] font-semibold">
              <HandshakeIcon
                size={24}
                weight="bold"
                aria-hidden="true"
                className="flex-none text-accent-700"
              />
              {L.rendezVous}
            </p>
          </article>
          <div data-formulaire-landing className="grid gap-3 min-[900px]:sticky min-[900px]:top-24">
            {v.ouvert ? (
              <>
                <FormulaireInscription
                  groupes={groupesMetiers()}
                  chantiers={chantiersParMetier()}
                  demandesMois={null}
                  titre={`Proposer mon devis pour le projet n°${v.numero}`}
                  cta="Continuer : 3 minutes pour proposer"
                  source="projets"
                  projet={v.numero}
                />
                <p className="m-0 text-center text-sm text-neutre-800">
                  Déjà inscrit ?{' '}
                  <Link
                    href={`/pro/projets-a-chiffrer/${v.numero}` as Route}
                    className="font-semibold text-accent-700"
                  >
                    Proposer depuis mon espace
                  </Link>
                </p>
              </>
            ) : (
              <div className="grid gap-3 rounded-[16px] border border-trait bg-blanc p-5">
                <h2 className="m-0 text-xl">Ce projet est clôturé</h2>
                <p className="m-0 text-neutre-800">{L.alertes.texte}</p>
                <Link
                  href={'/pro/projets#alertes' as Route}
                  className="inline-flex min-h-12 items-center justify-center rounded-control bg-accent-action px-5 font-semibold text-blanc no-underline hover:bg-accent-700"
                >
                  {L.alertes.cta}
                </Link>
              </div>
            )}
          </div>
        </section>
        <EtapesProjets />
        <CommissionProjets />
        <OutilsGratuits
          outil="devis"
          eco={{
            titre: 'L’inscription est gratuite. Les outils aussi.',
            texte:
              'En vous inscrivant pour proposer votre devis, vous accédez gratuitement à tous ces outils. Touchez un outil pour le voir en vidéo.',
          }}
          badges={['Sans abonnement', 'Sans carte bancaire', 'Sans engagement']}
        />
        <div className={bande} />
      </main>
      <PiedPublic {...piedPro} variantLogo="pro" clair />
      <div aria-hidden="true" className="h-[76px] md:hidden" />
      {v.ouvert ? <BarreMobile libelle="Proposer mon devis" /> : null}
    </>
  );
}
