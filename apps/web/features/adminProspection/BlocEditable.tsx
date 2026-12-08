'use client';

import type { BlocEdite } from '@ph/core/prospection';
import { Button, Field, Input, Select, Textarea } from '@ph/ui';
import { useState } from 'react';
import { envoyerImageEmailProspection } from './actionsEmails';
import { reduireImage } from './reduireImage';

export const LIBELLES_BLOC: Record<BlocEdite['type'], string> = {
  titre: 'Titre',
  sousTitre: 'Sous-titre',
  paragraphe: 'Texte',
  bouton: 'Bouton',
  image: 'Image',
  alerte: 'Encadré',
  note: 'Petit texte',
  separateur: 'Séparateur',
};

/** Un bloc de l'email : ses champs, et de quoi le monter, le descendre ou le retirer. */
export function BlocEditable({
  bloc,
  onChange,
  onMonter,
  onDescendre,
  onRetirer,
}: {
  bloc: BlocEdite;
  onChange: (b: BlocEdite) => void;
  onMonter: () => void;
  onDescendre: () => void;
  onRetirer: () => void;
}) {
  const [envoi, setEnvoi] = useState<string | null>(null);
  const deposer = async (fichier: File | undefined) => {
    if (!fichier || bloc.type !== 'image') return;
    setEnvoi('Envoi en cours…');
    try {
      const r = await envoyerImageEmailProspection(await reduireImage(fichier));
      if ('url' in r && r.url) {
        onChange({ ...bloc, url: r.url });
        setEnvoi('Image ajoutée.');
      } else setEnvoi(('erreur' in r && r.erreur) || 'Envoi impossible.');
    } catch {
      setEnvoi('Cette image ne peut pas être lue.');
    }
  };
  return (
    <li className="grid gap-2 rounded-lg border border-neutre-300 bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-xs font-semibold uppercase tracking-wide text-neutre-700">
          {LIBELLES_BLOC[bloc.type]}
        </p>
        <div className="flex gap-1">
          <Button type="button" variant="secondaire" onClick={onMonter} aria-label="Monter le bloc">
            ↑
          </Button>
          <Button
            type="button"
            variant="secondaire"
            onClick={onDescendre}
            aria-label="Descendre le bloc"
          >
            ↓
          </Button>
          <Button
            type="button"
            variant="secondaire"
            onClick={onRetirer}
            aria-label="Retirer le bloc"
          >
            ✕
          </Button>
        </div>
      </div>
      {bloc.type === 'separateur' ? null : bloc.type === 'image' ? (
        <>
          <Field label="Envoyer une image depuis votre ordinateur (JPEG ou PNG)">
            <input
              type="file"
              accept="image/jpeg,image/png"
              className="min-h-11 cursor-pointer text-base"
              onChange={(e) => void deposer(e.target.files?.[0])}
            />
          </Field>
          {envoi ? (
            <p role="status" className="m-0 text-sm text-neutre-800">
              {envoi}
            </p>
          ) : null}
          <Field label="Ou l’adresse d’une image déjà en ligne (https)">
            <Input
              value={bloc.url}
              placeholder="https://…"
              onChange={(e) => onChange({ ...bloc, url: e.target.value })}
            />
          </Field>
          <Field label="Texte alternatif (lu quand l’image ne s’affiche pas)">
            <Input value={bloc.alt} onChange={(e) => onChange({ ...bloc, alt: e.target.value })} />
          </Field>
        </>
      ) : bloc.type === 'bouton' ? (
        <>
          <Field label="Texte du bouton">
            <Input
              value={bloc.texte}
              onChange={(e) => onChange({ ...bloc, texte: e.target.value })}
            />
          </Field>
          <Field label="Lien (« {{lien}} » = la fiche de l’entreprise)">
            <Input value={bloc.url} onChange={(e) => onChange({ ...bloc, url: e.target.value })} />
          </Field>
        </>
      ) : (
        <>
          {bloc.type === 'alerte' ? (
            <Field label="Style de l’encadré">
              <Select
                value={bloc.ton}
                onChange={(e) =>
                  onChange({ ...bloc, ton: e.target.value as 'info' | 'ok' | 'warn' })
                }
              >
                <option value="info">Information</option>
                <option value="ok">Positif</option>
                <option value="warn">Attention</option>
              </Select>
            </Field>
          ) : null}
          <Textarea
            aria-label={LIBELLES_BLOC[bloc.type]}
            rows={bloc.type === 'paragraphe' ? 4 : 2}
            value={bloc.texte}
            onChange={(e) => onChange({ ...bloc, texte: e.target.value })}
          />
        </>
      )}
    </li>
  );
}
