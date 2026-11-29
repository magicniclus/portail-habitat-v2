'use client';

import { formatEuros } from '@ph/core/format';
import { commissionCentimes } from '@ph/core/projets';
import { Badge, Button, Field, Input } from '@ph/ui';
import { useState } from 'react';
import { deciderPropositionAdmin, signaturePropositionAdmin } from './actions';

export interface PropositionVue {
  artisanId: string;
  nomEntreprise: string;
  montantHtCentimes: number;
  message: string;
  statut: string;
  correspondance: number;
  envoyee: string;
  lienPdf: string;
  lienFiche: string;
  signature?: {
    montantSigneHtCentimes: number;
    commissionCentimes: number;
    commissionStatut: string;
  };
}

const STATUTS: Record<string, string> = {
  envoyee: 'À étudier',
  transmise: 'Présentée au client',
  retenue: 'Retenue',
  non_retenue: 'Non retenue',
  retiree: 'Retirée',
};
const COMMISSION: Record<string, string> = {
  a_venir: 'à venir (au premier versement du client)',
  due: 'due',
  versee: 'versée',
};
const ton = (c: number) => (c >= 70 ? 'succes' : c >= 40 ? 'attention' : 'neutre');

/** Une proposition (D95) : présenter au client, retenir ou non, puis suivre la commission. */
export function PropositionAdmin({
  projetId,
  p,
  peutGerer,
  confiePar,
}: {
  projetId: string;
  p: PropositionVue;
  peutGerer: boolean;
  /** Projet confié par une entreprise : c'est elle qui choisit, l'équipe filtre seulement. */
  confiePar?: string | undefined;
}) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [montant, setMontant] = useState(String(Math.round(p.montantHtCentimes / 100)));
  const ids = { projetId, artisanId: p.artisanId };
  const faire = async (r: Promise<{ ok: boolean; message?: string }>) => {
    const x = await r;
    setErreur(x.ok ? null : (x.message ?? 'Action impossible.'));
  };
  const decider = (decision: 'transmise' | 'retenue' | 'non_retenue') =>
    void faire(deciderPropositionAdmin({ ...ids, decision }));
  const signer = (etape: 'signee' | 'premier_versement' | 'commission_versee') =>
    void faire(
      signaturePropositionAdmin({
        ...ids,
        etape,
        ...(etape === 'signee' ? { montantSigneHtEuros: Number.parseInt(montant || '0', 10) } : {}),
      }),
    );
  const estime = commissionCentimes(Number.parseInt(montant || '0', 10) * 100);

  return (
    <li className="grid gap-3 rounded-[12px] border border-trait bg-blanc p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <a href={p.lienFiche} className="font-bold text-texte">
          {p.nomEntreprise}
        </a>
        <span className="flex flex-wrap gap-2">
          <Badge tone={ton(p.correspondance)}>Correspondance {p.correspondance} %</Badge>
          <Badge tone="neutre">
            {confiePar && p.statut === 'transmise'
              ? `Présentée à ${confiePar}`
              : (STATUTS[p.statut] ?? p.statut)}
          </Badge>
        </span>
      </div>
      <p className="m-0 text-sm text-neutre-800">
        {formatEuros(p.montantHtCentimes, { suffixe: 'HT' })} · envoyée {p.envoyee} ·{' '}
        <a href={p.lienPdf} className="font-semibold text-accent-700">
          Télécharger le devis (PDF)
        </a>
      </p>
      {p.message ? <p className="m-0 text-sm whitespace-pre-line">{p.message}</p> : null}
      {peutGerer && p.statut !== 'retiree' ? (
        <div className="flex flex-wrap gap-2">
          {p.statut === 'envoyee' ? (
            <Button taille="sm" onClick={() => decider('transmise')}>
              {confiePar ? `Présenter à ${confiePar}` : 'Présenter au client'}
            </Button>
          ) : null}
          {p.statut !== 'retenue' && !confiePar ? (
            <Button taille="sm" variant="secondaire" onClick={() => decider('retenue')}>
              Retenue
            </Button>
          ) : null}
          {p.statut !== 'non_retenue' ? (
            <Button taille="sm" variant="secondaire" onClick={() => decider('non_retenue')}>
              Non retenue
            </Button>
          ) : null}
        </div>
      ) : null}
      {peutGerer && p.statut === 'retenue' ? (
        <div className="grid gap-2 rounded-[10px] bg-neutre-50 p-3">
          {p.signature ? (
            <p className="m-0 text-sm">
              Signé {formatEuros(p.signature.montantSigneHtCentimes, { suffixe: 'HT' })} ·
              commission {formatEuros(p.signature.commissionCentimes)} (5 %) :{' '}
              <strong>{COMMISSION[p.signature.commissionStatut]}</strong>
            </p>
          ) : (
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Montant HT signé (€)">
                <Input
                  value={montant}
                  onChange={(e) => setMontant(e.target.value)}
                  inputMode="numeric"
                />
              </Field>
              <Button taille="sm" onClick={() => signer('signee')}>
                Marquer signé · commission {formatEuros(estime)}
              </Button>
            </div>
          )}
          {p.signature?.commissionStatut === 'a_venir' ? (
            <Button taille="sm" variant="secondaire" onClick={() => signer('premier_versement')}>
              Premier versement du client reçu
            </Button>
          ) : null}
          {p.signature?.commissionStatut === 'due' ? (
            <Button taille="sm" variant="secondaire" onClick={() => signer('commission_versee')}>
              Commission versée par l’artisan
            </Button>
          ) : null}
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
