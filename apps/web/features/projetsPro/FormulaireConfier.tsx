'use client';

import { LIBELLES_DELAI } from '@ph/core/projets';
import { Button, Field, Input, Select, Textarea } from '@ph/ui';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { GroupeMetiers } from '@/features/pro/metiers';
import { confierProjetPro } from './actionsConfies';

const texte = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const facultatif = (f: FormData, k: string) => texte(f, k) || undefined;
const nombre = (f: FormData, k: string) => {
  const v = texte(f, k).replace(/\s/g, '');
  return v ? Number.parseInt(v, 10) : undefined;
};

/**
 * Confier un projet de son client pour qu'on lui trouve un partenaire (PROJETS §7) : gratuit ;
 * seul le partenaire retenu verse 5 %. Relu par l'équipe avant publication.
 */
export function FormulaireConfier({ groupes }: { groupes: GroupeMetiers[] }) {
  const router = useRouter();
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const soumettre = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    setEnvoi(true);
    setErreur(null);
    const r = await confierProjetPro({
      titre: texte(f, 'titre'),
      description: texte(f, 'description'),
      metier: texte(f, 'metier'),
      codePostal: texte(f, 'codePostal'),
      ville: texte(f, 'ville'),
      budgetMinEuros: nombre(f, 'budgetMin'),
      budgetMaxEuros: nombre(f, 'budgetMax'),
      delai: texte(f, 'delai') as keyof typeof LIBELLES_DELAI,
      surfaceM2: nombre(f, 'surface'),
      client: {
        nom: texte(f, 'clientNom'),
        email: facultatif(f, 'clientEmail'),
        telephone: facultatif(f, 'clientTelephone'),
        adresse: facultatif(f, 'clientAdresse'),
      },
    });
    setEnvoi(false);
    if (!r.ok) return setErreur(r.message);
    router.push(`/pro/projets-a-chiffrer/confies?confie=${r.data.numero}` as Route);
  };

  return (
    <form onSubmit={(e) => void soumettre(e)} className="grid max-w-3xl gap-5">
      <fieldset className="grid gap-4 rounded-[14px] border border-trait bg-blanc p-4">
        <legend className="px-1 text-base font-bold">Le projet</legend>
        <Field
          label="Titre du projet"
          aide="Par exemple « Tableau électrique d’une maison de 90 m² »."
        >
          <Input name="titre" required maxLength={120} />
        </Field>
        <Field
          label="Description des travaux"
          aide="Ce qu’il faut savoir pour chiffrer. Elle est publiée : ni nom, ni rue, ni téléphone."
        >
          <Textarea name="description" required rows={5} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Métier recherché">
            <Select name="metier" defaultValue="" required>
              <option value="" disabled>
                Choisir un métier
              </option>
              {groupes.map((g) => (
                <optgroup key={g.nom} label={g.nom}>
                  {g.metiers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nom}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </Field>
          <Field label="Délai souhaité">
            <Select name="delai" defaultValue="de_1_a_3_mois">
              {Object.entries(LIBELLES_DELAI).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Code postal du chantier">
            <Input name="codePostal" required inputMode="numeric" pattern="\d{5}" />
          </Field>
          <Field label="Ville">
            <Input name="ville" required />
          </Field>
          <Field label="Budget du client (€, facultatif)">
            <Input name="budgetMax" inputMode="numeric" />
          </Field>
          <Field label="Surface (m², facultatif)">
            <Input name="surface" inputMode="numeric" />
          </Field>
        </div>
      </fieldset>
      <fieldset className="grid gap-4 rounded-[14px] border border-trait bg-neutre-50 p-4">
        <legend className="px-1 text-base font-bold">Votre client (jamais publié)</legend>
        <p className="m-0 text-sm text-neutre-800">
          Donné seulement au partenaire que vous choisirez, pour qu’il prenne rendez-vous.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom du client">
            <Input name="clientNom" required autoComplete="off" />
          </Field>
          <Field label="Téléphone (facultatif)">
            <Input name="clientTelephone" type="tel" autoComplete="off" />
          </Field>
          <Field label="Email (facultatif)">
            <Input name="clientEmail" type="email" autoComplete="off" />
          </Field>
          <Field label="Adresse du chantier (facultatif)">
            <Input name="clientAdresse" autoComplete="off" />
          </Field>
        </div>
      </fieldset>
      {erreur ? (
        <p role="alert" className="m-0 text-sm font-semibold text-danger">
          {erreur}
        </p>
      ) : null}
      <div>
        <Button type="submit" disabled={envoi}>
          {envoi ? 'Envoi…' : 'Confier ce projet'}
        </Button>
      </div>
    </form>
  );
}
