import type { VuePubliqueProjet } from '@ph/core/projets';
import { FileTextIcon } from '@phosphor-icons/react/ssr';

/**
 * Projet à chiffrer choisi (D95, PRJ-04), rappelé en haut de chaque étape de l'inscription : on
 * garde en vue la raison de l'inscription jusqu'à l'envoi de la proposition.
 */
export function RappelProjet({ projet, reste }: { projet: VuePubliqueProjet; reste: string }) {
  return (
    <div
      data-rappel-projet
      className="grid gap-1 rounded-[14px] border border-accent-300 bg-accent-100 p-4 text-accent-800"
    >
      <p className="m-0 flex items-center gap-2 text-[13px] font-bold tracking-wide uppercase">
        <FileTextIcon size={18} weight="bold" aria-hidden="true" />
        Projet n°{projet.numero} · {projet.metier} · {projet.lieu}
      </p>
      <p className="m-0 text-[15px] font-semibold text-texte">{projet.titre}</p>
      <p className="m-0 text-sm">{reste}</p>
    </div>
  );
}
