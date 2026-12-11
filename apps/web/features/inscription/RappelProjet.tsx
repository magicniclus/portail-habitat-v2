import type { VuePubliqueProjet } from '@ph/core/projets';
import { FileTextIcon } from '@phosphor-icons/react/ssr';

/**
 * Projet choisi, rappelé en haut de chaque étape de l'inscription (10/12/2026) : on garde en vue
 * la raison de l'inscription jusqu'à la candidature.
 */
export function RappelProjet({ projet, reste }: { projet: VuePubliqueProjet; reste: string }) {
  return (
    <div
      data-rappel-projet
      className="grid gap-1 rounded-[14px] border border-trait bg-neutre-50 p-4 text-texte"
    >
      <p className="m-0 flex items-start gap-2 text-[15px] font-semibold">
        <FileTextIcon size={18} weight="bold" aria-hidden="true" className="mt-0.5 flex-none" />
        <span>
          Vous présentez votre fiche pour : {projet.titre}, {projet.lieu.replace(/\s*\(.*\)$/, '')}
          <span className="sr-only"> (projet n°{projet.numero})</span>
        </span>
      </p>
      <p className="m-0 text-sm text-neutre-800">{reste}</p>
    </div>
  );
}
