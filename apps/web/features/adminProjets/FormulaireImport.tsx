'use client';

import { analyserImportProjets } from '@ph/core/projets';
import { Badge, Button, Field, Select, Textarea } from '@ph/ui';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { importerProjetsAdmin } from './actions';

const ORIGINES = {
  equipe: 'Saisie de l’équipe',
  partenaire: 'Artisan partenaire',
  plan: 'Outil de plans (client)',
} as const;

/**
 * Import de projets collés depuis un tableur (une ligne par client, colonnes séparées par des
 * tabulations). L'aperçu est calculé ici ; le serveur refait l'analyse et crée les brouillons.
 */
export function FormulaireImport({ aujourdhui }: { aujourdhui: string }) {
  const router = useRouter();
  const [texte, setTexte] = useState('');
  const [origine, setOrigine] = useState<keyof typeof ORIGINES>('equipe');
  const [date, setDate] = useState(aujourdhui);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const lignes = useMemo(() => analyserImportProjets(texte), [texte]);
  const valides = lignes.filter((l) => !l.erreurs.length);

  const importer = async () => {
    setEnvoi(true);
    setErreur(null);
    const r = await importerProjetsAdmin({ texte, origine, date });
    setEnvoi(false);
    if (!r.ok) return setErreur(r.message);
    const { crees, ignorees } = r.data;
    const q = new URLSearchParams({ f: 'brouillon', importes: String(crees.length) });
    if (ignorees.length) q.set('sansCommune', ignorees.join(','));
    router.push(`/admin/projets?${q}` as Route);
  };

  return (
    <div className="grid gap-5">
      <Field
        label="Lignes à importer"
        aide="Copiez les lignes du tableur (Ctrl+C, Ctrl+V) : nom, email, téléphone, code postal, maison ou appartement, surface, chauffage, statut, travaux (pac, renovation-ampleur, isolation, chauffage, ventilation, solaire)."
      >
        <Textarea
          rows={10}
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          className="font-mono text-sm"
          spellCheck={false}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Origine des projets">
          <Select
            value={origine}
            onChange={(e) => setOrigine(e.target.value as keyof typeof ORIGINES)}
          >
            {Object.entries(ORIGINES).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Date de publication"
          aide="Modifiable ensuite pour tous d’un coup, tant qu’ils sont en brouillon."
        >
          <input
            type="date"
            value={date}
            max={aujourdhui}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-11 rounded-control border border-neutre-400 bg-blanc px-3 text-base"
          />
        </Field>
      </div>
      {lignes.length ? (
        <section aria-label="Aperçu" className="grid gap-2">
          <h2 className="m-0 text-lg">
            Aperçu : {valides.length} projet{valides.length > 1 ? 's' : ''} sur {lignes.length}{' '}
            ligne{lignes.length > 1 ? 's' : ''}
          </h2>
          <ul className="m-0 grid list-none gap-2 p-0">
            {lignes.map((l) => (
              <li
                key={l.ligne}
                className="grid gap-1 rounded-[12px] border border-trait bg-blanc p-3 text-sm"
              >
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <strong>
                    Ligne {l.ligne} · {l.titre}
                  </strong>
                  <Badge tone={l.erreurs.length ? 'danger' : 'succes'}>
                    {l.erreurs.length ? 'À corriger' : 'Prêt'}
                  </Badge>
                </span>
                <span className="text-neutre-700">
                  {l.nom || '—'} · {l.codePostal || '—'} · {l.metier}
                  {l.metiersSecondaires.length ? ` + ${l.metiersSecondaires.join(', ')}` : ''}
                </span>
                {l.erreurs.length ? (
                  <span className="text-danger">{l.erreurs.join(' ')}</span>
                ) : null}
                {l.ignores.length ? (
                  <span className="text-neutre-700">Travaux ignorés : {l.ignores.join(', ')}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {erreur ? (
        <p role="alert" className="m-0 text-sm text-danger">
          {erreur}
        </p>
      ) : null}
      <div>
        <Button disabled={envoi || !valides.length} onClick={() => void importer()}>
          {envoi
            ? 'Création en cours…'
            : `Créer ${valides.length} projet${valides.length > 1 ? 's' : ''} (brouillons)`}
        </Button>
      </div>
    </div>
  );
}
