import { peut } from '@ph/core/equipe';
import { LIBELLES_CANDIDATURE } from '@ph/core/projets';
import { Banner } from '@ph/ui';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { RappelProjet } from '@/features/inscription/RappelProjet';
import { BlocCandidature } from '@/features/projetsPro/BlocCandidature';
import { ValiderFiche } from '@/features/projetsPro/ValiderFiche';
import { routes } from '@/lib/routes';
import { maintenantServeur } from '@/server/adminLectures';
import { flagActif } from '@/server/flags';
import { lireProjetPourCandidater } from '@/server/projetsEspace';
import { sessionPro } from '@/server/sessionPro';

export const metadata: Metadata = {
  title: 'Me proposer pour ce chantier',
  robots: { index: false },
};

type Props = {
  params: Promise<{ numero: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
};

/**
 * Présenter sa fiche sur un projet (10/12/2026). Fin d'inscription (`?bienvenue=1`, D105) : la fiche
 * pré-remplie à valider (« Oui, présenter » ou « Modifier »), le projet gardé à côté.
 */
export default async function PagePresenter({ params, searchParams }: Props) {
  if (!(await flagActif('projetsGratuits'))) notFound();
  const { numero } = await params;
  if (!/^\d{4,7}$/.test(numero)) notFound();
  const s = await sessionPro(`${routes.proProjets}/${numero}`);
  const active = s.espace.active;
  if (!active || !peut(active.membre, 'demandes.repondre')) redirect(routes.proTableauDeBord);
  const maintenant = maintenantServeur();
  const d = await lireProjetPourCandidater(active.artisanId, Number(numero), maintenant);
  if (!d) notFound();
  const bienvenue = (await searchParams).bienvenue === '1';
  const { projet: v } = d;
  const carteProjet = (Titre: 'h1' | 'h2') => (
    <section className="grid gap-2 rounded-[16px] border border-trait bg-blanc p-5">
      <p className="m-0 text-[13px] font-bold tracking-wide text-neutre-700 uppercase">
        Projet n°{v.numero} · {v.lieu}
      </p>
      <Titre className="m-0 text-[clamp(22px,3vw,28px)] leading-[1.2]">{v.titre}</Titre>
      <p className="m-0 text-[15px]">
        Budget estimé <strong>{v.budget}</strong> · {v.delai}
      </p>
      <p className="m-0 text-[15px] whitespace-pre-line text-neutre-800">{v.description}</p>
      <Link href={v.lien as Route} className="text-[15px] font-semibold text-accent-700">
        Voir la page du projet
      </Link>
    </section>
  );
  // D105 : soumission (depuis Ma fiche) ou métier différent de ceux du projet → la fiche telle que
  // le client la verra et un seul bouton ; métier différent : le lot principal libre est proposé et
  // son métier ajouté à la fiche à la soumission.
  const lotAjout = d.lots.length ? undefined : v.lots.find((l) => !l.complet);
  const peutAjouter = peut(active.membre, 'fiche.modifier');
  if (!d.candidature && v.ouvert && (bienvenue || (lotAjout && peutAjouter)))
    return (
      <main className="grid max-w-[1080px] gap-5 px-[clamp(16px,3vw,32px)] pt-[clamp(20px,3vw,32px)] pb-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="lg:hidden">
          <RappelProjet projet={v} reste={`Budget estimé ${v.budget} · ${v.delai}`} />
        </div>
        <ValiderFiche
          projet={v}
          lots={lotAjout ? [lotAjout] : d.lots}
          fiche={d.fiche}
          {...(lotAjout ? { ajoutMetier: lotAjout.nom } : {})}
        />
        <aside className="hidden lg:sticky lg:top-6 lg:grid">{carteProjet('h2')}</aside>
      </main>
    );
  return (
    <main className="grid max-w-[720px] gap-5 px-[clamp(16px,3vw,32px)] pt-[clamp(20px,3vw,32px)] pb-12">
      <Link href={routes.proProjets} className="text-[15px] font-semibold text-accent-700">
        ← Projets près de chez moi
      </Link>
      {d.candidature ? (
        <Banner tone="succes">
          <strong>{LIBELLES_CANDIDATURE[d.candidature.statut]}</strong> sur ce projet.{' '}
          <Link href={`${routes.proProjets}#candidatures` as Route}>Voir mes candidatures</Link>
        </Banner>
      ) : v.ouvert && d.lots.length ? (
        <BlocCandidature
          projet={v}
          lots={d.lots}
          fiche={d.fiche}
          dernierMessage={d.dernierMessage}
          autres={d.autres}
          maintenant={maintenant}
        />
      ) : (
        <Banner tone="info">
          {!d.lots.length
            ? 'Votre métier ne correspond à aucun lot de ce projet.'
            : 'Les candidatures sont fermées pour ce projet.'}{' '}
          <Link href={routes.proProjets as Route}>Voir les projets ouverts</Link>
        </Banner>
      )}
      {carteProjet('h1')}
    </main>
  );
}
