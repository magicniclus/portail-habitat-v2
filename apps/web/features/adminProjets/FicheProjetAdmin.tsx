import { formatDate, formatRelatif } from '@ph/core/format';
import { structurerDescription, texteTempsRestant, type VuePubliqueProjet } from '@ph/core/projets';
import type { PropositionEquipe } from '@ph/firebase/projets';
import { Badge } from '@ph/ui';
import { ArrowSquareOutIcon, LightbulbIcon, XIcon } from '@phosphor-icons/react/ssr';
import type { Route } from 'next';
import Link from 'next/link';
import { ActionsProjet } from './ActionsProjet';
import { PropositionAdmin } from './PropositionAdmin';

const LIBELLES = { brouillon: 'Brouillon', ouvert: 'Ouvert', cloture: 'Clôturé' } as const;
const carte = 'grid gap-3 rounded-[16px] border border-trait bg-blanc p-4';

/** Ce qu'il reste à faire sur ce projet, en une phrase. */
function prochaineEtape(statut: keyof typeof LIBELLES, props: PropositionEquipe[]) {
  if (statut === 'brouillon')
    return 'Relisez le projet (« Modifier » au besoin), puis publiez-le : les artisans du métier et du secteur seront prévenus par email.';
  if (statut === 'cloture') return 'Projet clôturé : il reste visible comme référence sur le site.';
  if (props.some((p) => p.statut === 'retenue'))
    return 'Une entreprise est retenue : suivez la signature puis la commission ci-dessous.';
  const n = props.filter((p) => p.statut === 'envoyee').length;
  if (n)
    return `${n} réponse${n > 1 ? 's' : ''} à étudier : présentez celles qui conviennent, écartez les autres.`;
  return 'En attente des réponses des artisans.';
}

/** Fiche d'un projet dans l'admin (D95) : prochaine étape, contenu, client, réponses triées. */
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
  fermer,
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
  fermer: string;
  confiePar?: string | undefined;
}) {
  const ligne = (l: string, v: string | null | undefined) =>
    v ? (
      <div className="grid gap-0.5">
        <dt className="text-[13px] text-neutre-700">{l}</dt>
        <dd className="m-0 font-semibold">{v}</dd>
      </div>
    ) : null;
  const d = structurerDescription(vue.description);
  return (
    <section
      aria-label={`Projet n°${vue.numero}`}
      className="grid content-start gap-4 rounded-[20px] border border-trait bg-neutre-50 p-[clamp(14px,2vw,22px)] xl:sticky xl:top-4"
    >
      <header className="grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            tone={statut === 'ouvert' ? 'succes' : statut === 'brouillon' ? 'attention' : 'neutre'}
          >
            {LIBELLES[statut]}
          </Badge>
          <span className="text-sm font-semibold text-neutre-700">Projet n°{vue.numero}</span>
          {statut !== 'brouillon' ? (
            <Link
              href={vue.lien as Route}
              target="_blank"
              className="inline-flex items-center gap-1 text-sm font-semibold text-accent-700"
            >
              Page publique <ArrowSquareOutIcon size={14} aria-hidden="true" />
            </Link>
          ) : null}
          <Link
            href={fermer as Route}
            aria-label="Fermer la fiche"
            className="ml-auto flex size-11 items-center justify-center rounded-full text-texte hover:bg-neutre-200"
          >
            <XIcon size={20} weight="bold" aria-hidden="true" />
          </Link>
        </div>
        <h2 className="m-0 text-[clamp(20px,2vw,26px)] leading-[1.2]">{vue.titre}</h2>
        <p className="m-0 flex items-start gap-2.5 rounded-[12px] border border-accent-300 bg-accent-100 p-3 text-[15px] leading-[22px]">
          <LightbulbIcon
            size={20}
            weight="bold"
            aria-hidden="true"
            className="mt-px flex-none text-accent-700"
          />
          <span>
            <strong>Prochaine étape · </strong>
            {prochaineEtape(statut, propositions)}
          </span>
        </p>
        {peutGerer ? <ActionsProjet projetId={id} statut={statut} dejaPublie={dejaPublie} /> : null}
      </header>
      {confiePar ? (
        <p className="m-0 rounded-[12px] border border-trait bg-blanc p-3 text-sm">
          Projet confié par <strong>{confiePar}</strong> : présentez-lui les réponses qui
          conviennent, c’est elle qui choisit son partenaire (5 % pour le partenaire retenu).
        </p>
      ) : null}
      <dl className={`${carte} m-0 sm:grid-cols-3`}>
        {ligne('Secteur', vue.lieu)}
        {ligne('Budget', vue.budget)}
        {ligne('Délai', vue.delai)}
        {vue.fin
          ? ligne(
              'Fin des réponses',
              `${formatDate(vue.fin, 'dateHeure')} (dans ${texteTempsRestant(vue.fin, maintenant)})`,
            )
          : null}
        {ligne('Surface', vue.surface)}
        {ligne('Métiers', [vue.metier, ...vue.metiersSecondaires].join(', '))}
        {confiePar ? ligne('Origine', `Confié par ${confiePar}`) : null}
      </dl>
      <details className={carte}>
        <summary className="min-h-11 cursor-pointer content-center font-bold">
          Description publiée{' '}
          {d.lots.length ? `(${d.lots.length} lot${d.lots.length > 1 ? 's' : ''})` : ''}
        </summary>
        {d.intro ? <p className="m-0 whitespace-pre-line">{d.intro}</p> : null}
        {d.lots.map((lot) => (
          <div key={lot.titre} className="grid gap-1">
            <strong>{lot.titre}</strong>
            <ul className="m-0 grid gap-0.5 pl-5 text-[15px]">
              {lot.postes.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        ))}
        {d.conclusion ? <p className="m-0 text-sm text-neutre-700">{d.conclusion}</p> : null}
      </details>
      <section className={carte}>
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
      <section className="grid gap-3">
        <h3 className="m-0 text-lg">
          Réponses des artisans ({propositions.length})
          <span className="block text-sm font-normal text-neutre-700">
            Triées par correspondance avec le projet
          </span>
        </h3>
        {propositions.length === 0 ? (
          <p className="m-0 rounded-[12px] border border-dashed border-neutre-400 p-4 text-center text-sm text-neutre-700">
            Aucune réponse pour l’instant.
          </p>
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
