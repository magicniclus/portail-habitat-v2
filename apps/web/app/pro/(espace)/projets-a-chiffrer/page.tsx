import { peut } from '@ph/core/equipe';
import { Banner } from '@ph/ui';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { CarteProjet } from '@/features/projetsPublics/CarteProjet';
import { ConseilsFiche, SuiviProposition } from '@/features/projetsPro/SuiviProposition';
import { routes } from '@/lib/routes';
import { maintenantServeur } from '@/server/adminLectures';
import { flagActif } from '@/server/flags';
import { lireEspaceProjets } from '@/server/projetsEspace';
import { sessionPro } from '@/server/sessionPro';

export const metadata: Metadata = { title: 'Projets à chiffrer', robots: { index: false } };

type Params = Promise<Record<string, string | undefined>>;

/**
 * Espace pro › Projets à chiffrer (D95) : ses propositions et leur état (non retenue à J+7, avec
 * les conseils de fiche), puis les projets ouverts de son secteur et les autres.
 */
export default async function PageProjetsPro({ searchParams }: { searchParams: Params }) {
  if (!(await flagActif('projetsGratuits'))) notFound();
  const s = await sessionPro(routes.proProjets);
  const active = s.espace.active;
  if (!active || !peut(active.membre, 'demandes.repondre')) redirect(routes.proTableauDeBord);
  const envoye = (await searchParams).envoye;
  const maintenant = maintenantServeur();
  const d = await lireEspaceProjets(active.artisanId, maintenant);
  const liste = (titre: string, projets: typeof d.secteur) =>
    projets.length ? (
      <section className="grid gap-3">
        <h2 className="m-0 text-xl">{titre}</h2>
        <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
          {projets.map((p) => (
            <li key={p.numero} className="grid">
              <CarteProjet p={{ ...p, lien: `${routes.proProjets}/${p.numero}` }} />
            </li>
          ))}
        </ul>
      </section>
    ) : null;
  return (
    <main className="grid gap-6 px-[clamp(16px,3vw,32px)] pt-[clamp(20px,3vw,32px)] pb-12">
      <div>
        <h1 className="m-0 mb-1.5 text-[clamp(26px,3vw,34px)] leading-[1.1]">Projets à chiffrer</h1>
        <p className="m-0 max-w-[70ch] text-base text-neutre-800">
          Des projets publiés par notre équipe : proposer votre devis est gratuit. 5 % du montant HT
          seulement si le client signe, au premier versement.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-trait bg-accent-100 p-4">
        <p className="m-0 max-w-[60ch] text-[15px]">
          <strong>Un client vous demande des travaux hors de votre métier ?</strong> Confiez-nous le
          projet : nous vous proposons des partenaires, vous choisissez. Gratuit pour vous.
        </p>
        <span className="flex flex-wrap gap-2">
          <Link
            href={`${routes.proProjets}/confies` as Route}
            className="inline-flex min-h-11 items-center rounded-control border border-neutre-400 bg-blanc px-4 font-semibold text-texte no-underline"
          >
            Mes projets confiés
          </Link>
          <Link
            href={`${routes.proProjets}/confier` as Route}
            className="inline-flex min-h-11 items-center rounded-control bg-accent-action px-4 font-semibold text-blanc no-underline"
          >
            Confier un projet
          </Link>
        </span>
      </div>
      {envoye ? (
        <Banner tone="succes">
          Votre proposition pour le projet n°{envoye} est envoyée. Notre équipe l’étudie puis la
          présente au client.
        </Banner>
      ) : null}
      {d.propositions.length ? (
        <section className="grid gap-3">
          <h2 className="m-0 text-xl">Mes propositions</h2>
          <ul className="m-0 grid list-none gap-3 p-0">
            {d.propositions.map((p) => (
              <SuiviProposition
                key={p.projetId}
                p={p}
                conseils={d.fiche.conseils}
                maintenant={maintenant}
              />
            ))}
          </ul>
        </section>
      ) : (
        <ConseilsFiche conseils={d.fiche.conseils} />
      )}
      {liste('Dans votre secteur', d.secteur)}
      {liste('Ailleurs en France', d.autres)}
      {!d.secteur.length && !d.autres.length ? (
        <p className="m-0 text-neutre-800">
          Aucun nouveau projet pour l’instant. Vous recevrez chaque projet de votre secteur par
          email, dès sa publication.
        </p>
      ) : null}
    </main>
  );
}
