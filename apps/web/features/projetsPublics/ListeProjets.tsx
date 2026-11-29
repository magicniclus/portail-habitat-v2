'use client';

import type { VuePubliqueProjet } from '@ph/core/projets';
import { Field, Select } from '@ph/ui';
import { useMemo, useState } from 'react';
import { CarteProjet } from './CarteProjet';

/**
 * Projets publiés, filtrables par métier et par département (listes natives, MOBILE §5). Les
 * ouverts d'abord ; les clôturés restent visibles comme références.
 */
export function ListeProjets({ projets }: { projets: VuePubliqueProjet[] }) {
  const [metier, setMetier] = useState('');
  const [departement, setDepartement] = useState('');
  const metiers = useMemo(
    () =>
      // Métier principal et métiers secondaires : un projet « électricité, placo, peinture… »
      // apparaît sous chacun de ses métiers.
      [
        ...new Map(
          projets.flatMap((p) => [
            [p.metierId, p.metier] as const,
            ...p.metiersSecondaires.map((nom, i) => [p.metiersIds[i + 1]!, nom] as const),
          ]),
        ).entries(),
      ].sort((a, b) => a[1].localeCompare(b[1], 'fr')),
    [projets],
  );
  const departements = useMemo(
    () => [...new Set(projets.map((p) => p.departement))].sort(),
    [projets],
  );
  const visibles = projets.filter(
    (p) =>
      (!metier || p.metiersIds.includes(metier)) && (!departement || p.departement === departement),
  );
  const ouverts = visibles.filter((p) => p.ouvert);
  const clotures = visibles.filter((p) => !p.ouvert);

  return (
    <div className="grid gap-6">
      <div className="grid gap-3 sm:grid-cols-2 md:max-w-[640px]">
        <Field label="Type de travaux">
          <Select value={metier} onChange={(e) => setMetier(e.target.value)}>
            <option value="">Tous les travaux</option>
            {metiers.map(([id, nom]) => (
              <option key={id} value={id}>
                {nom}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Département">
          <Select value={departement} onChange={(e) => setDepartement(e.target.value)}>
            <option value="">Toute la France</option>
            {departements.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <p role="status" className="m-0 text-[15px] font-semibold text-neutre-800">
        {ouverts.length
          ? `${ouverts.length} projet${ouverts.length > 1 ? 's' : ''} ouvert${ouverts.length > 1 ? 's' : ''} à chiffrer`
          : 'Aucun projet ouvert pour ce choix en ce moment.'}
      </p>
      {ouverts.length ? (
        <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
          {ouverts.map((p) => (
            <li key={p.numero} className="grid">
              <CarteProjet p={p} />
            </li>
          ))}
        </ul>
      ) : null}
      {clotures.length ? (
        <details className="grid gap-4">
          <summary className="min-h-11 cursor-pointer content-center text-[15px] font-semibold text-neutre-800">
            Projets clôturés ({clotures.length})
          </summary>
          <ul className="m-0 mt-4 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
            {clotures.map((p) => (
              <li key={p.numero} className="grid">
                <CarteProjet p={p} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
