import { peut } from '@ph/core/equipe';
import { Badge, Banner } from '@ph/ui';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { AccueilProjet } from '@/features/projetsPro/AccueilProjet';
import { FormulaireProposition } from '@/features/projetsPro/FormulaireProposition';
import { ConseilsFiche } from '@/features/projetsPro/SuiviProposition';
import { routes } from '@/lib/routes';
import { maintenantServeur } from '@/server/adminLectures';
import { flagActif } from '@/server/flags';
import { lireProjetPourProposer } from '@/server/projetsEspace';
import { sessionPro } from '@/server/sessionPro';

export const metadata: Metadata = { title: 'Proposer mon devis', robots: { index: false } };

type Props = {
  params: Promise<{ numero: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
};

/**
 * Proposer son devis sur un projet (D95, PRJ-04, PRJ-05, PRJ-08) : le projet, l'accueil après
 * l'inscription (logo facultatif), le formulaire, puis l'état et le client s'il est retenu.
 */
export default async function PageProposer({ params, searchParams }: Props) {
  if (!(await flagActif('projetsGratuits'))) notFound();
  const { numero } = await params;
  if (!/^\d{4,7}$/.test(numero)) notFound();
  const s = await sessionPro(`${routes.proProjets}/${numero}`);
  const active = s.espace.active;
  if (!active || !peut(active.membre, 'demandes.repondre')) redirect(routes.proTableauDeBord);
  const maintenant = maintenantServeur();
  const d = await lireProjetPourProposer(active.artisanId, Number(numero), maintenant);
  if (!d) notFound();
  const { projet: v, proposition: p } = d;
  const bienvenue = (await searchParams).bienvenue === '1';
  const peutProposer = v.ouvert && (!p || p.statut === 'envoyee') && p?.etat.etat !== 'non_retenue';
  const ligne = (l: string, x: string | null) =>
    x ? (
      <div className="grid gap-0.5">
        <dt className="text-[13px] text-neutre-700">{l}</dt>
        <dd className="m-0 font-semibold">{x}</dd>
      </div>
    ) : null;
  return (
    <main className="grid max-w-[880px] gap-6 px-[clamp(16px,3vw,32px)] pt-[clamp(20px,3vw,32px)] pb-12">
      <Link href={routes.proProjets} className="text-[15px] font-semibold text-accent-700">
        ← Projets à chiffrer
      </Link>
      {bienvenue ? (
        <AccueilProjet
          artisanId={active.artisanId}
          nom={d.fiche.nom}
          {...(d.fiche.logoUrl ? { logoUrl: d.fiche.logoUrl } : {})}
        />
      ) : null}
      <section className="grid gap-3 rounded-[16px] border border-trait bg-blanc p-5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-bold tracking-wide text-neutre-700 uppercase">
            Projet n°{v.numero}
          </span>
          <Badge tone={v.ouvert ? 'succes' : 'neutre'}>{v.ouvert ? 'Ouvert' : 'Clôturé'}</Badge>
        </span>
        <h1 className="m-0 text-[clamp(24px,3vw,32px)] leading-[1.15]">{v.titre}</h1>
        <dl className="m-0 grid gap-3 sm:grid-cols-3">
          {ligne('Travaux', v.metier)}
          {ligne('Secteur', v.lieu)}
          {ligne('Budget', v.budget)}
          {ligne('Délai', v.delai)}
          {ligne('Surface', v.surface)}
        </dl>
        <p className="m-0 whitespace-pre-line">{v.description}</p>
        {v.pointsCles.length ? (
          <ul className="m-0 grid gap-1 pl-5">
            {v.pointsCles.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        ) : null}
      </section>
      {p ? (
        <Banner tone={p.etat.etat === 'retenue' ? 'succes' : 'info'}>
          <strong>{p.etat.libelle}.</strong> {p.etat.message}
        </Banner>
      ) : null}
      {d.client ? (
        <section className="grid gap-2 rounded-[16px] border border-succes bg-succes-fond p-5">
          <h2 className="m-0 text-xl">Le client</h2>
          <dl className="m-0 grid gap-2 sm:grid-cols-2">
            {ligne('Nom', (d.client.nom as string | undefined) ?? null)}
            {ligne('Téléphone', (d.client.telephone as string | undefined) ?? null)}
            {ligne('Email', (d.client.email as string | undefined) ?? null)}
            {ligne('Adresse du chantier', (d.client.adresse as string | undefined) ?? null)}
          </dl>
          <p className="m-0 text-sm">
            À la signature, 5 % du montant HT signé sont dus, à verser au premier paiement du
            client.
          </p>
        </section>
      ) : null}
      {p?.etat.etat === 'non_retenue' ? <ConseilsFiche conseils={d.fiche.conseils} /> : null}
      {peutProposer ? (
        <section className="grid gap-3 rounded-[16px] border border-trait bg-blanc p-5">
          <h2 className="m-0 text-xl">{p ? 'Remplacer ma proposition' : 'Ma proposition'}</h2>
          <FormulaireProposition numero={v.numero} devis={d.devis} remplace={Boolean(p)} />
        </section>
      ) : !v.ouvert && !p ? (
        <Banner tone="info">
          Ce projet est clôturé.{' '}
          <Link href={routes.proProjets as Route}>Voir les autres projets</Link>
        </Banner>
      ) : null}
    </main>
  );
}
