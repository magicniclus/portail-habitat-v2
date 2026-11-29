import type { VuePubliqueProjet } from '@ph/core/projets';
import { CarteProjet } from './CarteProjet';

/**
 * En-tête de la landing (ordinateur) : les derniers projets ouverts, tout de suite visibles, et le
 * lien vers la liste. Sur téléphone, la liste suit directement l'accroche.
 */
export function ApercuProjets({ projets, total }: { projets: VuePubliqueProjet[]; total: number }) {
  if (!projets.length) return null;
  return (
    <div className="grid gap-3 max-[899px]:hidden">
      <p className="m-0 text-[13px] font-bold tracking-wide text-accent-700 uppercase">
        Derniers projets publiés
      </p>
      {projets.map((p) => (
        <CarteProjet key={p.numero} p={p} />
      ))}
      <a href="#projets" className="text-[15px] font-semibold text-accent-700">
        Voir {total > 1 ? `les ${total} projets ouverts` : 'le projet ouvert'} →
      </a>
    </div>
  );
}
