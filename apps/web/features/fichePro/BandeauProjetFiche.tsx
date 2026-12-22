import type { VuePubliqueProjet } from '@ph/core/projets';
import { Badge, bouton } from '@ph/ui';
import { CheckCircleIcon } from '@phosphor-icons/react/ssr';
import type { Route } from 'next';
import Link from 'next/link';
import { routes } from '@/lib/routes';

/**
 * Ma fiche ouverte depuis un projet (fin d'inscription, D105, 22/12/2026) : le projet reste en vue
 * en haut de l'écran, avec la consigne (compléter sa fiche au maximum), la progression et le
 * bouton qui mène à la soumission de la candidature.
 */
export function BandeauProjetFiche({
  projet,
  pourcent,
  dejaPropose,
}: {
  projet: VuePubliqueProjet;
  pourcent: number;
  dejaPropose: boolean;
}) {
  const lieu = projet.lieu.replace(/\s*\(.*\)$/, '');
  return (
    <section
      data-bandeau-projet
      aria-label="Votre candidature"
      className="sticky top-0 z-10 grid gap-3 rounded-[16px] bg-nuit p-4 text-blanc shadow-md sm:p-5"
    >
      <p className="m-0 flex flex-wrap items-center gap-2 text-[13px] font-semibold opacity-90">
        Projet n°{projet.numero} · {lieu} <Badge tone="succes">Gratuit</Badge>
      </p>
      <p className="m-0 text-[17px] leading-snug font-bold">{projet.titre}</p>
      {dejaPropose ? (
        <p className="m-0 flex items-center gap-2 text-[15px]">
          <CheckCircleIcon size={20} weight="fill" aria-hidden="true" />
          Candidature envoyée. Une fiche complète a plus de chances d’être choisie.
        </p>
      ) : (
        <>
          <p className="m-0 text-[15px]">
            Pour vous proposer, <strong>complétez au maximum votre fiche</strong> ci-dessous (logo,
            photos de chantiers, présentation) : c’est elle que le client regarde.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <div className="grid min-w-[160px] flex-1 gap-1">
              <span className="text-[13px] opacity-90">Fiche remplie à {pourcent} %</span>
              <span aria-hidden="true" className="h-2 overflow-hidden rounded-pill bg-blanc/20">
                <span className="block h-full bg-accent" style={{ width: `${pourcent}%` }} />
              </span>
            </div>
            <Link
              href={`${routes.proProjets}/${projet.numero}?bienvenue=1` as Route}
              className={bouton({ taille: 'md' })}
            >
              Soumettre ma candidature
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
