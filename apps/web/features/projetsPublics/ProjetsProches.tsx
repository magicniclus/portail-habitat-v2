import type { VuePubliqueProjet } from '@ph/core/projets';
import { cn } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { bande, conteneur, pastille, titre2 } from '@/features/landings/styles';
import { CarteProjet } from './CarteProjet';

/**
 * D'autres projets ouverts pour le même artisan : même département d'abord, puis un métier en
 * commun ; trois au plus. Rien si aucun ne correspond.
 */
export function ProjetsProches({
  v,
  projets,
}: {
  v: VuePubliqueProjet;
  projets: VuePubliqueProjet[];
}) {
  const score = (p: VuePubliqueProjet) =>
    (p.departement === v.departement ? 2 : 0) +
    (p.metiersIds.some((m) => v.metiersIds.includes(m)) ? 1 : 0);
  const proches = projets
    .filter((p) => p.ouvert && p.numero !== v.numero && score(p) > 0)
    .sort((a, b) => score(b) - score(a) || b.numero - a.numero)
    .slice(0, 3);
  if (!proches.length) return null;
  return (
    <section className={cn(bande, 'bg-neutre-50')}>
      <div className={cn(conteneur, 'grid gap-8')}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-3">
            <span className={cn(pastille, 'mb-0 w-fit bg-blanc')}>Aussi à chiffrer</span>
            <h2 className={cn(titre2, 'mb-0')}>D’autres projets près de ce chantier</h2>
          </div>
          <Link href={'/pro/projets' as Route} className="font-semibold text-accent-700">
            Voir tous les projets →
          </Link>
        </div>
        <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2 xl:grid-cols-3">
          {proches.map((p) => (
            <li key={p.numero} className="grid">
              <CarteProjet p={p} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
