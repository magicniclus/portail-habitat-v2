'use client';

import { LIBELLES_DELAI } from '@ph/core/projets';
import { Button, Field, Input, Select, Textarea } from '@ph/ui';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { GroupeMetiers } from '@/features/pro/metiers';
import { enregistrerProjetAdmin } from './actions';
import { ChampsClientProjet } from './ChampsClientProjet';

export interface ValeursProjet {
  projetId?: string;
  origine: 'plan' | 'partenaire' | 'equipe';
  demandeId?: string;
  titre: string;
  description: string;
  metier: string;
  metiersSecondaires: string[];
  pointsCles: string[];
  ville: string;
  codePostal: string;
  budgetMinEuros?: number;
  budgetMaxEuros?: number;
  delai: keyof typeof LIBELLES_DELAI;
  surfaceM2?: number;
  client: { nom: string; email?: string; telephone?: string; adresse?: string; notes?: string };
}

const ORIGINES = {
  plan: 'Outil de plans (client)',
  partenaire: 'Artisan partenaire',
  equipe: 'Saisie de l’équipe',
} as const;

const texte = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const facultatif = (f: FormData, k: string) => texte(f, k) || undefined;
const nombre = (f: FormData, k: string) => {
  const v = texte(f, k).replace(/\s/g, '');
  return v ? Number.parseInt(v, 10) : undefined;
};

/** Saisie d'un projet à chiffrer (D95) : public d'un côté, coordonnées du client de l'autre. */
export function FormulaireProjet({
  initial,
  groupes,
}: {
  initial?: ValeursProjet;
  groupes: GroupeMetiers[];
}) {
  const router = useRouter();
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const v = initial;

  const soumettre = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    setEnvoi(true);
    setErreur(null);
    const r = await enregistrerProjetAdmin({
      ...(v?.projetId ? { projetId: v.projetId } : {}),
      origine: texte(f, 'origine') as ValeursProjet['origine'],
      ...(facultatif(f, 'demandeId') ? { demandeId: facultatif(f, 'demandeId') } : {}),
      titre: texte(f, 'titre'),
      description: texte(f, 'description'),
      metier: texte(f, 'metier'),
      metiersSecondaires: f.getAll('metiersSecondaires').map(String).filter(Boolean),
      pointsCles: texte(f, 'pointsCles')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
      ville: texte(f, 'ville'),
      codePostal: texte(f, 'codePostal'),
      budgetMinEuros: nombre(f, 'budgetMin'),
      budgetMaxEuros: nombre(f, 'budgetMax'),
      delai: texte(f, 'delai') as ValeursProjet['delai'],
      surfaceM2: nombre(f, 'surface'),
      client: {
        nom: texte(f, 'clientNom'),
        email: facultatif(f, 'clientEmail'),
        telephone: facultatif(f, 'clientTelephone'),
        adresse: facultatif(f, 'clientAdresse'),
        notes: facultatif(f, 'clientNotes'),
      },
    });
    setEnvoi(false);
    if (!r.ok) return setErreur(r.message);
    router.push(`/admin/projets?id=${r.data.id}` as Route);
  };

  const options = groupes.map((g) => (
    <optgroup key={g.nom} label={g.nom}>
      {g.metiers.map((m) => (
        <option key={m.id} value={m.id}>
          {m.nom}
        </option>
      ))}
    </optgroup>
  ));

  return (
    <form onSubmit={(e) => void soumettre(e)} className="grid max-w-3xl gap-5">
      <fieldset className="grid gap-4 rounded-[14px] border border-trait bg-blanc p-4">
        <legend className="px-1 text-base font-bold">Ce que voient les artisans</legend>
        <Field label="Titre du projet">
          <Input name="titre" defaultValue={v?.titre} required maxLength={120} />
        </Field>
        <Field
          label="Description"
          aide="Ce qu’il faut savoir pour chiffrer. Jamais de nom, de rue, de téléphone ni d’email."
        >
          <Textarea name="description" defaultValue={v?.description} required rows={5} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type de travaux">
            <Select name="metier" defaultValue={v?.metier ?? ''} required>
              <option value="" disabled>
                Choisir un métier
              </option>
              {options}
            </Select>
          </Field>
          <Field label="Autre métier concerné (facultatif)">
            <Select name="metiersSecondaires" defaultValue={v?.metiersSecondaires[0] ?? ''}>
              <option value="">Aucun</option>
              {options}
            </Select>
          </Field>
          <Field label="Code postal">
            <Input
              name="codePostal"
              defaultValue={v?.codePostal}
              required
              inputMode="numeric"
              pattern="\d{5}"
            />
          </Field>
          <Field label="Ville">
            <Input name="ville" defaultValue={v?.ville} required />
          </Field>
          <Field label="Budget minimum (€, facultatif)">
            <Input name="budgetMin" defaultValue={v?.budgetMinEuros} inputMode="numeric" />
          </Field>
          <Field label="Budget maximum (€, facultatif)">
            <Input name="budgetMax" defaultValue={v?.budgetMaxEuros} inputMode="numeric" />
          </Field>
          <Field label="Délai souhaité">
            <Select name="delai" defaultValue={v?.delai ?? 'de_1_a_3_mois'}>
              {Object.entries(LIBELLES_DELAI).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Surface (m², facultatif)">
            <Input name="surface" defaultValue={v?.surfaceM2} inputMode="numeric" />
          </Field>
        </div>
        <Field
          label="Points clés (un par ligne, facultatif)"
          aide="« Logement occupé », « Accès par escalier »…"
        >
          <Textarea name="pointsCles" defaultValue={v?.pointsCles.join('\n')} rows={3} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Origine du projet">
            <Select name="origine" defaultValue={v?.origine ?? 'equipe'}>
              {Object.entries(ORIGINES).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Demande d’origine (identifiant, facultatif)">
            <Input name="demandeId" defaultValue={v?.demandeId} />
          </Field>
        </div>
      </fieldset>

      <ChampsClientProjet client={v?.client} />

      {erreur ? (
        <p role="alert" className="m-0 text-sm font-semibold text-danger">
          {erreur}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={envoi}>
          {v?.projetId ? 'Enregistrer les modifications' : 'Créer le projet (brouillon)'}
        </Button>
        <Button type="button" variant="secondaire" onClick={() => router.back()}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
