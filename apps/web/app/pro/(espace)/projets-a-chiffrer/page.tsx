import { peut } from '@ph/core/equipe';
import type { VuePubliqueProjet } from '@ph/core/projets';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { CarteProjet } from '@/features/projetsPublics/CarteProjet';
import { MesCandidatures } from '@/features/projetsPro/MesCandidatures';
import { routes } from '@/lib/routes';
import { maintenantServeur } from '@/server/adminLectures';
import { flagActif } from '@/server/flags';
import { lireEspaceProjets } from '@/server/projetsEspace';
import { sessionPro } from '@/server/sessionPro';

export const metadata: Metadata = { title: 'Projets près de chez moi', robots: { index: false } };

/**
 * Espace pro › Projets près de chez moi (10/12/2026) : projets ouverts de son secteur (métiers et
 * zone de sa fiche), mêmes cartes que la page publique ; « Fiche présentée » quand c'est fait ;
 * puis ses candidatures.
 */
export default async function PageProjetsPro() {
  if (!(await flagActif('projetsGratuits'))) notFound();
  const s = await sessionPro(routes.proProjets);
  const active = s.espace.active;
  if (!active || !peut(active.membre, 'demandes.repondre')) redirect(routes.proTableauDeBord);
  const maintenant = maintenantServeur();
  const d = await lireEspaceProjets(active.artisanId, maintenant);
  const liste = (id: string, titre: string, projets: VuePubliqueProjet[]) =>
    projets.length ? (
      <section id={id} className="grid scroll-mt-20 gap-3">
        <h2 className="m-0 text-xl">{titre}</h2>
        <ul className="m-0 grid list-none auto-rows-fr gap-3 p-0 md:grid-cols-2 xl:grid-cols-3">
          {projets.map((p) => (
            <li key={p.numero} className="grid">
              {d.presentes.has(p.numero) ? (
                <div className="relative">
                  <CarteProjet
                    p={{ ...p, ouvert: false, lien: `${routes.proProjets}/${p.numero}` }}
                    maintenant={maintenant}
                  />
                  <span className="absolute right-3 bottom-3 rounded-pill bg-succes px-2.5 py-1 text-[13px] font-bold text-blanc">
                    Vous êtes proposé
                  </span>
                </div>
              ) : (
                <CarteProjet
                  p={{ ...p, lien: `${routes.proProjets}/${p.numero}` }}
                  maintenant={maintenant}
                />
              )}
            </li>
          ))}
        </ul>
      </section>
    ) : null;
  return (
    <main className="grid gap-6 px-[clamp(16px,3vw,32px)] pt-[clamp(20px,3vw,32px)] pb-12">
      <div className="grid gap-1">
        <h1 className="m-0 text-[clamp(24px,3vw,32px)]">Projets près de chez moi</h1>
        <p className="m-0 text-neutre-800">
          Proposez-vous gratuitement, 0 % de commission : le client reçoit votre fiche et vous
          appelle directement.
        </p>
      </div>
      {liste('secteur', 'Dans votre secteur', d.secteur)}
      {liste('ailleurs', 'Ailleurs en France', d.autres)}
      {!d.secteur.length && !d.autres.length ? (
        <p className="m-0 text-neutre-800">
          Aucun nouveau projet pour l’instant. Vous recevrez chaque projet de votre secteur par
          email, dès sa publication.
        </p>
      ) : null}
      <section id="candidatures" className="grid scroll-mt-20 gap-3">
        <h2 className="m-0 text-xl">Mes candidatures</h2>
        <MesCandidatures
          lignes={d.candidatures.map((c) => ({
            numero: c.projet.numero,
            titre: c.projet.titre,
            lieu: c.vue.lieu,
            lots: c.lots.map((l) => c.vue.lots.find((x) => x.id === l)?.nom ?? l),
            message: c.message,
            statut: c.statut,
            presenteeLe: c.presenteeLe,
            envoyee: c.envoyee,
            ouvert: c.vue.ouvert,
          }))}
        />
      </section>
    </main>
  );
}
