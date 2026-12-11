'use client';

import { LIBELLES_CANDIDATURE, type StatutCandidature } from '@ph/core/projets';
import { Badge, Button } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { gesteCandidatureAdmin, modererCandidatureAdmin } from './actions';

export interface CandidatureVue {
  artisanId: string;
  nomEntreprise: string;
  lots: string[];
  message: string;
  statut: StatutCandidature;
  partenaire: boolean;
  moderee: boolean;
  /** Dates déjà formatées (« il y a 2 h », « 10/12/2026 »). */
  presentee: string;
  validee?: string;
  envoyee?: string;
  vue?: string;
  contacte?: string;
}

type Geste = 'valider' | 'envoyer' | 'vue' | 'contacte' | 'retirer';
const TONS: Record<StatutCandidature, 'neutre' | 'succes' | 'attention'> = {
  presentee: 'neutre',
  vue: 'attention',
  contacte: 'succes',
  retiree: 'neutre',
};

/** Une candidature : fiche, mot pour le client (modérable) et gestes de l'équipe. */
function Candidature({
  projetId,
  c,
  peutGerer,
}: {
  projetId: string;
  c: CandidatureVue;
  peutGerer: boolean;
}) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [edition, setEdition] = useState(false);
  const [message, setMessage] = useState(c.message);
  const ids = { projetId, artisanId: c.artisanId };
  const faire = async (p: Promise<{ ok: boolean; message?: string }>) => {
    setEnvoi(true);
    const r = await p;
    setEnvoi(false);
    setErreur(r.ok ? null : (r.message ?? 'Action impossible.'));
    return r.ok;
  };
  const geste = (g: Geste) => {
    if (g === 'retirer' && !confirm(`Retirer la candidature de ${c.nomEntreprise} ?`)) return;
    void faire(gesteCandidatureAdmin({ ...ids, geste: g }));
  };
  const retiree = c.statut === 'retiree';
  const historique = [
    `présentée ${c.presentee}`,
    c.validee && `validée ${c.validee}`,
    c.envoyee && `envoyée au client ${c.envoyee}`,
    c.vue && `vue ${c.vue}`,
    c.contacte && `contactée ${c.contacte}`,
  ].filter(Boolean);
  return (
    <li
      data-candidature={c.artisanId}
      className="grid gap-2 rounded-[14px] border border-trait bg-blanc p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <strong>{c.nomEntreprise}</strong>
        {c.partenaire ? <Badge tone="succes">Partenaire</Badge> : null}
        <Badge tone={TONS[c.statut]}>{LIBELLES_CANDIDATURE[c.statut]}</Badge>
        {c.validee ? null : retiree ? null : <Badge tone="attention">À valider</Badge>}
        <Link
          href={`/admin/artisans?id=${c.artisanId}` as Route}
          className="ml-auto text-sm font-semibold text-accent-700"
        >
          Voir la fiche
        </Link>
      </div>
      {edition ? (
        <div className="grid gap-2">
          <label className="grid gap-1 text-sm font-semibold">
            Mot pour le client
            <textarea
              value={message}
              maxLength={300}
              rows={3}
              onChange={(e) => setMessage(e.target.value)}
              className="rounded-control border border-neutre-400 p-2 text-base font-normal"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={envoi}
              onClick={() =>
                void faire(modererCandidatureAdmin({ ...ids, message })).then(
                  (ok) => ok && setEdition(false),
                )
              }
            >
              Enregistrer
            </Button>
            <Button variant="secondaire" disabled={envoi} onClick={() => setEdition(false)}>
              Annuler
            </Button>
          </div>
        </div>
      ) : c.message ? (
        <p className="m-0 text-[15px] whitespace-pre-line">
          « {c.message} »{c.moderee ? <em className="text-sm text-neutre-700"> (modéré)</em> : null}
        </p>
      ) : (
        <p className="m-0 text-sm text-neutre-700">Sans message.</p>
      )}
      <p className="m-0 text-[13px] text-neutre-700">{historique.join(' · ')}</p>
      {peutGerer && !retiree && !edition ? (
        <div className="flex flex-wrap gap-2">
          {c.validee ? null : (
            <Button disabled={envoi} onClick={() => geste('valider')}>
              Valider
            </Button>
          )}
          {c.validee && !c.envoyee ? (
            <Button variant="secondaire" disabled={envoi} onClick={() => geste('envoyer')}>
              Marquer envoyée
            </Button>
          ) : null}
          {c.envoyee && c.statut === 'presentee' ? (
            <Button variant="secondaire" disabled={envoi} onClick={() => geste('vue')}>
              Vue par le client
            </Button>
          ) : null}
          {c.envoyee && c.statut !== 'contacte' ? (
            <Button variant="secondaire" disabled={envoi} onClick={() => geste('contacte')}>
              Le client a contacté
            </Button>
          ) : null}
          <Button variant="secondaire" disabled={envoi} onClick={() => setEdition(true)}>
            Modérer le message
          </Button>
          <Button variant="secondaire" disabled={envoi} onClick={() => geste('retirer')}>
            Retirer
          </Button>
        </div>
      ) : null}
      {erreur ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {erreur}
        </p>
      ) : null}
    </li>
  );
}

/** Candidatures d'un projet, par lot, dans l'ordre où le client les verra (partenaires d'abord). */
export function CandidaturesAdmin({
  projetId,
  lots,
  candidatures,
  peutGerer,
}: {
  projetId: string;
  lots: { id: string; nom: string; presentees: number; limite: number }[];
  candidatures: CandidatureVue[];
  peutGerer: boolean;
}) {
  const retirees = candidatures.filter((c) => c.statut === 'retiree');
  return (
    <section aria-label="Candidatures" className="grid gap-4">
      <h3 className="m-0 text-lg">
        Candidatures ({candidatures.length - retirees.length})
        <span className="block text-sm font-normal text-neutre-700">
          Par lot, partenaires d’abord : l’ordre dans lequel le client les verra.
        </span>
      </h3>
      {lots.map((lot) => {
        const liste = candidatures.filter((c) => c.statut !== 'retiree' && c.lots.includes(lot.id));
        return (
          <div key={lot.id} data-lot-admin={lot.id} className="grid gap-2">
            <h4 className="m-0 flex items-center gap-2 text-base">
              {lot.nom}
              <span className="text-sm font-semibold text-neutre-700">
                {lot.presentees}/{lot.limite} fiches
              </span>
            </h4>
            {liste.length ? (
              <ul className="m-0 grid list-none gap-2 p-0">
                {liste.map((c) => (
                  <Candidature key={c.artisanId} projetId={projetId} c={c} peutGerer={peutGerer} />
                ))}
              </ul>
            ) : (
              <p className="m-0 rounded-[12px] border border-dashed border-neutre-400 p-3 text-center text-sm text-neutre-700">
                Aucune fiche présentée pour ce lot.
              </p>
            )}
          </div>
        );
      })}
      {retirees.length ? (
        <details className="grid gap-2">
          <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold">
            Candidatures retirées ({retirees.length})
          </summary>
          <ul className="m-0 grid list-none gap-2 p-0">
            {retirees.map((c) => (
              <Candidature key={c.artisanId} projetId={projetId} c={c} peutGerer={false} />
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
