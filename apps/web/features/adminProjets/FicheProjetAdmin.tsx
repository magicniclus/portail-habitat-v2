import { formatDate, formatEuros, formatRelatif } from '@ph/core/format';
import {
  LIMITE_FICHES_LOT,
  structurerDescription,
  texteTempsRestant,
  type VuePubliqueProjet,
} from '@ph/core/projets';
import type { CandidatureEquipe, PropositionEquipe } from '@ph/firebase/projets';
import { Badge } from '@ph/ui';
import { ArrowSquareOutIcon, LightbulbIcon, XIcon } from '@phosphor-icons/react/ssr';
import type { Route } from 'next';
import Link from 'next/link';
import { ActionsProjet } from './ActionsProjet';
import { CandidaturesAdmin } from './CandidaturesAdmin';

const LIBELLES = { brouillon: 'Brouillon', ouvert: 'Ouvert', cloture: 'Clôturé' } as const;
const carte = 'grid gap-3 rounded-[16px] border border-trait bg-blanc p-4';

/** Ce qu'il reste à faire sur ce projet, en une phrase. */
function prochaineEtape(
  statut: keyof typeof LIBELLES,
  cands: CandidatureEquipe[],
  envoye: boolean,
) {
  if (statut === 'brouillon')
    return 'Relisez le projet (« Modifier » au besoin), puis publiez-le : les artisans du métier et du secteur seront prévenus par email.';
  const actives = cands.filter((c) => c.statut !== 'retiree');
  const aValider = actives.filter((c) => !c.valideeLe).length;
  if (aValider)
    return `${aValider} fiche${aValider > 1 ? 's' : ''} à valider (SIREN, décennale, message), puis envoyez-les au client.`;
  const aEnvoyer = actives.filter((c) => !c.envoyeeLe).length;
  if (aEnvoyer)
    return `${aEnvoyer} fiche${aEnvoyer > 1 ? 's' : ''} validée${aEnvoyer > 1 ? 's' : ''} à envoyer au client, puis cliquez « Fiches envoyées au client ».`;
  if (actives.some((c) => c.statut === 'contacte'))
    return 'Le client a contacté au moins une entreprise.';
  if (envoye)
    return 'Fiches envoyées : notez quand le client les consulte ou contacte une entreprise, relancez-le au besoin.';
  if (statut === 'cloture') return 'Projet clôturé : il reste visible comme référence sur le site.';
  return 'En attente des fiches des artisans.';
}

/** Fiche d'un projet dans l'admin : prochaine étape, contenu, client, candidatures par lot. */
export function FicheProjetAdmin({
  id,
  statut,
  dejaPublie,
  vue,
  client,
  propositions,
  candidatures,
  fichesParLot,
  envoiClient,
  peutGerer,
  voitClient,
  maintenant,
  fermer,
}: {
  id: string;
  statut: 'brouillon' | 'ouvert' | 'cloture';
  dejaPublie: boolean;
  vue: VuePubliqueProjet;
  client: Record<string, unknown> | null;
  /** Anciennes propositions de devis (avant le 10/12/2026), en lecture seule. */
  propositions: PropositionEquipe[];
  candidatures: CandidatureEquipe[];
  /** Nombre de fiches par lot : visible par l'équipe seulement. */
  fichesParLot: Record<string, number>;
  envoiClient: { envoyeLe?: number | undefined; relanceLe?: number | undefined };
  peutGerer: boolean;
  voitClient: boolean;
  maintenant: number;
  fermer: string;
}) {
  const quand = (ms: number | undefined) => (ms ? formatRelatif(ms, maintenant) : undefined);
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
            {prochaineEtape(statut, candidatures, Boolean(envoiClient.envoyeLe))}
          </span>
        </p>
        {peutGerer ? (
          <ActionsProjet
            projetId={id}
            statut={statut}
            dejaPublie={dejaPublie}
            envoye={Boolean(envoiClient.envoyeLe)}
          />
        ) : null}
      </header>
      <dl className={`${carte} m-0 sm:grid-cols-3`}>
        {ligne('Secteur', vue.lieu)}
        {ligne('Budget', vue.budget)}
        {ligne('Délai', vue.delai)}
        {vue.fin
          ? ligne(
              'Fin des candidatures',
              `${formatDate(vue.fin, 'dateHeure')} (dans ${texteTempsRestant(vue.fin, maintenant)})`,
            )
          : null}
        {ligne('Surface', vue.surface)}
        {ligne('Métiers', [vue.metier, ...vue.metiersSecondaires].join(', '))}
        {ligne('Fiches envoyées au client', quand(envoiClient.envoyeLe) ?? 'pas encore')}
        {ligne('Client relancé', quand(envoiClient.relanceLe))}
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
      <CandidaturesAdmin
        projetId={id}
        lots={vue.lots.map((l) => ({
          ...l,
          presentees: fichesParLot[l.id] ?? 0,
          limite: LIMITE_FICHES_LOT,
        }))}
        peutGerer={peutGerer}
        candidatures={candidatures.map((c) => ({
          artisanId: c.artisanId,
          nomEntreprise: c.nomEntreprise,
          lots: c.lots,
          message: c.message,
          statut: c.statut,
          moderee: c.moderee,
          presentee: formatRelatif(c.presenteeLe, maintenant),
          ...(c.valideeLe ? { validee: quand(c.valideeLe)! } : {}),
          ...(c.envoyeeLe ? { envoyee: quand(c.envoyeeLe)! } : {}),
          ...(c.vueLe ? { vue: quand(c.vueLe)! } : {}),
          ...(c.contacteLe ? { contacte: quand(c.contacteLe)! } : {}),
        }))}
      />
      {propositions.length ? (
        <details className={carte}>
          <summary className="min-h-11 cursor-pointer content-center font-bold">
            Anciennes propositions de devis ({propositions.length}, lecture seule)
          </summary>
          <ul className="m-0 grid list-none gap-2 p-0">
            {propositions.map((p) => (
              <li key={p.artisanId} className="grid gap-0.5 border-t border-trait pt-2 text-sm">
                <span>
                  <strong>{p.nomEntreprise}</strong> · {formatEuros(p.montantHtCentimes)} HT ·{' '}
                  {formatRelatif(p.envoyeeLe, maintenant)}
                </span>
                {p.message ? <span className="text-neutre-700">{p.message}</span> : null}
                <Link
                  href={`/admin/projets/${id}/propositions/${p.artisanId}/pdf` as Route}
                  target="_blank"
                  className="font-semibold text-accent-700"
                >
                  PDF
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
