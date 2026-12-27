import type { VuePubliqueProjet } from '@ph/core/projets';
import { Badge, bouton } from '@ph/ui';
import { CheckCircleIcon } from '@phosphor-icons/react/ssr';
import type { Route } from 'next';
import Link from 'next/link';
import { routes } from '@/lib/routes';
import { BarreProgression } from './BarreProgression';

/**
 * Ma fiche ouverte depuis un projet (fin d'inscription, D105, 22/12/2026) : en haut, le projet et
 * ce qu'une fiche complète apporte (sans chiffre non sourcé). En faisant défiler, la pile « À
 * faire » (`PileActionsFiche`) garde la candidature sous la main.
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
      className="grid gap-3 rounded-[16px] bg-nuit p-4 text-blanc sm:p-5"
    >
      <p className="m-0 flex flex-wrap items-center gap-2 text-[13px] font-semibold opacity-90">
        Projet n°{projet.numero} · {lieu} <Badge tone="succes">Gratuit</Badge>
      </p>
      <p className="m-0 text-[17px] leading-snug font-bold">{projet.titre}</p>
      {dejaPropose ? (
        <p className="m-0 flex items-center gap-2 text-[15px]">
          <CheckCircleIcon size={20} weight="fill" aria-hidden="true" />
          Candidature envoyée. Continuez à compléter votre fiche : le client la consulte avant de
          choisir.
        </p>
      ) : (
        <>
          <p className="m-0 text-[15px] leading-relaxed">
            <strong>Les clients choisissent d’abord les fiches complètes.</strong> Avec votre logo,
            une bannière et des photos de vos chantiers, vous inspirez confiance et vous êtes
            contacté plus souvent.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <BarreProgression pourcent={pourcent} clair />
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
