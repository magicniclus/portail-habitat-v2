'use client';

import type { VuePubliqueProjet } from '@ph/core/projets';
import { cn, Field, Select } from '@ph/ui';
import { useMemo, useState } from 'react';
import { CarteProjet } from './CarteProjet';

/** Tranches de budget (haut de la fourchette, en centimes). */
const BUDGETS = {
  tous: ['Tous les budgets', 0, Infinity],
  petit: ['Moins de 10 000 €', 0, 1_000_000],
  moyen: ['10 000 à 50 000 €', 1_000_000, 5_000_000],
  gros: ['Plus de 50 000 €', 5_000_000, Infinity],
} as const;
const TRIS = { recents: 'Plus récents', budget: 'Plus gros budget' } as const;

/**
 * Catalogue des projets (D95) : filtres à gauche (type de travaux avec leur nombre, département,
 * budget, tri), projets ouverts à droite ; les clôturés restent consultables en bas.
 */
export function CatalogueProjets({
  projets,
  maintenant,
}: {
  projets: VuePubliqueProjet[];
  maintenant: number;
}) {
  const [metier, setMetier] = useState('');
  const [departement, setDepartement] = useState('');
  const [budget, setBudget] = useState<keyof typeof BUDGETS>('tous');
  const [tri, setTri] = useState<keyof typeof TRIS>('recents');
  const ouverts = projets.filter((p) => p.ouvert);
  // Métiers principaux et secondaires, avec le nombre de projets ouverts de chacun.
  const metiers = useMemo(() => {
    const m = new Map<string, { nom: string; n: number }>();
    for (const p of ouverts)
      [p.metier, ...p.metiersSecondaires].forEach((nom, i) => {
        const id = p.metiersIds[i]!;
        m.set(id, { nom, n: (m.get(id)?.n ?? 0) + 1 });
      });
    return [...m.entries()].sort(
      (a, b) => b[1].n - a[1].n || a[1].nom.localeCompare(b[1].nom, 'fr'),
    );
  }, [ouverts]);
  const departements = [...new Set(projets.map((p) => p.departement))].sort();
  const garde = (p: VuePubliqueProjet) => {
    const [, bas, haut] = BUDGETS[budget];
    const b = p.budgetMax;
    return (
      (!metier || p.metiersIds.includes(metier)) &&
      (!departement || p.departement === departement) &&
      (budget === 'tous' || (b !== null && b >= bas && b < haut))
    );
  };
  const visibles = ouverts
    .filter(garde)
    .sort((a, b) =>
      tri === 'budget'
        ? (b.budgetMax ?? -1) - (a.budgetMax ?? -1)
        : (b.publieMs ?? 0) - (a.publieMs ?? 0),
    );
  const clotures = projets.filter((p) => !p.ouvert && garde(p));
  const puce = (actif: boolean) =>
    cn(
      'flex min-h-11 w-full items-center justify-between gap-2 rounded-[10px] px-3 text-left text-[15px] font-semibold transition-colors',
      actif ? 'bg-accent text-blanc' : 'text-texte hover:bg-neutre-100',
    );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside
        aria-label="Filtres"
        className="grid gap-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:overscroll-contain lg:pr-2"
      >
        <div className="grid gap-1 max-lg:hidden">
          <p className="m-0 mb-1 text-[13px] font-bold tracking-wide text-neutre-700 uppercase">
            Type de travaux
          </p>
          <button type="button" className={puce(!metier)} onClick={() => setMetier('')}>
            Tous les travaux <span className="text-[13px] opacity-80">{ouverts.length}</span>
          </button>
          {metiers.map(([id, { nom, n }]) => (
            <button
              key={id}
              type="button"
              className={puce(metier === id)}
              onClick={() => setMetier(id)}
            >
              {nom} <span className="text-[13px] opacity-80">{n}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-3 max-lg:grid-cols-2">
          <Field label="Type de travaux" className="lg:hidden">
            <Select value={metier} onChange={(e) => setMetier(e.target.value)}>
              <option value="">Tous les travaux</option>
              {metiers.map(([id, { nom, n }]) => (
                <option key={id} value={id}>
                  {nom} ({n})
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
          <Field label="Budget">
            <Select
              value={budget}
              onChange={(e) => setBudget(e.target.value as keyof typeof BUDGETS)}
            >
              {Object.entries(BUDGETS).map(([k, [l]]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Trier par">
            <Select value={tri} onChange={(e) => setTri(e.target.value as keyof typeof TRIS)}>
              {Object.entries(TRIS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </aside>
      <div className="grid gap-5">
        <p role="status" className="m-0 text-[15px] font-semibold text-neutre-800">
          {visibles.length
            ? `${visibles.length} projet${visibles.length > 1 ? 's' : ''} ouvert${visibles.length > 1 ? 's' : ''} à chiffrer`
            : 'Aucun projet ouvert pour ce choix en ce moment.'}
        </p>
        {visibles.length ? (
          <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 2xl:grid-cols-3">
            {visibles.map((p) => (
              <li key={p.numero} className="grid">
                <CarteProjet p={p} maintenant={maintenant} />
              </li>
            ))}
          </ul>
        ) : null}
        {clotures.length ? (
          <details className="grid gap-4">
            <summary className="min-h-11 cursor-pointer content-center text-[15px] font-semibold text-neutre-800">
              Projets clôturés ({clotures.length})
            </summary>
            <ul className="m-0 mt-4 grid list-none gap-4 p-0 md:grid-cols-2 2xl:grid-cols-3">
              {clotures.map((p) => (
                <li key={p.numero} className="grid">
                  <CarteProjet p={p} />
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
    </div>
  );
}
