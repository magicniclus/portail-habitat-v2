import { formatRelatif } from '@ph/core/format';
import type { VuePubliqueProjet } from '@ph/core/projets';
import type { PropositionEquipe } from '@ph/firebase/projets';
import { Badge } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { ActionsProjet } from './ActionsProjet';
import { PropositionAdmin } from './PropositionAdmin';

const LIBELLES = { brouillon: 'Brouillon', ouvert: 'Ouvert', cloture: 'Clôturé' } as const;

/** Fiche d'un projet dans l'admin (D95) : contenu public, client, propositions triées. */
export function FicheProjetAdmin({
  id,
  statut,
  dejaPublie,
  vue,
  client,
  propositions,
  peutGerer,
  voitClient,
  maintenant,
  confiePar,
}: {
  id: string;
  statut: 'brouillon' | 'ouvert' | 'cloture';
  dejaPublie: boolean;
  vue: VuePubliqueProjet;
  client: Record<string, unknown> | null;
  propositions: PropositionEquipe[];
  peutGerer: boolean;
  voitClient: boolean;
  maintenant: number;
  confiePar?: string | undefined;
}) {
  const ligne = (l: string, v: string | null | undefined) =>
    v ? (
      <div className="grid gap-0.5">
        <dt className="text-[13px] text-neutre-700">{l}</dt>
        <dd className="m-0 font-semibold">{v}</dd>
      </div>
    ) : null;
  return (
    <section aria-label={`Projet n°${vue.numero}`} className="grid content-start gap-5">
      <header className="grid gap-2">
        <span className="flex flex-wrap items-center gap-2">
          <Badge tone={statut === 'ouvert' ? 'succes' : 'neutre'}>{LIBELLES[statut]}</Badge>
          <span className="text-sm text-neutre-700">Projet n°{vue.numero}</span>
          {statut !== 'brouillon' ? (
            <Link href={vue.lien as Route} className="text-sm font-semibold text-accent-700">
              Voir la page publique
            </Link>
          ) : null}
        </span>
        <h2 className="m-0 text-2xl">{vue.titre}</h2>
        {peutGerer ? <ActionsProjet projetId={id} statut={statut} dejaPublie={dejaPublie} /> : null}
      </header>
      <dl className="m-0 grid gap-3 rounded-[14px] border border-trait bg-blanc p-4 sm:grid-cols-3">
        {ligne('Travaux', vue.metier)}
        {ligne('Secteur', vue.lieu)}
        {ligne('Budget', vue.budget)}
        {ligne('Délai', vue.delai)}
        {ligne('Surface', vue.surface)}
        {ligne('Origine', confiePar ? `Confié par ${confiePar}` : vue.origine)}
      </dl>
      <p className="m-0 whitespace-pre-line">{vue.description}</p>
      <section className="grid gap-2 rounded-[14px] border border-trait bg-neutre-50 p-4">
        <h3 className="m-0 text-base">Client (jamais publié)</h3>
        {!client ? (
          <p className="m-0 text-sm text-neutre-700">Aucune coordonnée enregistrée.</p>
        ) : voitClient ? (
          <dl className="m-0 grid gap-2 sm:grid-cols-2">
            {ligne('Nom', client.nom as string)}
            {ligne('Téléphone', client.telephone as string | undefined)}
            {ligne('Email', client.email as string | undefined)}
            {ligne('Adresse', client.adresse as string | undefined)}
            {ligne('Notes', client.notes as string | undefined)}
          </dl>
        ) : (
          <p className="m-0 text-sm text-neutre-700">Coordonnées masquées pour votre rôle.</p>
        )}
      </section>
      {confiePar ? (
        <p className="m-0 rounded-[12px] border border-trait bg-accent-100 p-3 text-sm">
          Projet confié par <strong>{confiePar}</strong> : présentez-lui les réponses qui
          conviennent, c’est elle qui choisit son partenaire (5 % pour le partenaire retenu).
        </p>
      ) : null}
      <section className="grid gap-3">
        <h3 className="m-0 text-lg">
          Propositions ({propositions.length}) · triées par correspondance avec le projet
        </h3>
        {propositions.length === 0 ? (
          <p className="m-0 text-sm text-neutre-700">Aucune proposition pour l’instant.</p>
        ) : (
          <ul className="m-0 grid list-none gap-3 p-0">
            {propositions.map((p) => (
              <PropositionAdmin
                key={p.artisanId}
                projetId={id}
                peutGerer={peutGerer}
                confiePar={confiePar}
                p={{
                  artisanId: p.artisanId,
                  nomEntreprise: p.nomEntreprise,
                  montantHtCentimes: p.montantHtCentimes,
                  message: p.message,
                  statut: p.statut,
                  correspondance: p.correspondance,
                  envoyee: formatRelatif(p.envoyeeLe, maintenant),
                  lienPdf: `/admin/projets/${id}/propositions/${p.artisanId}/pdf`,
                  lienFiche: `/admin/artisans?id=${p.artisanId}`,
                  ...(p.signature ? { signature: p.signature } : {}),
                }}
              />
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
