'use client';

import { libelleDureeCode, type DureeCode } from '@ph/core/admin';
import { formatDate } from '@ph/core/format';
import type { FinancesAdmin } from '@ph/firebase/admin-serveur';
import { Button, Field, Input, Select } from '@ph/ui';
import { useState, useTransition } from 'react';
import { creerCodePromo, desactiverCodePromo } from './actionsCodes';

const ligne =
  'flex flex-wrap items-center justify-between gap-2 border-t border-trait py-2.5 text-sm';

/**
 * Finances › Codes promo (PAIEMENTS §4 bis) : création d'un code saisi par l'artisan sur la page
 * de paiement Stripe, liste et désactivation. Sans `promos.gerer`, la liste seule.
 */
export function CodesPromoAdmin({
  codes,
  peutGerer,
}: {
  codes: FinancesAdmin['codesPromo'];
  peutGerer: boolean;
}) {
  return (
    <div className="grid gap-4 py-3">
      {peutGerer ? <FormulaireCode /> : null}
      <ul aria-label="Codes promo" className="m-0 list-none p-0">
        {codes.length ? null : (
          <li className="py-2.5 text-sm text-neutre-700">Aucun code promo.</li>
        )}
        {codes.map((c) => (
          <li key={c.code} className={ligne}>
            <span>
              <strong>{c.code}</strong> · −{c.pourcentage} % ·{' '}
              {libelleDureeCode(c.duree, c.dureeMois ?? undefined)}
              {c.source === 'admin' ? ' · toutes formules' : ` · ${c.produits.join(', ')}`}
              {c.expireLe ? ` · jusqu’au ${formatDate(c.expireLe - 1)}` : ''}
              {c.actif ? '' : ' · désactivé'}
            </span>
            <span className="flex items-center gap-3">
              {c.utilisations}
              {c.max ? ` / ${c.max}` : ''} utilisations
              {peutGerer && c.actif && c.source === 'admin' ? <Desactiver code={c.code} /> : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FormulaireCode() {
  const [duree, setDuree] = useState<DureeCode>('forever');
  const [erreur, setErreur] = useState<string | null>(null);
  const [cree, setCree] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const envoyer = (form: FormData) => {
    const nombre = (n: string) => (form.get(n) ? Number(form.get(n)) : undefined);
    const code = String(form.get('code') ?? '')
      .trim()
      .toUpperCase();
    const expireLe = String(form.get('expireLe') ?? '') || undefined;
    demarrer(async () => {
      const r = await creerCodePromo({
        code,
        pourcentage: nombre('pourcentage'),
        duree,
        ...(duree === 'repeating' ? { dureeMois: nombre('dureeMois') } : {}),
        ...(nombre('maxUtilisations') ? { maxUtilisations: nombre('maxUtilisations') } : {}),
        ...(expireLe ? { expireLe } : {}),
      });
      setErreur(r);
      setCree(r ? null : code);
    });
  };
  return (
    <form
      action={envoyer}
      aria-label="Nouveau code promo"
      className="grid gap-3 rounded-[12px] bg-neutre-50 p-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      <Field label="Code" aide="4 à 24 lettres ou chiffres" requis>
        <Input name="code" required minLength={4} maxLength={24} placeholder="TEST100" />
      </Field>
      <Field label="Réduction (%)" requis>
        <Input name="pourcentage" type="number" min={1} max={100} defaultValue={100} required />
      </Field>
      <Field label="Durée de la réduction">
        <Select value={duree} onChange={(e) => setDuree(e.target.value as DureeCode)}>
          <option value="forever">Toujours</option>
          <option value="repeating">Plusieurs mois</option>
          <option value="once">1er mois seulement</option>
        </Select>
      </Field>
      {duree === 'repeating' ? (
        <Field label="Nombre de mois" requis>
          <Input name="dureeMois" type="number" min={1} max={36} defaultValue={3} required />
        </Field>
      ) : null}
      <Field label="Utilisations maximum" aide="Vide : sans limite">
        <Input name="maxUtilisations" type="number" min={1} max={10000} defaultValue={20} />
      </Field>
      <Field label="Dernier jour d’utilisation" aide="Vide : sans date de fin">
        <Input name="expireLe" type="date" />
      </Field>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-full">
        <Button type="submit" disabled={enCours}>
          {enCours ? 'Création…' : 'Créer le code'}
        </Button>
        {erreur ? (
          <span role="alert" className="text-sm text-danger">
            {erreur}
          </span>
        ) : null}
        {cree ? (
          <span role="status" className="text-sm text-succes">
            Code {cree} créé : à saisir sur la page de paiement, dans « Ajouter un code promo ».
          </span>
        ) : null}
      </div>
    </form>
  );
}

function Desactiver({ code }: { code: string }) {
  const [enCours, demarrer] = useTransition();
  const [erreur, setErreur] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={enCours}
        onClick={() => {
          if (!window.confirm(`Désactiver le code ${code} ? Il ne pourra plus être utilisé.`))
            return;
          demarrer(async () => setErreur(await desactiverCodePromo(code)));
        }}
        className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-sm text-danger underline"
      >
        Désactiver
      </button>
      {erreur ? (
        <span role="alert" className="text-sm text-danger">
          {erreur}
        </span>
      ) : null}
    </>
  );
}
