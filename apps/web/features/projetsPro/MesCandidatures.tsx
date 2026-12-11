'use client';

import {
  LIBELLES_CANDIDATURE,
  verifierMessageCandidature,
  type StatutCandidature,
} from '@ph/core/projets';
import { Badge, Button } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { useState } from 'react';
import { routes } from '@/lib/routes';
import { changerMonMessage, retirerMaCandidature } from './actionsCandidature';
import { ChampMessage } from './BlocCandidature';

export interface LigneCandidature {
  numero: number;
  titre: string;
  lieu: string;
  lots: string[];
  message: string;
  statut: StatutCandidature;
  presenteeLe: number;
  envoyee: boolean;
  ouvert: boolean;
}

const DATE = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Paris',
});

/** Une candidature : statut ; tant que la fiche n'est pas envoyée au client, changer le mot ou se retirer. */
function Ligne({ c }: { c: LigneCandidature }) {
  const [edition, setEdition] = useState(false);
  const [message, setMessage] = useState(c.message);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const modifiable = c.statut === 'presentee' && !c.envoyee;
  const statut =
    c.statut === 'presentee' && !c.ouvert ? 'Projet fermé' : LIBELLES_CANDIDATURE[c.statut];
  const enregistrer = async () => {
    setEnCours(true);
    const r = await changerMonMessage({ numero: c.numero, message });
    setEnCours(false);
    if (r.ok) setEdition(false);
    else setErreur(r.message);
  };
  const retirer = async () => {
    if (!window.confirm('Retirer votre candidature ? Votre place sera libérée.')) return;
    setEnCours(true);
    const r = await retirerMaCandidature({ numero: c.numero });
    setEnCours(false);
    if (!r.ok) setErreur(r.message);
  };
  return (
    <li className="grid gap-2 rounded-[14px] border border-trait bg-blanc p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`${routes.proProjets}/${c.numero}` as Route}
          className="font-semibold text-texte"
        >
          {c.titre}
        </Link>
        <Badge tone={c.statut === 'contacte' ? 'succes' : c.statut === 'vue' ? 'info' : 'neutre'}>
          {statut}
        </Badge>
      </div>
      <p className="m-0 text-[14px] text-neutre-700">
        {c.lieu} · {c.lots.join(', ')} · {DATE.format(c.presenteeLe)}
      </p>
      {edition ? (
        <div className="grid gap-2">
          <ChampMessage
            valeur={message}
            onChange={setMessage}
            erreur={message ? verifierMessageCandidature(message) : null}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={enCours || Boolean(verifierMessageCandidature(message))}
              onClick={() => void enregistrer()}
            >
              Enregistrer
            </Button>
            <Button type="button" variant="secondaire" onClick={() => setEdition(false)}>
              Annuler
            </Button>
          </div>
        </div>
      ) : (
        <p className="m-0 text-[15px] text-neutre-800">
          {c.message ? `« ${c.message} »` : 'Sans message'}
        </p>
      )}
      {modifiable && !edition ? (
        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => setEdition(true)}
            className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-[14px] font-semibold text-accent-700 underline"
          >
            Modifier mon message
          </button>
          <button
            type="button"
            disabled={enCours}
            onClick={() => void retirer()}
            className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-[14px] font-semibold text-neutre-800 underline"
          >
            Retirer ma candidature
          </button>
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

/** Espace pro › Mes candidatures (10/12/2026). */
export function MesCandidatures({ lignes }: { lignes: LigneCandidature[] }) {
  if (!lignes.length)
    return (
      <p className="m-0 text-neutre-800">
        Vous n’avez encore présenté votre fiche sur aucun projet.
      </p>
    );
  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {lignes.map((c) => (
        <Ligne key={c.numero} c={c} />
      ))}
    </ul>
  );
}
