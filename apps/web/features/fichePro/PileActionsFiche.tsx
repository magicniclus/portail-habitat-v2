'use client';

import { formatDate } from '@ph/core/format';
import { bouton } from '@ph/ui';
import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import type { Route } from 'next';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { routes } from '@/lib/routes';
import { BarreProgression } from './BarreProgression';

const CLE_REDUITE = 'pile-actions-reduite';
/** Défilement à partir duquel la pile apparaît (le haut de Ma fiche montre déjà tout). */
const SEUIL_PX = 360;

/** Une carte de la pile : titre, contenu, action éventuelle. */
function Carte({ id, titre, children }: { id: string; titre: string; children: ReactNode }) {
  return (
    <li
      data-carte-action={id}
      className="grid gap-2 border-t border-trait px-4 py-3 first:border-t-0"
    >
      <p className="m-0 text-[15px] font-bold">{titre}</p>
      {children}
    </li>
  );
}

/**
 * Pile « À faire » de Ma fiche (22/12/2026, demande du propriétaire) : en faisant défiler, cartes
 * fixes en bas à droite (au-dessus des onglets sur mobile), réductibles d'un clic : candidature au
 * projet d'origine, vérification de l'entreprise (cachée quand le bloc Documents est à l'écran),
 * prochaine étape de la fiche. Réduite d'office sur téléphone ; choix gardé pour la session.
 */
export function PileActionsFiche({
  projet,
  pourcent,
  manquants,
  verification,
}: {
  /** Projet d'origine encore ouvert et sans candidature. */
  projet?: { numero: number; titre: string };
  pourcent: number;
  /** Ce qui manque à la fiche, du plus important au moins important. */
  manquants: string[];
  verification: { limiteLe?: number; masquee: boolean };
}) {
  const [visible, setVisible] = useState(false);
  const [documentsVus, setDocumentsVus] = useState(false);
  // Lu une fois : la pile n'est jamais rendue côté serveur (elle attend le défilement).
  const [reduite, setReduite] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      const garde = sessionStorage.getItem(CLE_REDUITE);
      if (garde !== null) return garde === '1';
    } catch {
      // Stockage indisponible (navigation privée) : règle par défaut.
    }
    return matchMedia('(max-width: 639px)').matches;
  });
  useEffect(() => {
    const surDefilement = () => setVisible(window.scrollY > SEUIL_PX);
    surDefilement();
    window.addEventListener('scroll', surDefilement, { passive: true });
    const documents = document.getElementById('documents');
    const o = documents
      ? new IntersectionObserver(([e]) => setDocumentsVus(e!.isIntersecting))
      : null;
    if (documents) o!.observe(documents);
    return () => {
      window.removeEventListener('scroll', surDefilement);
      o?.disconnect();
    };
  }, []);
  const basculer = () =>
    setReduite((r) => {
      try {
        sessionStorage.setItem(CLE_REDUITE, r ? '0' : '1');
      } catch {
        // Préférence non gardée : sans conséquence.
      }
      return !r;
    });

  const prochaine = manquants[0];
  const aVerifier = (verification.masquee || verification.limiteLe) && !documentsVus;
  const cartes = [
    projet ? (
      <Carte key="candidature" id="candidature" titre="Ma candidature">
        <p className="m-0 line-clamp-2 text-[14px] text-neutre-800">{projet.titre}</p>
        <BarreProgression pourcent={pourcent} />
        {prochaine ? (
          <p className="m-0 text-[14px] text-neutre-800">
            Prochaine étape : <strong>{prochaine.toLowerCase()}</strong>
          </p>
        ) : null}
        <Link
          href={`${routes.proProjets}/${projet.numero}?bienvenue=1` as Route}
          className={bouton({ taille: 'md', pleineLargeur: true })}
        >
          Soumettre ma candidature
        </Link>
      </Carte>
    ) : null,
    aVerifier ? (
      <Carte
        key="verification"
        id="verification"
        titre={
          verification.masquee
            ? 'Votre fiche n’est plus visible'
            : 'Faites vérifier votre entreprise'
        }
      >
        <p className="m-0 text-[14px] text-neutre-800">
          {verification.masquee
            ? 'Envoyez votre Kbis et votre attestation décennale pour la remettre en ligne.'
            : `Kbis et attestation décennale à envoyer avant le ${formatDate(verification.limiteLe!, 'long')}.`}
        </p>
        {/* Lien simple : défilement doux jusqu'au bloc Documents (`AncresDouces`). */}
        <a
          href="#documents"
          className={bouton({ variant: 'secondaire', taille: 'md', pleineLargeur: true })}
        >
          Envoyer mes documents
        </a>
      </Carte>
    ) : null,
    !projet && pourcent < 100 ? (
      <Carte key="fiche" id="fiche" titre="Complétez votre fiche">
        <BarreProgression pourcent={pourcent} />
        {prochaine ? (
          <p className="m-0 text-[14px] text-neutre-800">
            Prochaine étape : <strong>{prochaine.toLowerCase()}</strong>
          </p>
        ) : null}
      </Carte>
    ) : null,
  ].filter(Boolean);

  if (!visible || !cartes.length) return null;
  return (
    <aside
      data-pile-actions
      aria-label="À faire"
      className="fixed right-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+12px)] left-3 z-30 max-h-[70vh] overflow-y-auto rounded-[16px] border border-trait bg-blanc text-texte shadow-lg sm:left-auto sm:w-[320px] lg:right-6 lg:bottom-6"
    >
      <button
        type="button"
        onClick={basculer}
        aria-expanded={!reduite}
        className="flex min-h-11 w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-4 py-2.5 text-left"
      >
        <span className="flex-1 text-[14px] font-semibold text-accent-700">
          À faire · {cartes.length}
        </span>
        {reduite ? (
          <CaretUpIcon size={18} aria-hidden="true" />
        ) : (
          <CaretDownIcon size={18} aria-hidden="true" />
        )}
        <span className="sr-only">{reduite ? 'Agrandir' : 'Réduire'}</span>
      </button>
      {reduite ? null : <ul className="m-0 list-none border-t border-trait p-0">{cartes}</ul>}
    </aside>
  );
}
