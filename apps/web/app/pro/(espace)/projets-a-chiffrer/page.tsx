import { peut } from '@ph/core/equipe';
import { Banner } from '@ph/ui';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { CarteProjet } from '@/features/projetsPublics/CarteProjet';
import { EnTeteProjetsPro } from '@/features/projetsPro/EnTeteProjetsPro';
import { ProgressionFiche } from '@/features/projetsPro/ProgressionFiche';
import { SuiviProposition } from '@/features/projetsPro/SuiviProposition';
import { routes } from '@/lib/routes';
import { maintenantServeur } from '@/server/adminLectures';
import { flagActif } from '@/server/flags';
import { lireEspaceProjets } from '@/server/projetsEspace';
import { sessionPro } from '@/server/sessionPro';

export const metadata: Metadata = { title: 'Projets publiés', robots: { index: false } };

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
  const liste = (id: string, titre: string, projets: typeof d.secteur) =>
    projets.length ? (
      <section id={id} className="grid scroll-mt-20 gap-3">
        <h2 className="m-0 text-xl">{titre}</h2>
        <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
          {projets.map((p) => (
            <li key={p.numero} className="grid">
              <CarteProjet
                p={{ ...p, lien: `${routes.proProjets}/${p.numero}` }}
                maintenant={maintenant}
              />
            </li>
          ))}
        </ul>
      </section>
    ) : null;
  return (
    <main className="grid gap-6 px-[clamp(16px,3vw,32px)] pt-[clamp(20px,3vw,32px)] pb-12">
      <EnTeteProjetsPro secteur={d.secteur.length} autres={d.autres.length} />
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
      ) : null}
      <ProgressionFiche conseils={d.fiche.conseils} />
      {liste('secteur', 'Dans votre secteur', d.secteur)}
      {liste('ailleurs', 'Ailleurs en France', d.autres)}
      {!d.secteur.length && !d.autres.length ? (
        <p className="m-0 text-neutre-800">
          Aucun nouveau projet pour l’instant. Vous recevrez chaque projet de votre secteur par
          email, dès sa publication.
        </p>
      ) : null}
    </main>
  );
}
