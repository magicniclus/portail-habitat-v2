'use client';

import { formatEuros } from '@ph/core/format';
import { LANDING_PROJETS } from '@ph/core/projets';
import { Banner, Button, Field, Input, Select, Textarea } from '@ph/ui';
import { HandshakeIcon } from '@phosphor-icons/react';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { routes } from '@/lib/routes';
import { posterJson } from '@/lib/posterJson';

type Mode = 'devis' | 'fichier';

/**
 * Proposition sur un projet à chiffrer (D95, PRJ-05) : un devis rédigé dans l'espace, ou son propre
 * devis en PDF, avec un message. La phrase du rendez-vous obligatoire est toujours visible.
 */
export function FormulaireProposition({
  numero,
  devis,
  remplace,
}: {
  numero: number;
  devis: { id: string; libelle: string; htCentimes: number }[];
  /** Une proposition existe déjà (pas encore présentée au client) : elle sera remplacée. */
  remplace: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(devis.length ? 'devis' : 'fichier');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const envoyer = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    setErreur(null);
    setEnvoi(true);
    let r: { ok: boolean; message?: string };
    if (mode === 'devis') {
      r = await posterJson('/api/pro/projets/devis', {
        numero,
        devisId: String(f.get('devisId') ?? ''),
        message: String(f.get('message') ?? ''),
      });
    } else {
      const fichier = f.get('fichier');
      if (!(fichier instanceof File) || !fichier.size) {
        setEnvoi(false);
        return setErreur('Choisissez votre devis au format PDF.');
      }
      f.set('numero', String(numero));
      const rep = await fetch('/api/pro/projets/fichier', { method: 'POST', body: f }).catch(
        () => null,
      );
      r = rep
        ? ((await rep.json().catch(() => ({ ok: false }))) as { ok: boolean; message?: string })
        : { ok: false, message: 'Connexion impossible : réessayez.' };
      if (rep?.status === 413) r = { ok: false, message: 'Le fichier doit faire 10 Mo au plus.' };
    }
    setEnvoi(false);
    if (!r.ok) return setErreur(r.message ?? 'L’envoi n’a pas abouti. Réessayez.');
    router.push(`${routes.proProjets}?envoye=${numero}` as Route);
  };

  const onglet = (m: Mode, libelle: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => setMode(m)}
      className="min-h-11 flex-1 cursor-pointer rounded-control border-0 px-3 text-[15px] font-semibold aria-selected:bg-blanc aria-selected:shadow-sm"
    >
      {libelle}
    </button>
  );

  return (
    <form onSubmit={(e) => void envoyer(e)} className="grid gap-4" aria-label="Ma proposition">
      <div role="tablist" className="flex gap-1 rounded-[12px] bg-neutre-100 p-1">
        {onglet('devis', 'Un devis de mon espace')}
        {onglet('fichier', 'Mon devis en PDF')}
      </div>
      {mode === 'devis' ? (
        devis.length ? (
          <Field label="Devis à envoyer">
            <Select name="devisId" required defaultValue={devis[0]!.id}>
              {devis.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.libelle} · {formatEuros(d.htCentimes, { suffixe: 'HT' })}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <p className="m-0 text-[15px] text-neutre-800">
            Vous n’avez pas encore de devis. Rédigez-le avec notre logiciel gratuit, puis revenez
            ici pour l’envoyer.
          </p>
        )
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Votre devis (PDF, 10 Mo au plus)">
            <Input name="fichier" type="file" accept="application/pdf,.pdf" required />
          </Field>
          <Field label="Montant HT du devis (€)">
            <Input name="montantHtEuros" inputMode="numeric" required pattern="\d+" />
          </Field>
        </div>
      )}
      <Link
        href={`${routes.proDevisNouveau}?projet=${numero}` as Route}
        className="w-fit text-[15px] font-semibold text-accent-700"
      >
        Rédiger un nouveau devis avec le logiciel gratuit
      </Link>
      <Field label="Message pour le client (facultatif)" aide="Vos disponibilités, vos questions…">
        <Textarea name="message" rows={4} maxLength={2000} />
      </Field>
      <p className="m-0 flex items-start gap-3 rounded-[12px] border border-accent-300 bg-accent-100 p-3 text-[15px] leading-[23px] font-semibold">
        <HandshakeIcon
          size={22}
          weight="bold"
          aria-hidden="true"
          className="flex-none text-accent-700"
        />
        {LANDING_PROJETS.rendezVous}
      </p>
      {erreur ? <Banner tone="danger">{erreur}</Banner> : null}
      <Button type="submit" taille="lg" disabled={envoi || (mode === 'devis' && !devis.length)}>
        {envoi ? 'Envoi…' : remplace ? 'Remplacer ma proposition' : 'Envoyer ma proposition'}
      </Button>
      <p className="m-0 text-center text-sm text-neutre-700">
        Gratuit · 5 % du montant HT seulement si le client signe, au premier versement.
      </p>
    </form>
  );
}
