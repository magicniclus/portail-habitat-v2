'use client';

import type { VuePubliqueProjet } from '@ph/core/projets';
import { Field, Select } from '@ph/ui';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { CarteProjet } from './CarteProjet';
import { mesurerProjets } from './mesure';

/**
 * Liste des projets (10/12/2026) : deux filtres seulement, Métier et Département, sur une ligne,
 * lus et écrits dans l'URL (`?dept=33&metier=chauffagiste`) pour les liens des emails, vidéos et
 * groupes. Les plus récents d'abord ; sans département, toute la France (pas de géolocalisation).
 */
export function CatalogueProjets({
  projets,
  maintenant,
  metierInitial = '',
  deptInitial = '',
  departementFixe,
}: {
  projets: VuePubliqueProjet[];
  maintenant: number;
  metierInitial?: string;
  deptInitial?: string;
  /** Page d'un département : le filtre Département n'est pas proposé. */
  departementFixe?: string;
}) {
  const router = useRouter();
  const chemin = usePathname();
  const [metier, setMetier] = useState(metierInitial);
  const [dept, setDept] = useState(departementFixe ?? deptInitial);

  useEffect(() => {
    mesurerProjets('projets_liste_vue', { dept: dept || 'tous', metier: metier || 'tous' });
    // Une seule mesure par affichage de la liste.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choisir = (m: string, d: string) => {
    setMetier(m);
    setDept(d);
    const q = new URLSearchParams(location.search);
    for (const [cle, val] of [
      ['metier', m],
      ['dept', departementFixe ? '' : d],
    ] as const)
      if (val) q.set(cle, val);
      else q.delete(cle);
    const s = q.toString();
    router.replace(`${chemin}${s ? `?${s}` : ''}` as never, { scroll: false });
  };

  const ouverts = projets.filter((p) => p.ouvert);
  const metiers = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of projets) for (const l of p.lots) m.set(l.id, l.nom);
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  }, [projets]);
  const departements = [...new Set(projets.map((p) => p.departement))].sort();
  const garde = (p: VuePubliqueProjet) =>
    (!metier || p.metiersIds.includes(metier)) && (!dept || p.departement === dept);
  const recents = (a: VuePubliqueProjet, b: VuePubliqueProjet) =>
    (b.publieMs ?? 0) - (a.publieMs ?? 0);
  const visibles = ouverts.filter(garde).sort(recents);
  const autres = projets.filter((p) => !p.ouvert && garde(p)).sort(recents);

  return (
    <div className="grid gap-4">
      <div
        className="grid grid-cols-2 gap-3 max-w-[560px]"
        role="search"
        aria-label="Filtrer les projets"
      >
        <Field label="Métier">
          <Select value={metier} onChange={(e) => choisir(e.target.value, dept)}>
            <option value="">Tous les métiers</option>
            {metiers.map(([id, nom]) => (
              <option key={id} value={id}>
                {nom}
              </option>
            ))}
          </Select>
        </Field>
        {departementFixe ? null : (
          <Field label="Département">
            <Select value={dept} onChange={(e) => choisir(metier, e.target.value)}>
              <option value="">Toute la France</option>
              {departements.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>
      {visibles.length ? (
        <ul
          className="m-0 grid list-none auto-rows-fr gap-3 p-0 md:grid-cols-2"
          aria-label="Projets ouverts"
        >
          {visibles.map((p) => (
            <li key={p.numero} className="grid">
              <CarteProjet p={p} maintenant={maintenant} metier={metier || undefined} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-[15px] text-neutre-800">
          Aucun projet ouvert pour ce choix en ce moment.
        </p>
      )}
      {autres.length ? (
        <details className="mt-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-[15px] font-semibold">
            Projets complets ou fermés ({autres.length})
          </summary>
          <ul className="m-0 mt-3 grid list-none auto-rows-fr gap-3 p-0 md:grid-cols-2">
            {autres.map((p) => (
              <li key={p.numero} className="grid">
                <CarteProjet p={p} maintenant={maintenant} metier={metier || undefined} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
