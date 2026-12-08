'use client';

import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckCircleIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  ListChecksIcon,
  PlusIcon,
  RocketLaunchIcon,
  TargetIcon,
  TrashIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import {
  CONDITIONS,
  LIBELLES_CONDITION,
  LIBELLES_MODELE_PROSPECTION,
  SEQUENCE_PRODUITS,
  lireDepartements,
  type CibleProspection,
  type ConditionEtape,
  type EtapeSequence,
  type ModeleEmailEdite,
} from '@ph/core/prospection';
import { Badge, Button, Field, IconButton, Input, Select } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { ConfirmationAdmin } from '@/features/admin/ConfirmationAdmin';
import { enregistrerSequenceProspection } from './actions';
import { EditeurEmail } from './EditeurEmail';

type Etape = { modele: string; puisJours: number; condition: ConditionEtape };
type Compteurs = Partial<Record<'envoyes' | 'ouverts' | 'clics', number>>;
export type EmailCampagne = { contenu: ModeleEmailEdite; modifie: boolean };
export type EtatLancement = {
  domaines: { total: number; verifies: number; actifs: number };
  plafondJour: number;
  publicationActive: boolean;
};
type Vue = 'sequence' | 'cible' | 'lancement';

/** -1 = le nœud « Début de la séquence » ; 0 et plus = une étape. */
const DEBUT = -1;
const CLIQUABLE = 'cursor-pointer';

const versSaisie = (e: readonly EtapeSequence[]): Etape[] =>
  e.map((x) => ({
    modele: x.modele,
    puisJours: x.puisJours ?? 5,
    condition: x.condition ?? 'toujours',
  }));

const pct = (n = 0, sur = 0) => (sur ? `${Math.round((n / sur) * 100)} %` : '—');
/** « {{nom}} » devient « [nom] » dans les cartes : lisible sans jargon. */
const lisible = (s: string) => s.replace(/\{\{\s*(\w+)\s*\}\}/g, '[$1]');

function Pastille({ ton, children }: { ton: 'ok' | 'ko'; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-semibold ${ton === 'ok' ? 'text-succes' : 'text-attention'}`}
    >
      {ton === 'ok' ? (
        <CheckCircleIcon size={20} weight="fill" />
      ) : (
        <WarningCircleIcon size={20} weight="fill" />
      )}
      {children}
    </span>
  );
}

/** Le « + » entre deux cartes : trait vertical et bouton rond pour insérer une étape. */
function Jonction({ onAjouter, desactive }: { onAjouter: () => void; desactive: boolean }) {
  return (
    <div className="flex h-12 justify-center">
      <div className="relative w-0.5 bg-neutre-300">
        <button
          type="button"
          onClick={onAjouter}
          disabled={desactive}
          aria-label="Ajouter une étape ici"
          title="Ajouter une étape ici"
          className={`${CLIQUABLE} absolute left-1/2 top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-neutre-300 bg-white text-neutre-800 shadow-sm transition-colors hover:border-accent-600 hover:bg-accent-100 hover:text-accent-800 disabled:cursor-not-allowed disabled:opacity-40`}
        >
          <PlusIcon size={16} weight="bold" />
        </button>
      </div>
    </div>
  );
}

/**
 * Campagne de prospection, construite comme Lemlist : trois onglets (Séquence, Cible, Lancement).
 * La séquence relie des cartes d'étapes par des « + » ; l'email de l'étape choisie s'édite à droite.
 * Les envois restent sur arrêt tant que le propriétaire ne les lance pas.
 */
export function EditeurSequence({
  initiale,
  cibleInitiale,
  metiers,
  emails,
  stats,
  actif,
  lancement,
  peutConfigurer,
}: {
  initiale: readonly EtapeSequence[];
  cibleInitiale: CibleProspection | undefined;
  metiers: readonly { id: string; nom: string }[];
  emails: Record<string, EmailCampagne>;
  stats: Record<string, Compteurs>;
  actif: boolean;
  lancement: EtatLancement;
  peutConfigurer: boolean;
}) {
  const [vue, setVue] = useState<Vue>('sequence');
  const [etapes, setEtapes] = useState<Etape[]>(versSaisie(initiale));
  const [choisie, setChoisie] = useState(0);
  const [sujets, setSujets] = useState<Record<string, string>>({});
  const [deps, setDeps] = useState((cibleInitiale?.departements ?? []).join(', '));
  const [metiersChoisis, setMetiersChoisis] = useState<string[]>([
    ...(cibleInitiale?.metiers ?? []),
  ]);
  const [erreurCible, setErreurCible] = useState<string | null>(null);
  const modifier = (i: number, patch: Partial<Etape>) =>
    setEtapes(etapes.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  const inserer = (position: number) => {
    const copie = [...etapes];
    // Ajout en fin : l'ancienne dernière étape reçoit un délai avant la nouvelle.
    if (position >= copie.length) copie[copie.length - 1] = { ...copie.at(-1)!, puisJours: 7 };
    copie.splice(position, 0, {
      modele: 'prospection-relance-2',
      puisJours: 5,
      condition: 'toujours',
    });
    setEtapes(copie);
    setChoisie(position);
  };
  const deplacer = (i: number, sens: -1 | 1) => {
    const j = i + sens;
    if (j < 0 || j >= etapes.length) return;
    const copie = [...etapes];
    [copie[i], copie[j]] = [copie[j]!, copie[i]!];
    setEtapes(copie);
    setChoisie(j);
  };
  const jours = etapes.map((_, i) => etapes.slice(0, i).reduce((n, e) => n + e.puisJours, 0));
  const courante = choisie >= 0 && choisie < etapes.length ? etapes[choisie] : undefined;
  const modeleCourant = courante?.modele ?? '';
  const surSujet = useCallback(
    (s: string) => setSujets((x) => (x[modeleCourant] === s ? x : { ...x, [modeleCourant]: s })),
    [modeleCourant],
  );
  const email = courante ? emails[courante.modele] : undefined;
  const modeles = Object.entries(LIBELLES_MODELE_PROSPECTION);
  const ciblee = Boolean(deps.trim() || metiersChoisis.length);
  const cibleLibelle = ciblee
    ? `${deps.trim() || 'Toute la France'} · ${metiersChoisis.length || 'tous les'} métiers`
    : 'Toute la France · tous les métiers';
  const personnalises = etapes.filter((e) => emails[e.modele]?.modifie).length;
  const ONGLETS: [Vue, string, ReactNode][] = [
    ['sequence', 'Séquence', <ListChecksIcon key="s" size={20} />],
    ['cible', 'Cible', <TargetIcon key="c" size={20} />],
    ['lancement', 'Lancement', <RocketLaunchIcon key="l" size={20} />],
  ];
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-neutre-300 bg-white px-5 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <p className="m-0 text-lg font-bold text-neutre-900">Fiches à revendiquer</p>
          {actif ? <Badge tone="succes">En cours</Badge> : <Badge tone="neutre">Arrêtée</Badge>}
        </div>
        <div role="tablist" aria-label="Campagne" className="flex gap-1">
          {ONGLETS.map(([id, libelle, icone]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={vue === id}
              onClick={() => setVue(id)}
              className={`${CLIQUABLE} inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${
                vue === id
                  ? 'bg-accent-100 text-neutre-900'
                  : 'text-neutre-700 hover:bg-neutre-100 hover:text-neutre-900'
              }`}
            >
              {icone}
              {libelle}
            </button>
          ))}
        </div>
        <div className="ml-auto">
          <ConfirmationAdmin
            libelle="Enregistrer la séquence et la cible"
            titre="Enregistrer la séquence et la cible"
            description="Les entreprises déjà en cours passent aux nouvelles étapes au prochain passage. Les envois restent sur arrêt tant que vous ne les lancez pas."
            desactive={peutConfigurer ? undefined : 'Permission requise : conversion.configurer'}
            onConfirmer={(motif) => {
              const lues = lireDepartements(deps);
              if (!lues.ok) {
                setVue('cible');
                setErreurCible(lues.message);
                return Promise.resolve(lues.message);
              }
              setErreurCible(null);
              return enregistrerSequenceProspection({
                cible: { departements: lues.departements, metiers: metiersChoisis },
                etapes: etapes.map((e, i) => ({
                  modele: e.modele,
                  ...(i < etapes.length - 1 ? { puisJours: e.puisJours } : {}),
                  // Pas de condition sur la première étape : aucun email avant elle.
                  ...(i > 0 && e.condition !== 'toujours' ? { condition: e.condition } : {}),
                })),
                motif,
              });
            }}
          />
        </div>
      </div>

      {vue === 'cible' ? (
        <section className="grid gap-5 rounded-2xl border border-neutre-300 bg-white p-6 shadow-sm">
          <div>
            <h2 className="m-0 text-xl">Qui contacter en premier ?</h2>
            <p className="m-0 mt-1 text-sm text-neutre-700">
              Ne vise que les nouveaux premiers contacts : les entreprises déjà contactées finissent
              leur séquence. Rien de choisi = toute la France, tous les métiers.
            </p>
          </div>
          <Field label="Départements (numéros séparés par des virgules)">
            <Input
              value={deps}
              placeholder="69, 01, 38"
              onChange={(ev) => setDeps(ev.target.value)}
              className="max-w-md"
            />
          </Field>
          {erreurCible ? (
            <p role="alert" className="m-0 text-sm font-semibold text-danger">
              {erreurCible}
            </p>
          ) : null}
          <fieldset className="m-0 grid gap-2 border-0 p-0">
            <legend className="mb-2 p-0 text-sm font-semibold text-neutre-900">
              Métiers · {metiersChoisis.length ? `${metiersChoisis.length} choisis` : 'tous'}
            </legend>
            <div className="flex flex-wrap gap-2">
              {metiers.map((m) => {
                const on = metiersChoisis.includes(m.id);
                return (
                  <label
                    key={m.id}
                    className={`${CLIQUABLE} inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-accent-600 ${
                      on
                        ? 'border-accent-600 bg-accent-100 text-neutre-900'
                        : 'border-neutre-300 bg-white text-neutre-800 hover:bg-neutre-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={on}
                      onChange={(ev) =>
                        setMetiersChoisis(
                          ev.target.checked
                            ? [...metiersChoisis, m.id]
                            : metiersChoisis.filter((x) => x !== m.id),
                        )
                      }
                    />
                    {m.nom}
                  </label>
                );
              })}
            </div>
          </fieldset>
        </section>
      ) : null}

      {vue === 'lancement' ? (
        <section className="grid gap-4 rounded-2xl border border-neutre-300 bg-white p-6 shadow-sm">
          <div>
            <h2 className="m-0 text-xl">Prêt à lancer ?</h2>
            <p className="m-0 mt-1 text-sm text-neutre-700">
              Vérifications avant l’allumage. Seul le propriétaire allume les envois, depuis le
              tableau.
            </p>
          </div>
          <ul className="m-0 grid list-none gap-3 p-0">
            {(
              [
                [
                  etapes.length > 0,
                  `Séquence de ${etapes.length} email${etapes.length > 1 ? 's' : ''}, sur ${jours.at(-1)} jours`,
                ],
                [
                  true,
                  personnalises > 0
                    ? `${personnalises} email${personnalises > 1 ? 's' : ''} personnalisé${personnalises > 1 ? 's' : ''}`
                    : 'Emails d’origine (modifiables à tout moment)',
                ],
                [
                  true,
                  ciblee ? `Cible : ${cibleLibelle}` : 'Cible : toute la France, tous les métiers',
                ],
                [
                  lancement.domaines.verifies > 0 && lancement.domaines.actifs > 0,
                  lancement.domaines.total === 0
                    ? 'Aucun domaine d’envoi : ajoutez-en un'
                    : `${lancement.domaines.verifies}/${lancement.domaines.total} domaines vérifiés (SPF, DKIM, DMARC), ${lancement.domaines.actifs} prêts à envoyer`,
                ],
                [
                  lancement.publicationActive,
                  lancement.publicationActive
                    ? 'Fiches publiques mises en ligne : le lien des emails fonctionne'
                    : 'Mise en ligne des fiches publiques désactivée : les liens des emails ne mèneraient nulle part',
                ],
                [lancement.plafondJour > 0, `Plafond : ${lancement.plafondJour} emails par jour`],
              ] as [boolean, string][]
            ).map(([ok, texte]) => (
              <li key={texte}>
                <Pastille ton={ok ? 'ok' : 'ko'}>{texte}</Pastille>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3 border-t border-neutre-300 pt-4">
            {actif ? (
              <Badge tone="succes">Envois en cours</Badge>
            ) : (
              <Badge tone="neutre">Envois à l’arrêt</Badge>
            )}
            <Link
              href={'/admin/prospection' as Route}
              className="inline-flex min-h-11 items-center rounded-lg border border-neutre-300 px-4 text-sm font-semibold text-neutre-900 no-underline hover:bg-neutre-100"
            >
              Aller au tableau pour lancer ou arrêter
            </Link>
          </div>
        </section>
      ) : null}

      {vue === 'sequence' ? (
        <div className="grid items-start gap-6 xl:grid-cols-[25rem_minmax(0,1fr)]">
          <div className="grid content-start rounded-2xl border border-neutre-300 bg-neutre-100 p-5">
            <button
              type="button"
              onClick={() => setChoisie(DEBUT)}
              aria-current={choisie === DEBUT ? 'step' : undefined}
              className={`${CLIQUABLE} grid gap-0.5 rounded-xl border-2 bg-white px-4 py-3 text-left shadow-sm transition-colors hover:border-accent-400 ${
                choisie === DEBUT ? 'border-accent-600' : 'border-transparent'
              }`}
            >
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-neutre-700">
                <TargetIcon size={16} /> Début de la séquence
              </span>
              <span className="text-sm font-semibold text-neutre-900">{cibleLibelle}</span>
            </button>
            <Jonction onAjouter={() => inserer(0)} desactive={etapes.length >= 6} />
            <ol className="m-0 grid list-none gap-0 p-0">
              {etapes.map((e, i) => {
                const c = stats[e.modele];
                const sujet = lisible(sujets[e.modele] ?? emails[e.modele]?.contenu.sujet ?? '');
                const delai = i === 0 ? null : etapes[i - 1]!.puisJours;
                return (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => setChoisie(i)}
                      aria-current={i === choisie ? 'step' : undefined}
                      className={`${CLIQUABLE} grid w-full overflow-hidden rounded-xl border-2 bg-white text-left shadow-sm transition-colors hover:border-accent-400 ${
                        i === choisie ? 'border-accent-600' : 'border-transparent'
                      }`}
                    >
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 bg-accent-100 px-4 py-2 text-xs font-bold text-accent-800">
                        <ClockIcon size={16} weight="bold" />
                        {delai === null ? 'Envoyer tout de suite' : `Attendre ${delai} jours`}
                        {e.condition !== 'toujours' ? (
                          <span className="font-semibold text-neutre-800">
                            · {LIBELLES_CONDITION[e.condition].toLowerCase()}
                          </span>
                        ) : null}
                        <span className="ml-auto font-semibold text-neutre-800">
                          jour {jours[i]}
                        </span>
                      </span>
                      <span className="flex items-start gap-3 p-4">
                        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent-100 text-accent-800">
                          <EnvelopeSimpleIcon size={22} weight="duotone" />
                        </span>
                        <span className="grid min-w-0 gap-0.5">
                          <span className="flex items-center gap-2 text-base font-bold text-neutre-900">
                            Étape {i + 1}
                            {emails[e.modele]?.modifie ? (
                              <Badge tone="accent">Modifié</Badge>
                            ) : null}
                          </span>
                          <span className="text-sm font-semibold text-neutre-900">
                            {LIBELLES_MODELE_PROSPECTION[e.modele] ?? e.modele}
                          </span>
                          <span className="truncate text-sm text-neutre-700">{sujet}</span>
                          <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutre-700">
                            {c?.envoyes ? (
                              <>
                                <span>{c.envoyes} envoyés</span>
                                <span>Ouverts {pct(c.ouverts, c.envoyes)}</span>
                                <span>Clics {pct(c.clics, c.envoyes)}</span>
                              </>
                            ) : (
                              <span>Pas encore envoyé</span>
                            )}
                          </span>
                        </span>
                      </span>
                    </button>
                    <Jonction onAjouter={() => inserer(i + 1)} desactive={etapes.length >= 6} />
                  </li>
                );
              })}
            </ol>
            <Button
              type="button"
              variant="fantome"
              className="justify-self-center"
              onClick={() => {
                setEtapes(versSaisie(SEQUENCE_PRODUITS));
                setChoisie(0);
              }}
            >
              Charger « un produit par mois »
            </Button>
            <p className="m-0 mt-2 text-center text-xs text-neutre-700">
              Envois du lundi au vendredi, de 9 h à 17 h. Une étape dont la condition n’est pas
              remplie est sautée ; son délai s’écoule quand même.
            </p>
          </div>

          <section aria-label="Réglages de l’étape" className="grid min-w-0 gap-4">
            {choisie === DEBUT ? (
              <div className="grid gap-2 rounded-2xl border border-neutre-300 bg-white p-6 shadow-sm">
                <h2 className="m-0 text-xl">Début de la séquence</h2>
                <p className="m-0 text-sm text-neutre-800">
                  Les premiers contacts partent vers : <strong>{cibleLibelle}</strong>.
                </p>
                <div>
                  <Button type="button" variant="secondaire" onClick={() => setVue('cible')}>
                    Modifier la cible
                  </Button>
                </div>
              </div>
            ) : courante ? (
              <>
                <div className="grid gap-4 rounded-2xl border border-neutre-300 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-100 text-accent-800">
                        <EnvelopeSimpleIcon size={24} weight="duotone" />
                      </span>
                      <div className="min-w-0">
                        <p className="m-0 text-xs font-bold uppercase tracking-wide text-neutre-700">
                          Étape {choisie + 1} sur {etapes.length}
                        </p>
                        <p className="m-0 truncate text-lg font-bold text-neutre-900">
                          {LIBELLES_MODELE_PROSPECTION[courante.modele] ?? courante.modele}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <IconButton
                        variant="secondaire"
                        aria-label="Monter l’étape"
                        title="Monter l’étape"
                        icone={<ArrowUpIcon />}
                        disabled={choisie === 0}
                        onClick={() => deplacer(choisie, -1)}
                      />
                      <IconButton
                        variant="secondaire"
                        aria-label="Descendre l’étape"
                        title="Descendre l’étape"
                        icone={<ArrowDownIcon />}
                        disabled={choisie === etapes.length - 1}
                        onClick={() => deplacer(choisie, 1)}
                      />
                      <IconButton
                        variant="secondaire"
                        aria-label="Retirer l’étape"
                        title="Retirer l’étape"
                        icone={<TrashIcon />}
                        disabled={etapes.length <= 1}
                        onClick={() => {
                          setEtapes(etapes.filter((_, j) => j !== choisie));
                          setChoisie(Math.max(0, choisie - 1));
                        }}
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_8rem_minmax(0,2fr)]">
                    <Field label="Email de cette étape">
                      <Select
                        value={courante.modele}
                        onChange={(ev) => modifier(choisie, { modele: ev.target.value })}
                        className={CLIQUABLE}
                      >
                        {modeles.map(([id, nom]) => (
                          <option key={id} value={id}>
                            {nom}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    {choisie > 0 ? (
                      <>
                        <Field label="Attendre (jours)">
                          <Input
                            type="number"
                            inputMode="numeric"
                            min={2}
                            max={60}
                            value={etapes[choisie - 1]!.puisJours}
                            onChange={(ev) =>
                              modifier(choisie - 1, { puisJours: Number(ev.target.value) })
                            }
                          />
                        </Field>
                        <Field label="Condition d’envoi">
                          <Select
                            value={courante.condition}
                            onChange={(ev) =>
                              modifier(choisie, { condition: ev.target.value as ConditionEtape })
                            }
                            className={CLIQUABLE}
                          >
                            {CONDITIONS.map((c) => (
                              <option key={c} value={c}>
                                {LIBELLES_CONDITION[c]}
                              </option>
                            ))}
                          </Select>
                        </Field>
                      </>
                    ) : (
                      <p className="m-0 self-end pb-3 text-sm text-neutre-700 sm:col-span-2">
                        Premier contact : part dès que l’entreprise entre dans la file.
                      </p>
                    )}
                  </div>
                </div>
                {email ? (
                  <EditeurEmail
                    key={courante.modele}
                    nom={courante.modele}
                    libelle={LIBELLES_MODELE_PROSPECTION[courante.modele] ?? courante.modele}
                    initial={email.contenu}
                    modifie={email.modifie}
                    peutConfigurer={peutConfigurer}
                    onSujet={surSujet}
                  />
                ) : null}
                <p className="m-0 text-xs text-neutre-700">
                  Enregistrez l’email avant de changer d’étape : chaque email a son propre bouton
                  d’enregistrement.
                </p>
              </>
            ) : null}
          </section>
        </div>
      ) : null}
    </div>
  );
}
