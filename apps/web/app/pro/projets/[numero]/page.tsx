import { LANDING_PROJETS as L } from '@ph/core/projets';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BarreMobile } from '@/features/landings/BarreMobile';
import { EnTeteLanding } from '@/features/landings/Sections';
import { AppelFinal } from '@/features/landings/AppelFinal';
import { FormulaireInscription } from '@/features/pro/FormulaireInscription';
import { chantiersParMetier, groupesMetiers } from '@/features/pro/metiers';
import { piedPro } from '@/features/pro/navigation';
import { RappelFin } from '@/features/projetsPublics/CompteRebours';
import { HeroProjet } from '@/features/projetsPublics/HeroProjet';
import { ParcoursProjet } from '@/features/projetsPublics/ParcoursProjet';
import { PlansParticuliers } from '@/features/projetsPublics/PlansParticuliers';
import { SectionMaison } from '@/features/projetsPublics/SectionMaison';
import { ProjetsProches } from '@/features/projetsPublics/ProjetsProches';
import { PiedPublic } from '@/features/vitrine/PiedPublic';
import { styleSerifTitres } from '@/features/vitrine/serifTitres';
import { flagActif } from '@/server/flags';
import { projetPublie, projetsPublies } from '@/server/projets';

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
    description: `${v.titre}. Budget : ${v.budget}. ${v.delai}. Soumettez votre devis au client gratuitement : 5 % seulement s’il signe.`,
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
  const autres = (await projetsPublies().catch(() => ({ vues: [] as (typeof v)[] }))).vues;
  const formulaire = v.ouvert ? (
    <>
      {v.fin ? <RappelFin fin={v.fin} /> : null}
      <FormulaireInscription
        groupes={groupesMetiers()}
        chantiers={chantiersParMetier()}
        demandesMois={null}
        titre={`Soumettez votre devis au client · projet n°${v.numero}`}
        cta="Soumettre mon devis au client"
        rassurance="Gratuit · 3 minutes · 5 % seulement si le client signe"
        source="projets"
        projet={v.numero}
      />
      <p className="m-0 text-center text-sm text-blanc/80">
        Déjà inscrit ?{' '}
        <Link
          href={`/pro/projets-a-chiffrer/${v.numero}` as Route}
          className="font-semibold text-blanc underline"
        >
          Soumettre depuis mon espace
        </Link>
      </p>
    </>
  ) : (
    <div className="grid gap-3 rounded-[16px] border border-trait bg-blanc p-5 shadow-sm">
      <h2 className="m-0 text-xl">Ce projet est clôturé</h2>
      <p className="m-0 text-neutre-800">{L.alertes.texte}</p>
      <Link
        href={'/pro/projets#alertes' as Route}
        className="inline-flex min-h-12 items-center justify-center rounded-control bg-accent-action px-5 font-semibold text-blanc no-underline hover:bg-accent-700"
      >
        {L.alertes.cta}
      </Link>
    </div>
  );
  return (
    <>
      <EnTeteLanding bandeau={L.bandeau} />
      <main style={styleSerifTitres}>
        <HeroProjet v={v} formulaire={formulaire} />
        <SectionMaison v={v} />
        <ParcoursProjet v={v} />
        <ProjetsProches v={v} projets={autres} />
        {v.ouvert ? (
          <AppelFinal
            outil="pro"
            titre="Soumettez votre devis. Les outils sont offerts."
            texte={`En créant votre espace pour répondre au projet n°${v.numero} à ${v.lieu}, vous accédez gratuitement à tous les outils Portail Travaux.`}
            cta="Soumettre mon devis au client"
          />
        ) : null}
        <PlansParticuliers />
      </main>
      <PiedPublic {...piedPro} variantLogo="pro" clair />
      <div aria-hidden="true" className="h-[76px] md:hidden" />
      {v.ouvert ? <BarreMobile libelle="Soumettre mon devis" /> : null}
    </>
  );
}
