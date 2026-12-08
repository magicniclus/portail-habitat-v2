import type { ContenuLanding } from '@ph/core/landings';
import { cn } from '@ph/ui';
import { CaptureEcran } from './CaptureEcran';
import { conteneur, pastille, titreFort } from './styles';

/**
 * « Comment ça marche » : en-tête centré puis trois étapes, chacune avec la vraie capture
 * téléphone de l'écran concerné (`etapes[].ecran`), un numéro et le texte. Sur téléphone (08/12/2026) :
 * les trois étapes empilées, numéro et texte seulement, sans capture (lisibles d'un coup d'œil).
 */
export function CommentCaMarche({ etapes }: { etapes: ContenuLanding['etapes'] }) {
  return (
    <section className="relative overflow-hidden bg-[linear-gradient(180deg,var(--color-blanc)_0%,var(--accent-100)_100%)] py-[clamp(56px,7vw,104px)]">
      <div className={cn(conteneur, 'relative grid gap-[clamp(28px,4vw,52px)]')}>
        <div className="mx-auto grid max-w-[640px] justify-items-center text-center">
          <span className={cn(pastille, 'bg-blanc')}>En 3 étapes</span>
          <h2 className={titreFort}>Comment ça marche</h2>
          <p className="m-0 max-w-[48ch] text-[17px] leading-[27px] text-neutre-800">
            Pas de rendez-vous, pas d’installation. Vous avancez à votre rythme, depuis votre
            téléphone ou votre ordinateur.
          </p>
        </div>
        <ol
          aria-label="Les 3 étapes"
          className="m-0 grid list-none gap-4 p-0 md:grid-cols-3 md:gap-[clamp(20px,3vw,40px)]"
        >
          {etapes.map((e, i) => (
            <li
              key={e.titre}
              className="grid content-start gap-5 max-md:grid-cols-[40px_minmax(0,1fr)] max-md:gap-3.5 max-md:rounded-[16px] max-md:border max-md:border-trait max-md:bg-blanc max-md:p-4"
            >
              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-full bg-accent text-[17px] font-bold text-blanc md:hidden"
              >
                {i + 1}
              </span>
              <div className="relative rounded-[24px] border border-trait bg-blanc px-[12%] pt-6 shadow-md max-md:hidden">
                <span
                  aria-hidden="true"
                  className="absolute top-4 left-4 z-[2] flex size-10 items-center justify-center rounded-full bg-accent text-[17px] font-bold text-blanc shadow-[0_0_0_5px_var(--accent-100)]"
                >
                  {i + 1}
                </span>
                {/* Haut du téléphone seulement : l'écran utile, sans la barre du bas. */}
                <div className="aspect-[390/560] overflow-hidden">
                  {e.ecran ? (
                    <CaptureEcran
                      capture={{ image: e.ecran, url: '', legende: e.titre }}
                      cadre="telephone"
                      legende={false}
                    />
                  ) : null}
                </div>
              </div>
              <div className="grid gap-1.5 px-1 max-md:px-0">
                <h3 className="m-0 text-[clamp(19px,2vw,23px)] leading-[1.2]">
                  <span className="text-accent-700 max-md:hidden">
                    {String(i + 1).padStart(2, '0')}.
                  </span>{' '}
                  {e.titre}
                </h3>
                <p className="m-0 text-[15.5px] leading-[25px] text-neutre-800">{e.texte}</p>
              </div>
            </li>
          ))}
        </ol>
        <a
          href="#inscription"
          className="mx-auto inline-flex min-h-11 items-center gap-2 text-base font-bold text-accent-700 no-underline hover:underline"
        >
          Créer mon espace gratuit
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </a>
      </div>
    </section>
  );
}
