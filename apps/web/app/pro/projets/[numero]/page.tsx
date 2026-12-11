import { LANDING_PROJETS as L, type VuePubliqueProjet } from '@ph/core/projets';
import { nomDepartement } from '@ph/core/geo';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BarreMobile } from '@/features/landings/BarreMobile';
import { EnTeteLanding } from '@/features/landings/Sections';
import { conteneur } from '@/features/landings/styles';
import { FormulaireInscription } from '@/features/pro/FormulaireInscription';
import { chantiersParMetier, groupesMetiers } from '@/features/pro/metiers';
import { piedPro } from '@/features/pro/navigation';
import { RappelFin } from '@/features/projetsPublics/CompteRebours';
import { HeroProjet } from '@/features/projetsPublics/HeroProjet';
import { ParcoursProjet } from '@/features/projetsPublics/ParcoursProjet';
import { ProjetsProches } from '@/features/projetsPublics/ProjetsProches';
import { SectionMaison } from '@/features/projetsPublics/SectionMaison';
import { SuiviProjet } from '@/features/projetsPublics/SuiviProjet';
import { PiedPublic } from '@/features/vitrine/PiedPublic';
import { styleSerifTitres } from '@/features/vitrine/serifTitres';
import { maintenantServeur } from '@/server/adminLectures';
import { flagActif } from '@/server/flags';
import { projetPublie, projetsPublies } from '@/server/projets';
import { peut } from '@ph/core/equipe';
import { BlocCandidature } from '@/features/projetsPro/BlocCandidature';
import { lireProjetPourCandidater } from '@/server/projetsEspace';
import { lireSessionPro } from '@/server/sessionPro';

// Rendue à chaque visite : statut, places restantes et échéance toujours à jour.
export const dynamic = 'force-dynamic';

type Params = Promise<{ numero: string }>;

const lire = async (numero: string) =>
  /^\d{4,7}$/.test(numero) ? projetPublie(Number(numero)) : null;

/** « Installation d'une pompe à chaleur · maison de 170 m² » → « Installation d'une pompe à chaleur ». */
const typeTravaux = (v: VuePubliqueProjet) => v.titre.split(' · ')[0] ?? v.titre;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await lire((await params).numero);
  if (!p) return { title: 'Projet introuvable', robots: { index: false } };
  const v = p.vue;
  const titre = `${typeTravaux(v)} à ${v.lieu} · projet à chiffrer | Portail Travaux`;
  return {
    title: { absolute: titre },
    description: `${titre}. Budget estimé : ${v.budget}. Proposez-vous gratuitement, 0 % de commission : le client reçoit votre fiche et vous appelle directement.`,
    alternates: { canonical: v.lien },
    // Fermé : la page reste en ligne (marquée « Fermé », liens vers les projets ouverts).
    robots: { index: v.ouvert, follow: true },
  };
}

type Candidater = NonNullable<Awaited<ReturnType<typeof lireProjetPourCandidater>>>;

/**
 * Bloc d'action : échéance, places du lot, formulaire ; artisan connecté : le bloc de candidature
 * (ou « Fiche présentée ») ; fermé ou complet : projets ouverts du département.
 */
function BlocAction({
  v,
  suffixe,
  connecte,
  maintenant,
}: {
  v: VuePubliqueProjet;
  suffixe: string;
  connecte: Candidater | null;
  maintenant: number;
}) {
  const principal = v.lots[0];
  if (connecte?.candidature)
    return (
      <p className="m-0 rounded-[16px] bg-blanc p-5 text-center text-[17px] font-bold text-texte">
        Vous êtes proposé pour ce chantier.{' '}
        <Link href={'/pro/projets-a-chiffrer#candidatures' as Route} className="text-accent-700">
          Mes candidatures
        </Link>
      </p>
    );
  if (!v.ouvert)
    return (
      <div className="grid gap-3 rounded-[16px] border border-trait bg-blanc p-5 text-texte shadow-sm">
        <h2 className="m-0 text-xl">Les candidatures sont fermées pour ce projet</h2>
        <Link
          href={`/pro/projets/departement/${v.departement}` as Route}
          className="inline-flex min-h-12 items-center justify-center rounded-control bg-accent-action px-5 font-semibold text-blanc no-underline hover:bg-accent-700"
        >
          Voir les projets ouverts en {nomDepartement(v.departement)}
        </Link>
      </div>
    );
  return (
    <>
      {v.fin ? <RappelFin fin={v.fin} /> : null}
      {connecte && connecte.lots.length ? (
        <BlocCandidature
          projet={v}
          lots={connecte.lots}
          fiche={connecte.fiche}
          dernierMessage={connecte.dernierMessage}
          autres={connecte.autres}
          maintenant={maintenant}
        />
      ) : null}
      {connecte && connecte.lots.length ? null : principal ? (
        <p className="m-0 text-center">
          <span
            data-compteur-lot
            aria-live="polite"
            className="inline-flex items-center rounded-pill bg-succes-fond px-2.5 py-0.5 text-[13px] font-semibold text-succes"
          >
            {principal.complet ? 'Ce lot est complet' : 'Gratuit'}
          </span>
        </p>
      ) : null}
      <div data-formulaire-landing hidden={Boolean(connecte?.lots.length)}>
        <FormulaireInscription
          key={suffixe}
          groupes={groupesMetiers()}
          chantiers={chantiersParMetier()}
          demandesMois={null}
          titre="Proposez-vous pour ce chantier"
          cta={L.ctaClient}
          rassurance={L.sousBouton}
          source="projets"
          projet={v.numero}
        />
      </div>
      <p className="m-0 text-center text-sm text-blanc/80">
        Déjà inscrit ?{' '}
        <Link
          href={`/pro/projets-a-chiffrer/${v.numero}` as Route}
          className="font-semibold text-blanc underline"
        >
          Présenter depuis mon espace
        </Link>
      </p>
    </>
  );
}

/** Page d'un projet (10/12/2026) : tout sauf le client, et le bouton pour présenter sa fiche. */
export default async function PageProjet({ params }: { params: Params }) {
  if (!(await flagActif('projetsGratuits'))) notFound();
  const p = await lire((await params).numero);
  if (!p) notFound();
  const v = p.vue;
  const autres = (await projetsPublies().catch(() => ({ vues: [] as VuePubliqueProjet[] }))).vues;
  const maintenant = maintenantServeur();
  // Artisan connecté (et autorisé à répondre) : le bloc de candidature remplace le formulaire.
  const session = await lireSessionPro().catch(() => null);
  const active = session?.espace.active;
  const connecte =
    active && peut(active.membre, 'demandes.repondre')
      ? await lireProjetPourCandidater(active.artisanId, v.numero, maintenant)
      : null;
  return (
    <>
      <EnTeteLanding bandeau={L.bandeau} />
      <main style={styleSerifTitres}>
        <SuiviProjet numero={v.numero} lots={v.lots} />
        <HeroProjet
          v={v}
          formulaire={
            <BlocAction v={v} suffixe="haut" connecte={connecte} maintenant={maintenant} />
          }
        />
        <SectionMaison v={v} />
        <ParcoursProjet v={v} />
        <section className="bg-nuit py-[clamp(28px,4vw,56px)] text-blanc">
          <div className={`${conteneur} mx-auto grid max-w-[520px] gap-3`}>
            <BlocAction v={v} suffixe="bas" connecte={connecte} maintenant={maintenant} />
          </div>
        </section>
        <ProjetsProches v={v} projets={autres} maintenant={maintenant} />
      </main>
      <PiedPublic {...piedPro} variantLogo="pro" clair />
      <div aria-hidden="true" className="h-[76px] md:hidden" />
      {v.ouvert ? <BarreMobile libelle="Me proposer · gratuit" projet={v.numero} /> : null}
    </>
  );
}
