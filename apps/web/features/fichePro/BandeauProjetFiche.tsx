'use client';

import type { VuePubliqueProjet } from '@ph/core/projets';
import { Badge, bouton } from '@ph/ui';
import { CaretDownIcon, CaretUpIcon, CheckCircleIcon } from '@phosphor-icons/react';
import type { Route } from 'next';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { routes } from '@/lib/routes';

const CLE_REDUITE = 'candidature-reduite';

/** Barre de progression de la fiche (texte lu par les lecteurs d'écran). */
function Progression({ pourcent, clair }: { pourcent: number; clair?: boolean }) {
  return (
    <div className="grid min-w-[140px] flex-1 gap-1">
      <span className={`text-[13px] ${clair ? 'opacity-90' : 'text-neutre-800'}`}>
        Fiche remplie à {pourcent} %
      </span>
      <span
        aria-hidden="true"
        className={`h-2 overflow-hidden rounded-pill ${clair ? 'bg-blanc/20' : 'bg-neutre-200'}`}
      >
        <span className="block h-full bg-accent" style={{ width: `${pourcent}%` }} />
      </span>
    </div>
  );
}

/**
 * Ma fiche ouverte depuis un projet (fin d'inscription, D105, 22/12/2026) : en haut, le projet et
 * ce qu'une fiche complète apporte (sans chiffre non sourcé) ; dès qu'on fait défiler, une carte
 * flottante en bas à droite (au-dessus de la barre d'onglets sur mobile), réductible, garde la
 * progression et « Soumettre ma candidature » sous la main.
 */
export function BandeauProjetFiche({
  projet,
  pourcent,
  manquants,
  dejaPropose,
}: {
  projet: VuePubliqueProjet;
  pourcent: number;
  /** Ce qui manque à la fiche, du plus important au moins important. */
  manquants: string[];
  dejaPropose: boolean;
}) {
  const haut = useRef<HTMLElement>(null);
  const [horsVue, setHorsVue] = useState(false);
  // Lu une fois : la carte n'est jamais rendue côté serveur (elle attend le défilement).
  const [reduite, setReduite] = useState(() => {
    try {
      return typeof window !== 'undefined' && sessionStorage.getItem(CLE_REDUITE) === '1';
    } catch {
      return false; // Stockage indisponible (navigation privée) : carte ouverte.
    }
  });
  useEffect(() => {
    const el = haut.current;
    if (!el) return;
    const o = new IntersectionObserver(([e]) => setHorsVue(!e!.isIntersecting));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const basculer = () => {
    setReduite((r) => {
      try {
        sessionStorage.setItem(CLE_REDUITE, r ? '0' : '1');
      } catch {
        // Préférence non gardée : sans conséquence.
      }
      return !r;
    });
  };

  const soumettre = `${routes.proProjets}/${projet.numero}?bienvenue=1` as Route;
  const lieu = projet.lieu.replace(/\s*\(.*\)$/, '');
  const prochaine = manquants[0];

  return (
    <>
      <section
        ref={haut}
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
              <strong>Les clients choisissent d’abord les fiches complètes.</strong> Avec votre
              logo, une bannière et des photos de vos chantiers, vous inspirez confiance et vous
              êtes contacté plus souvent.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Progression pourcent={pourcent} clair />
              <Link href={soumettre} className={bouton({ taille: 'md' })}>
                Soumettre ma candidature
              </Link>
            </div>
          </>
        )}
      </section>

      {horsVue && !dejaPropose ? (
        <aside
          data-carte-candidature
          aria-label="Ma candidature"
          className="fixed right-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+12px)] left-3 z-30 rounded-[16px] border border-trait bg-blanc text-texte shadow-lg sm:left-auto sm:w-[320px] lg:right-6 lg:bottom-6"
        >
          <button
            type="button"
            onClick={basculer}
            aria-expanded={!reduite}
            className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-[16px] border-0 bg-transparent px-4 py-2.5 text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-accent-700">
                Ma candidature · {pourcent} %
              </span>
              {reduite ? null : (
                <span className="line-clamp-1 text-[15px] font-bold">{projet.titre}</span>
              )}
            </span>
            {reduite ? (
              <CaretUpIcon size={18} aria-hidden="true" />
            ) : (
              <CaretDownIcon size={18} aria-hidden="true" />
            )}
            <span className="sr-only">{reduite ? 'Agrandir' : 'Réduire'}</span>
          </button>
          {reduite ? null : (
            <div className="grid gap-3 px-4 pb-4">
              <Progression pourcent={pourcent} />
              {prochaine ? (
                <p className="m-0 text-[14px] text-neutre-800">
                  Prochaine étape : <strong>{prochaine.toLowerCase()}</strong>
                </p>
              ) : null}
              <Link href={soumettre} className={bouton({ taille: 'md', pleineLargeur: true })}>
                Soumettre ma candidature
              </Link>
            </div>
          )}
        </aside>
      ) : null}
    </>
  );
}
