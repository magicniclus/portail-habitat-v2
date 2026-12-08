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
} from '@ph/core/prospection';
import { Button, Field, Input, Select } from '@ph/ui';
import { useState } from 'react';
import { ConfirmationAdmin } from '@/features/admin/ConfirmationAdmin';
import { enregistrerSequenceProspection } from './actions';

type Etape = { modele: string; puisJours: number; condition: ConditionEtape };

const versSaisie = (e: readonly EtapeSequence[]): Etape[] =>
  e.map((x) => ({
    modele: x.modele,
    puisJours: x.puisJours ?? 5,
    condition: x.condition ?? 'toujours',
  }));

/** Jour (à partir du premier email) où part chaque étape. */
const jours = (etapes: Etape[]) =>
  etapes.map((_, i) => etapes.slice(0, i).reduce((n, e) => n + e.puisJours, 0));

/**
 * Séquence d'emails de la prospection : ajouter, retirer, réordonner les étapes, régler les délais.
 * Les entreprises déjà en cours passent aux nouvelles étapes au prochain passage. Rien ne part
 * tant que l'interrupteur des envois est sur arrêt.
 */
export function EditeurSequence({
  initiale,
  cibleInitiale,
  metiers,
  peutConfigurer,
}: {
  initiale: readonly EtapeSequence[];
  cibleInitiale: CibleProspection | undefined;
  metiers: readonly { id: string; nom: string }[];
  peutConfigurer: boolean;
}) {
  const [deps, setDeps] = useState((cibleInitiale?.departements ?? []).join(', '));
  const [choisis, setChoisis] = useState<string[]>([...(cibleInitiale?.metiers ?? [])]);
  const [erreurCible, setErreurCible] = useState<string | null>(null);
  const [etapes, setEtapes] = useState<Etape[]>(versSaisie(initiale));
  const modifier = (i: number, patch: Partial<Etape>) =>
    setEtapes(etapes.map((e, j) => (j === i ? { ...e, ...patch } : e)));
  const deplacer = (i: number, sens: -1 | 1) => {
    const j = i + sens;
    if (j < 0 || j >= etapes.length) return;
    const copie = [...etapes];
    [copie[i], copie[j]] = [copie[j]!, copie[i]!];
    setEtapes(copie);
  };
  const quand = jours(etapes);
  const modeles = Object.entries(LIBELLES_MODELE_PROSPECTION);
  return (
    <div className="grid gap-4">
      <ol className="m-0 grid list-none gap-2 p-0">
        {etapes.map((e, i) => (
          <li
            key={i}
            className="grid items-end gap-3 rounded-lg border border-neutre-300 bg-white p-3 md:grid-cols-[auto_1fr_9rem_auto]"
          >
            <div className="grid size-9 place-items-center rounded-full bg-accent-100 text-sm font-bold text-neutre-900">
              {i + 1}
            </div>
            <Field label={i === 0 ? 'Email du premier contact' : `Email de l’étape ${i + 1}`}>
              <Select value={e.modele} onChange={(ev) => modifier(i, { modele: ev.target.value })}>
                {modeles.map(([id, nom]) => (
                  <option key={id} value={id}>
                    {nom}
                  </option>
                ))}
              </Select>
              {i > 0 ? (
                <Select
                  aria-label={`Condition de l’étape ${i + 1}`}
                  value={e.condition}
                  onChange={(ev) => modifier(i, { condition: ev.target.value as ConditionEtape })}
                  className="mt-2"
                >
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {LIBELLES_CONDITION[c]}
                    </option>
                  ))}
                </Select>
              ) : null}
            </Field>
            {i < etapes.length - 1 ? (
              <Field label="Puis attendre (jours)">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={2}
                  max={60}
                  value={e.puisJours}
                  onChange={(ev) => modifier(i, { puisJours: Number(ev.target.value) })}
                />
              </Field>
            ) : (
              <p className="m-0 pb-2 text-sm text-neutre-700">Dernière étape</p>
            )}
            <div className="flex gap-1">
              <Button
                type="button"
                variant="secondaire"
                onClick={() => deplacer(i, -1)}
                aria-label="Monter l’étape"
              >
                ↑
              </Button>
              <Button
                type="button"
                variant="secondaire"
                onClick={() => deplacer(i, 1)}
                aria-label="Descendre l’étape"
              >
                ↓
              </Button>
              <Button
                type="button"
                variant="secondaire"
                disabled={etapes.length <= 1}
                onClick={() => setEtapes(etapes.filter((_, j) => j !== i))}
                aria-label="Retirer l’étape"
              >
                ✕
              </Button>
            </div>
          </li>
        ))}
      </ol>
      <fieldset className="grid gap-3 rounded-lg border border-neutre-300 bg-white p-3">
        <legend className="px-1 text-sm font-bold text-neutre-900">
          Qui contacter en premier ? (vide = toute la France, tous les métiers)
        </legend>
        <Field label="Départements (numéros séparés par des virgules)">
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
        <Field label="Métiers (cochez ; rien de coché = tous)">
          <div className="grid max-h-56 grid-cols-2 gap-x-3 gap-y-1 overflow-auto md:grid-cols-3">
            {metiers.map((m) => (
              <label key={m.id} className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={choisis.includes(m.id)}
                  onChange={(ev) =>
                    setChoisis(
                      ev.target.checked ? [...choisis, m.id] : choisis.filter((x) => x !== m.id),
                    )
                  }
                />
                {m.nom}
              </label>
            ))}
          </div>
        </Field>
        <p className="m-0 text-sm text-neutre-800">
          La cible ne vise que les nouveaux premiers contacts : les entreprises déjà contactées
          finissent leur séquence.
        </p>
      </fieldset>
      <p className="m-0 text-sm text-neutre-800">
        Calendrier :{' '}
        {quand.map((j, i) => (
          <span key={i}>
            {i ? ' → ' : ''}
            {j === 0 ? 'jour 0' : `jour ${j}`}
          </span>
        ))}
        . Les envois partent du lundi au vendredi, de 9 h à 17 h. Une étape dont la condition n’est
        pas remplie est sautée, son délai s’écoule comme si elle était partie. Les clics sont
        fiables ; les ouvertures sont indicatives.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondaire"
          disabled={etapes.length >= 6}
          onClick={() =>
            setEtapes([
              ...etapes.slice(0, -1),
              { ...etapes.at(-1)!, puisJours: 7 },
              { modele: 'prospection-relance-2', puisJours: 5, condition: 'toujours' },
            ])
          }
        >
          Ajouter une étape
        </Button>
        <Button
          type="button"
          variant="fantome"
          onClick={() => setEtapes(versSaisie(SEQUENCE_PRODUITS))}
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
              setErreurCible(lues.message);
              return Promise.resolve(lues.message);
            }
            setErreurCible(null);
            return enregistrerSequenceProspection({
              cible: { departements: lues.departements, metiers: choisis },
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
  );
}
