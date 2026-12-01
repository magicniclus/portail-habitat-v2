import { peut } from '@ph/core/equipe';
import { formatEuros } from '@ph/core/format';
import { cheminProjet } from '@ph/core/projets';
import { lireProjetsConfies } from '@ph/firebase/projets';
import { Badge, Banner } from '@ph/ui';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ChoisirPartenaire } from '@/features/projetsPro/ChoisirPartenaire';
import { routes } from '@/lib/routes';
import { flagActif } from '@/server/flags';
import { dbProjets } from '@/server/projets';
import { sessionPro } from '@/server/sessionPro';

export const metadata: Metadata = { title: 'Mes projets confiés', robots: { index: false } };

type Params = Promise<Record<string, string | undefined>>;

const ETAT = {
  brouillon: ['En relecture par notre équipe', 'info'],
  ouvert: ['Publié : recherche de partenaires', 'accent'],
  cloture: ['Clôturé', 'neutre'],
} as const;
const lien = 'inline-flex min-h-11 items-center rounded-control px-5 font-semibold no-underline';

/**
 * Espace pro › Projets confiés (PROJETS §7) : ses projets, les réponses que l'équipe lui présente
 * (jamais les autres) et le choix du partenaire. Gratuit pour lui ; 5 % pour le partenaire retenu.
 */
export default async function ProjetsConfies({ searchParams }: { searchParams: Params }) {
  if (!(await flagActif('projetsGratuits'))) notFound();
  const s = await sessionPro(`${routes.proProjets}/confies`);
  const active = s.espace.active;
  if (!active || !peut(active.membre, 'demandes.repondre')) redirect(routes.proTableauDeBord);
  const confie = (await searchParams).confie;
  const projets = await lireProjetsConfies(dbProjets(), active.artisanId);
  return (
    <main className="grid gap-6 px-[clamp(16px,3vw,32px)] pt-[clamp(20px,3vw,32px)] pb-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 mb-1.5 text-[clamp(26px,3vw,34px)] leading-[1.1]">
            Mes projets confiés
          </h1>
          <p className="m-0 max-w-[70ch] text-base text-neutre-800">
            Un projet hors de votre métier ? Confiez-le : nous sélectionnons des entreprises
            partenaires, vous choisissez. Gratuit pour vous ; seul le partenaire retenu verse 5 %.
          </p>
        </div>
        <Link
          href={`${routes.proProjets}/confier` as Route}
          className={`${lien} bg-accent-action text-blanc hover:bg-accent-700`}
        >
          Confier un projet
        </Link>
      </div>
      {confie ? (
        <Banner tone="succes">
          Projet n°{confie} reçu. Notre équipe le relit, le publie puis vous présente les
          entreprises qui conviennent : vous serez prévenu par email.
        </Banner>
      ) : null}
      {!projets.length ? (
        <p className="m-0 text-neutre-800">Vous n’avez encore confié aucun projet.</p>
      ) : null}
      <ul className="m-0 grid list-none gap-4 p-0">
        {projets.map(({ projet: p, reponses }) => (
          <li key={p.id} className="grid gap-3 rounded-[14px] border border-trait bg-blanc p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>
                Projet n°{p.numero} · {p.titre}
              </strong>
              <Badge tone={ETAT[p.statut][1]}>
                {reponses.some((r) => r.statut === 'retenue')
                  ? 'Partenaire choisi'
                  : ETAT[p.statut][0]}
              </Badge>
            </div>
            <p className="m-0 text-sm text-neutre-800">
              {p.ville} ({p.codePostal}) ·{' '}
              {p.statut !== 'brouillon' ? (
                <Link href={cheminProjet(p.numero) as Route} className="text-accent-700">
                  voir la page publique
                </Link>
              ) : (
                'pas encore publié'
              )}
            </p>
            {p.statut === 'ouvert' && !reponses.length ? (
              <p className="m-0 text-[15px]">
                Nous étudions les réponses des entreprises : celles qui conviennent vous seront
                présentées ici.
              </p>
            ) : null}
            {reponses.length ? (
              <ul aria-label="Entreprises proposées" className="m-0 grid list-none gap-2 p-0">
                {reponses.map((r) => (
                  <li
                    key={r.artisanId}
                    className="grid gap-2 rounded-[12px] border border-trait bg-neutre-50 p-3"
                  >
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <strong>{r.nomEntreprise}</strong>
                      <span className="text-sm font-semibold">
                        {formatEuros(r.montantHtCentimes, { suffixe: 'HT' })}
                      </span>
                    </span>
                    {r.message ? (
                      <p className="m-0 text-sm whitespace-pre-line">{r.message}</p>
                    ) : null}
                    <span className="flex flex-wrap items-center gap-3">
                      <a
                        href={`/api/pro/projets/confies/${p.id}/${r.artisanId}/pdf`}
                        className="font-semibold text-accent-700"
                      >
                        Télécharger son devis (PDF)
                      </a>
                      {r.statut === 'transmise' && !reponses.some((x) => x.statut === 'retenue') ? (
                        <ChoisirPartenaire
                          projetId={p.id}
                          artisanId={r.artisanId}
                          nom={r.nomEntreprise}
                        />
                      ) : null}
                      {r.statut === 'retenue' ? (
                        <Badge tone="succes">Votre partenaire</Badge>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </main>
  );
}
