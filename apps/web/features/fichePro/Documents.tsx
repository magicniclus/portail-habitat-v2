'use client';

import {
  derniersStatutsDocuments,
  LIBELLES_STATUT_DOCUMENT,
  LIBELLES_TYPE_DOCUMENT,
  type StatutDocument,
} from '@ph/core/espace-pro';
import { formatDate } from '@ph/core/format';
import { TYPES_DOCUMENT } from '@ph/core/schemas';
import type { DocumentPro } from '@ph/firebase/pro';
import { Badge, Banner, Select, type Tone } from '@ph/ui';
import { FileTextIcon, ShieldCheckIcon, UploadSimpleIcon } from '@phosphor-icons/react';
import { useId, useState, type ReactNode } from 'react';
import { useDepotDocument } from './useDepotDocument';

const TONS: Record<StatutDocument, Tone> = {
  en_attente: 'info',
  valide: 'succes',
  refuse: 'danger',
  expire: 'attention',
};

/** Pièces demandées pour la vérification de l'entreprise (D105) ; les autres sont facultatives. */
const PIECES = [
  { type: 'kbis', aide: 'Ou avis de situation au répertoire Sirene, de moins de 3 mois.' },
  { type: 'decennale', aide: 'Attestation en cours de validité, à votre nom.' },
] as const;
const AUTRES = TYPES_DOCUMENT.filter((t) => !PIECES.some((p) => p.type === t));

/** Bouton « Choisir un fichier » : l'envoi part dès la sélection, sans second clic. */
function ChoixFichier({
  libelle,
  texte,
  desactive,
  onFichier,
}: {
  libelle: string;
  texte: ReactNode;
  desactive: boolean;
  onFichier: (f: File) => void;
}) {
  const id = useId();
  return (
    <>
      <input
        id={id}
        type="file"
        aria-label={libelle}
        accept="application/pdf,image/jpeg,image/png"
        disabled={desactive}
        className="peer sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onFichier(f);
        }}
      />
      <label
        htmlFor={id}
        aria-hidden="true"
        className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-trait bg-blanc px-4 text-[15px] font-semibold peer-disabled:cursor-wait peer-disabled:opacity-60 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent hover:bg-neutre-50"
      >
        <UploadSimpleIcon size={18} aria-hidden="true" />
        {texte}
      </label>
    </>
  );
}

/**
 * Documents et assurances de Ma fiche (22/12/2026) : les deux pièces de la vérification (Kbis,
 * attestation décennale) en cartes avec leur état, une ligne pour les autres pièces, l'historique.
 */
export function Documents({
  artisanId,
  documents,
  peutDeposer,
}: {
  artisanId: string;
  documents: DocumentPro[];
  peutDeposer: boolean;
}) {
  const { deposer, enCours, message } = useDepotDocument(artisanId);
  const [autre, setAutre] = useState<string>(AUTRES[0] ?? 'rc_pro');
  const statuts = derniersStatutsDocuments(
    documents.map((d) => ({ type: d.type, statut: d.statut, le: d.deposeLe })),
  );
  const refus = (type: string) => documents.find((d) => d.type === type)?.motifRefus;

  return (
    <div className="grid gap-4">
      <p className="m-0 text-[15px] text-neutre-800">
        Envoyez ces deux pièces pour faire vérifier votre entreprise : votre fiche affiche alors «
        Entreprise vérifiée » et reste en ligne. Vérification sous 48 h ouvrées.
      </p>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
        {PIECES.map(({ type, aide }) => {
          const statut = statuts[type];
          const nom = LIBELLES_TYPE_DOCUMENT[type] ?? type;
          return (
            <li
              key={type}
              data-piece={type}
              className="grid content-start gap-2 rounded-[14px] border border-trait bg-neutre-50 p-4"
            >
              <p className="m-0 flex items-start justify-between gap-2">
                <strong className="flex items-center gap-2 text-[16px]">
                  {statut === 'valide' ? (
                    <ShieldCheckIcon
                      size={20}
                      weight="fill"
                      className="text-succes"
                      aria-hidden="true"
                    />
                  ) : (
                    <FileTextIcon size={20} aria-hidden="true" />
                  )}
                  {nom}
                </strong>
                <Badge tone={statut ? TONS[statut] : 'attention'}>
                  {statut ? LIBELLES_STATUT_DOCUMENT[statut] : 'À envoyer'}
                </Badge>
              </p>
              <p className="m-0 text-[13px] text-neutre-700">{aide}</p>
              {statut === 'refuse' && refus(type) ? (
                <p className="m-0 text-sm text-danger">Refusé : {refus(type)}</p>
              ) : null}
              {peutDeposer && statut !== 'valide' && statut !== 'en_attente' ? (
                <div>
                  <ChoixFichier
                    libelle={`Envoyer : ${nom}`}
                    texte={
                      enCours === type
                        ? 'Envoi…'
                        : statut
                          ? 'Envoyer un nouveau fichier'
                          : 'Choisir un fichier'
                    }
                    desactive={enCours !== null}
                    onFichier={(f) => void deposer(type, f)}
                  />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {message ? <Banner tone={message.ton}>{message.texte}</Banner> : null}
      {peutDeposer ? (
        <div className="flex flex-wrap items-end gap-3 border-t border-trait pt-4">
          <label className="grid min-w-[220px] flex-1 gap-1.5">
            <span className="text-[15px] font-semibold">
              Autre document <span className="font-normal text-neutre-700">(facultatif)</span>
            </span>
            <Select
              aria-label="Type de document"
              value={autre}
              onChange={(e) => setAutre(e.target.value)}
            >
              {AUTRES.map((t) => (
                <option key={t} value={t}>
                  {LIBELLES_TYPE_DOCUMENT[t]}
                </option>
              ))}
            </Select>
          </label>
          <ChoixFichier
            libelle="Envoyer un autre document"
            texte={enCours === autre ? 'Envoi…' : 'Choisir un fichier'}
            desactive={enCours !== null}
            onFichier={(f) => void deposer(autre, f)}
          />
        </div>
      ) : null}
      {documents.length ? (
        <ul aria-label="Documents envoyés" className="m-0 grid list-none gap-1.5 p-0">
          {documents.map((d) => (
            <li
              key={d.id}
              className="flex flex-wrap items-center justify-between gap-2 text-[14px] text-neutre-800"
            >
              <span className="min-w-0 break-all">
                {LIBELLES_TYPE_DOCUMENT[d.type] ?? d.type} · {d.nomFichier} ·{' '}
                {formatDate(d.deposeLe)}
              </span>
              <Badge tone={TONS[d.statut]}>{LIBELLES_STATUT_DOCUMENT[d.statut]}</Badge>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="m-0 text-[13px] text-neutre-700">PDF, JPEG ou PNG, 10 Mo au plus.</p>
    </div>
  );
}
