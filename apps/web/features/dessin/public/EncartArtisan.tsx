import { bouton } from '@ph/ui';
import { CheckIcon, HammerIcon } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { conteneur } from '@/features/vitrine/Section';
import { routes } from '@/lib/routes';

const ATOUTS = [
  'Une fiche gratuite, trouvée par les particuliers de votre secteur',
  'Leurs demandes de travaux, directement dans votre espace',
  'Plans 2D et 3D, devis et factures inclus',
] as const;

/**
 * « Vous êtes artisan ? » sur la page publique Plans (29/12/2026, demande du propriétaire) :
 * pousser les artisans vers l'inscription pro, aux couleurs pro (orange) sur ce site vert.
 */
export function EncartArtisan() {
  return (
    <section
      aria-label="Vous êtes artisan ?"
      className={`${conteneur} pb-[clamp(44px,5.5vw,80px)]`}
    >
      <div className="grid items-center gap-x-8 gap-y-5 rounded-[22px] border border-pro/25 bg-pro-100 p-[clamp(20px,3vw,36px)] min-[900px]:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="grid size-12 flex-none place-items-center rounded-full bg-pro text-blanc shadow-sm"
          >
            <HammerIcon size={24} weight="bold" />
          </span>
          <div>
            <p className="m-0 mb-1 text-[14px] font-bold tracking-wide text-pro-700 uppercase">
              Vous êtes artisan ?
            </p>
            <h2 className="m-0 mb-3 text-[clamp(22px,2.6vw,30px)] leading-[1.15]">
              Recevez des demandes de travaux près de chez vous
            </h2>
            <ul className="m-0 grid list-none gap-1.5 p-0">
              {ATOUTS.map((a) => (
                <li key={a} className="flex items-start gap-2 text-[15.5px] text-neutre-800">
                  <CheckIcon
                    size={18}
                    weight="bold"
                    className="mt-0.5 flex-none text-pro-700"
                    aria-hidden="true"
                  />
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Link
          href={routes.pro}
          className={bouton({
            taille: 'lg',
            className:
              'min-h-[52px] border-pro-700 bg-pro-700 px-[26px] text-blanc hover:border-pro-700 hover:bg-pro-700/90',
          })}
        >
          Devenir artisan partenaire
        </Link>
      </div>
    </section>
  );
}
