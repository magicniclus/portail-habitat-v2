import { bouton, cn } from '@ph/ui';
import { ArrowRightIcon, CubeIcon } from '@phosphor-icons/react/ssr';
import type { Route } from 'next';
import Link from 'next/link';
import { Curseur2D3D } from '@/features/dessin/public/Curseur2D3D';
import { bande, conteneur } from '@/features/landings/styles';
import { routes } from '@/lib/routes';
import { plansPublicsOuverts } from '@/server/plansAcquisition';

/**
 * Sous le bloc final d'une page projet : le particulier arrivé ici est envoyé vers l'outil de
 * plans (seulement s'il est ouvert) ; plus discret, l'artisan qui cherche un autre artisan est
 * envoyé vers « Confier un projet ».
 */
export async function PlansParticuliers() {
  const plans = await plansPublicsOuverts();
  return (
    <section className={cn(bande, 'bg-neutre-100')}>
      <div className={cn(conteneur, 'grid gap-8')}>
        {plans ? (
          <div className="grid items-center gap-x-[clamp(28px,4vw,60px)] gap-y-8 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div data-promo-plans="projet">
              <p className="m-0 mb-3 inline-flex items-center gap-2 rounded-pill bg-blanc px-3.5 py-[7px] text-[13px] font-bold tracking-[0.06em] text-accent-700 uppercase">
                <CubeIcon size={16} weight="bold" aria-hidden="true" />
                Particuliers · gratuit
              </p>
              <h2 className="m-0 mb-4 max-w-[22ch] text-[clamp(28px,3.6vw,44px)] leading-[1.1]">
                Vous êtes un particulier et vous cherchez un artisan ?
              </h2>
              <p className="m-0 mb-6 max-w-[50ch] text-[clamp(17px,1.7vw,20px)] leading-[1.5] text-neutre-800">
                <span className="accent-editorial">Faites vos plans</span> pour recevoir des
                propositions : dessinez votre maison et vos travaux en 2D et 3D, puis envoyez-les
                aux artisans de votre secteur.
              </p>
              <div className="flex flex-wrap gap-3.5">
                <Link
                  href={routes.dessinEssai}
                  prefetch={false}
                  className={bouton({ taille: 'lg', className: 'min-h-[52px] px-[26px]' })}
                >
                  Faire mes plans gratuitement
                </Link>
                <Link
                  href={routes.planMaison}
                  className={bouton({
                    variant: 'fantome',
                    taille: 'lg',
                    className: 'min-h-[52px]',
                  })}
                >
                  Découvrir l’outil
                </Link>
              </div>
            </div>
            <Curseur2D3D />
          </div>
        ) : null}
        <p className="m-0 text-[15px] text-neutre-700">
          <Link
            href={'/pro/projets-a-chiffrer/confier' as Route}
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-neutre-800 underline decoration-neutre-400 underline-offset-4 hover:text-texte"
          >
            Je suis un artisan qui recherche un artisan
            <ArrowRightIcon size={14} weight="bold" aria-hidden="true" />
          </Link>
        </p>
      </div>
    </section>
  );
}
