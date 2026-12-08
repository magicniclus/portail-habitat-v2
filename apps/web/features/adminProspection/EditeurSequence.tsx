'use client';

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
import { Badge, Button, Field, Input, Select } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { useCallback, useState } from 'react';
import { ConfirmationAdmin } from '@/features/admin/ConfirmationAdmin';
import { enregistrerSequenceProspection } from './actions';
import { EditeurEmail } from './EditeurEmail';

type Etape = { modele: string; puisJours: number; condition: ConditionEtape };
type Compteurs = Partial<Record<'envoyes' | 'ouverts' | 'clics', number>>;
export type EmailCampagne = { contenu: ModeleEmailEdite; modifie: boolean };

/** -1 = le nœud « Début de la séquence » (la cible) ; 0 et plus = une étape. */
const DEBUT = -1;

const versSaisie = (e: readonly EtapeSequence[]): Etape[] =>
  e.map((x) => ({
    modele: x.modele,
    puisJours: x.puisJours ?? 5,
    condition: x.condition ?? 'toujours',
  }));

const pct = (n = 0, sur = 0) => (sur ? `${Math.round((n / sur) * 100)} %` : '—');

/** Le « + » entre deux cartes : ajoute une étape à cet endroit. */
function Jonction({ onAjouter, desactive }: { onAjouter: () => void; desactive: boolean }) {
  return (
    <div className="flex h-9 justify-center" aria-hidden={desactive}>
      <div className="relative w-px bg-neutre-300">
        <button
          type="button"
          onClick={onAjouter}
          disabled={desactive}
          aria-label="Ajouter une étape ici"
          className="absolute left-1/2 top-1/2 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-neutre-300 bg-white text-base leading-none text-neutre-800 hover:border-accent-600 hover:text-accent-700 disabled:opacity-40"
        >
          +
        </button>
      </div>
    </div>
  );
}

/**
 * Campagne de prospection, construite comme Lemlist : « Début de la séquence » (la cible), les
 * étapes en colonne reliées par des « + », et à droite les réglages de l'élément choisi (cible,
 * délai, condition, email). Les envois restent sur arrêt tant que le propriétaire ne les lance pas.
 */
export function EditeurSequence({
  initiale,
  cibleInitiale,
  metiers,
  emails,
  stats,
  actif,
  peutConfigurer,
}: {
  initiale: readonly EtapeSequence[];
  cibleInitiale: CibleProspection | undefined;
  metiers: readonly { id: string; nom: string }[];
  emails: Record<string, EmailCampagne>;
  stats: Record<string, Compteurs>;
  actif: boolean;
  peutConfigurer: boolean;
}) {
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
  const enEtape = choisie >= 0 && choisie < etapes.length;
  const courante = enEtape ? etapes[choisie] : undefined;
  const modeleCourant = courante?.modele ?? '';
  const surSujet = useCallback(
    (s: string) => setSujets((x) => (x[modeleCourant] === s ? x : { ...x, [modeleCourant]: s })),
    [modeleCourant],
  );
  const email = courante ? emails[courante.modele] : undefined;
  const modeles = Object.entries(LIBELLES_MODELE_PROSPECTION);
  const cibleLibelle =
    deps.trim() || metiersChoisis.length
      ? `${deps.trim() ? deps.trim() : 'Toute la France'} · ${metiersChoisis.length || 'tous les'} métiers`
      : 'Toute la France · tous les métiers';
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutre-300 bg-white px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <p className="m-0 text-base font-bold text-neutre-900">Fiches à revendiquer</p>
          {actif ? <Badge tone="succes">En cours</Badge> : <Badge tone="neutre">Arrêtée</Badge>}
        </div>
        <nav
          aria-label="Étapes de la campagne"
          className="flex flex-wrap items-center gap-2 text-sm"
        >
          <span className="rounded-full bg-accent-100 px-4 py-2 font-semibold text-neutre-900">
            Séquence
          </span>
          <button
            type="button"
            onClick={() => setChoisie(DEBUT)}
            className="min-h-11 rounded-full border border-neutre-300 px-4 font-semibold text-neutre-800"
          >
            Cible
          </button>
          <Link
            href={'/admin/prospection' as Route}
            className="grid min-h-11 place-items-center rounded-full border border-neutre-300 px-4 font-semibold text-neutre-800 no-underline"
          >
            Lancement
          </Link>
        </nav>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[24rem_minmax(0,1fr)]">
        <div className="grid content-start gap-0">
          <button
            type="button"
            onClick={() => setChoisie(DEBUT)}
            aria-current={choisie === DEBUT ? 'step' : undefined}
            className={`grid gap-1 rounded-xl border bg-white p-4 text-left shadow-sm ${
              choisie === DEBUT ? 'border-accent-600 ring-2 ring-accent-600' : 'border-neutre-300'
            }`}
          >
            <span className="text-xs font-semibold uppercase tracking-wide text-neutre-700">
              Début de la séquence
            </span>
            <span className="text-sm font-semibold text-neutre-900">{cibleLibelle}</span>
          </button>
          <Jonction onAjouter={() => inserer(0)} desactive={etapes.length >= 6} />
          <ol className="m-0 grid list-none gap-0 p-0">
            {etapes.map((e, i) => {
              const c = stats[e.modele];
              const actifCarte = i === choisie;
              const sujet = sujets[e.modele] ?? emails[e.modele]?.contenu.sujet ?? '';
              const delai = i === 0 ? 0 : etapes[i - 1]!.puisJours;
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => setChoisie(i)}
                    aria-current={actifCarte ? 'step' : undefined}
                    className={`grid w-full overflow-hidden rounded-xl border bg-white text-left shadow-sm ${
                      actifCarte ? 'border-accent-600 ring-2 ring-accent-600' : 'border-neutre-300'
                    }`}
                  >
                    <span className="flex flex-wrap items-center gap-x-2 border-b border-neutre-300 bg-neutre-100 px-4 py-2 text-xs font-semibold text-accent-700">
                      <span aria-hidden>⏱</span>
                      {i === 0 ? 'Envoyer tout de suite' : `Attendre ${delai} jours`}
                      {e.condition !== 'toujours' ? (
                        <span className="font-normal text-neutre-700">
                          · {LIBELLES_CONDITION[e.condition].toLowerCase()}
                        </span>
                      ) : null}
                      <span className="ml-auto font-normal text-neutre-700">jour {jours[i]}</span>
                    </span>
                    <span className="grid gap-1 p-4">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-base font-bold text-neutre-900">
                          ✉ {LIBELLES_MODELE_PROSPECTION[e.modele] ?? e.modele}
                        </span>
                        {emails[e.modele]?.modifie ? <Badge tone="accent">Modifié</Badge> : null}
                      </span>
                      <span className="truncate text-sm text-neutre-800">{sujet}</span>
                      <span className="mt-1 flex gap-3 text-xs text-neutre-700">
                        <span>{c?.envoyes ? `${c.envoyes} envoyés` : 'Pas encore envoyé'}</span>
                        {c?.envoyes ? (
                          <>
                            <span>Ouverts {pct(c.ouverts, c.envoyes)}</span>
                            <span>Clics {pct(c.clics, c.envoyes)}</span>
                          </>
                        ) : null}
                      </span>
                    </span>
                  </button>
                  <Jonction onAjouter={() => inserer(i + 1)} desactive={etapes.length >= 6} />
                </li>
              );
            })}
          </ol>
          <div className="mt-1 grid gap-2">
            <Button
              type="button"
              variant="fantome"
              onClick={() => {
                setEtapes(versSaisie(SEQUENCE_PRODUITS));
                setChoisie(0);
              }}
            >
              Charger « un produit par mois »
            </Button>
            <ConfirmationAdmin
              libelle="Enregistrer la séquence"
              titre="Enregistrer la séquence"
              description="Les entreprises déjà en cours passent aux nouvelles étapes au prochain passage. Les envois restent sur arrêt tant que vous ne les lancez pas."
              desactive={peutConfigurer ? undefined : 'Permission requise : conversion.configurer'}
              onConfirmer={(motif) => {
                const lues = lireDepartements(deps);
                if (!lues.ok) {
                  setChoisie(DEBUT);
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
            <p className="m-0 text-xs text-neutre-700">
              Envois du lundi au vendredi, de 9 h à 17 h. Une étape dont la condition n’est pas
              remplie est sautée, son délai s’écoule quand même. Clics fiables, ouvertures
              indicatives.
            </p>
          </div>
        </div>

        <section aria-label="Réglages" className="grid min-w-0 gap-3">
          {choisie === DEBUT ? (
            <div className="grid gap-3 rounded-xl border border-neutre-300 bg-white p-4 shadow-sm">
              <p className="m-0 text-lg font-bold text-neutre-900">Qui contacter en premier ?</p>
              <Field label="Départements (numéros séparés par des virgules ; vide = toute la France)">
                <Input
                  value={deps}
                  placeholder="69, 01, 38"
                  onChange={(ev) => setDeps(ev.target.value)}
                />
              </Field>
              {erreurCible ? (
                <p role="alert" className="m-0 text-sm font-semibold text-neutre-900">
                  {erreurCible}
                </p>
              ) : null}
              <Field label="Métiers (rien de coché = tous)">
                <div className="grid max-h-72 gap-y-1 overflow-auto sm:grid-cols-2 xl:grid-cols-3">
                  {metiers.map((m) => (
                    <label key={m.id} className="flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={metiersChoisis.includes(m.id)}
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
                  ))}
                </div>
              </Field>
              <p className="m-0 text-xs text-neutre-700">
                Ne vise que les nouveaux premiers contacts : les entreprises déjà contactées
                finissent leur séquence.
              </p>
            </div>
          ) : courante ? (
            <>
              <div className="flex flex-wrap items-end gap-3 rounded-xl border border-neutre-300 bg-white p-4 shadow-sm">
                <div className="mr-auto min-w-0">
                  <p className="m-0 text-xs font-semibold uppercase tracking-wide text-neutre-700">
                    Étape {choisie + 1} · email
                  </p>
                  <p className="m-0 text-lg font-bold text-neutre-900">
                    {LIBELLES_MODELE_PROSPECTION[courante.modele] ?? courante.modele}
                  </p>
                </div>
                <Field label="Email de cette étape">
                  <Select
                    value={courante.modele}
                    onChange={(ev) => modifier(choisie, { modele: ev.target.value })}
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
                        className="!w-24"
                      />
                    </Field>
                    <Field label="Condition">
                      <Select
                        value={courante.condition}
                        onChange={(ev) =>
                          modifier(choisie, { condition: ev.target.value as ConditionEtape })
                        }
                      >
                        {CONDITIONS.map((c) => (
                          <option key={c} value={c}>
                            {LIBELLES_CONDITION[c]}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </>
                ) : null}
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="secondaire"
                    onClick={() => deplacer(choisie, -1)}
                    aria-label="Monter l’étape"
                  >
                    ↑
                  </Button>
                  <Button
                    type="button"
                    variant="secondaire"
                    onClick={() => deplacer(choisie, 1)}
                    aria-label="Descendre l’étape"
                  >
                    ↓
                  </Button>
                  <Button
                    type="button"
                    variant="secondaire"
                    disabled={etapes.length <= 1}
                    onClick={() => {
                      setEtapes(etapes.filter((_, j) => j !== choisie));
                      setChoisie(Math.max(0, choisie - 1));
                    }}
                    aria-label="Retirer l’étape"
                  >
                    ✕
                  </Button>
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
    </div>
  );
}
