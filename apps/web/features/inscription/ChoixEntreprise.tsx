'use client';

import type { EntrepriseProposee } from '@ph/firebase/comptes';
import { Banner, Field, Input, bouton } from '@ph/ui';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { lireSirenFiche } from '@/features/entreprises/sirenFiche';
import { posterJson } from '@/lib/posterJson';
import { routes } from '@/lib/routes';

/**
 * Entreprise par nom ou SIREN (COMPTES §3.1) : raison sociale et adresse préremplies (ONB-01),
 * entreprise fermée jamais proposée, message si c'est la seule trouvée (ONB-02), déjà inscrite → « Demander à rejoindre » (ONB-03).
 */
export function ChoixEntreprise({
  choisie,
  onChoix,
  introuvable,
}: {
  choisie: EntrepriseProposee | null;
  onChoix: (e: EntrepriseProposee | null) => void;
  /** Lien « Je ne trouve pas mon entreprise » (saisie à la main), sous les résultats. */
  introuvable: ReactNode;
}) {
  const [q, setQ] = useState('');
  const [resultats, setResultats] = useState<EntrepriseProposee[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [fermees, setFermees] = useState(false);

  // Dernière recherche lancée : une réponse plus ancienne, arrivée après, est ignorée.
  const derniere = useRef('');
  const rechercher = async (saisie = q) => {
    const q = saisie;
    if (q.trim().length < 2) return setErreur('Saisissez le nom ou le SIREN de votre entreprise.');
    derniere.current = q.trim();
    setEnCours(true);
    setErreur(null);
    const r = await posterJson<EntrepriseProposee[]>('/api/pro/entreprise', { q: q.trim() });
    if (derniere.current !== q.trim()) return;
    setEnCours(false);
    if (!r.ok) return setErreur(r.message);
    // Entreprises fermées jamais proposées (ONB-02 : un message seulement si rien d'autre n'est trouvé).
    setFermees(r.data.some((x) => x.analyse.refusee));
    const ouvertes = r.data.filter((x) => !x.analyse.refusee);
    setResultats(ouvertes);
    // Un seul résultat possible (entreprise libre) : sélectionné d'office (15/11/2026).
    const libres = ouvertes.filter((x) => x.analyse.inscription === 'libre');
    onChoix(libres.length === 1 ? libres[0]! : null);
  };

  // Arrivée par « C'est mon entreprise » : la fiche d'origine est cherchée d'office, une fois.
  const lance = useRef(false);
  useEffect(() => {
    if (lance.current) return;
    lance.current = true;
    const siren = lireSirenFiche();
    if (!siren) return;
    // Hors du rendu en cours : le champ est rempli puis la recherche part.
    queueMicrotask(() => {
      setQ(siren);
      void rechercher(siren);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois, à l'ouverture
  }, []);

  // Recherche pendant la frappe (08/12/2026, plus de bouton « Rechercher ») : 3 caractères au moins,
  // après une courte pause ; Entrée lance tout de suite.
  useEffect(() => {
    const t = q.trim();
    if (t.length < 3 || t === derniere.current) return;
    const minuterie = setTimeout(() => void rechercher(t), 500);
    return () => clearTimeout(minuterie);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- relancée à chaque frappe seulement
  }, [q]);

  return (
    <section aria-labelledby="titre-entreprise" className="grid gap-3">
      <h2 id="titre-entreprise" className="m-0 text-lg">
        Votre entreprise
      </h2>
      <Field label="Nom ou numéro SIREN">
        <Input
          type="text"
          autoComplete="organization"
          maxLength={120}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void rechercher();
            }
          }}
          placeholder="552 100 554 ou Bertrand Rénovation"
        />
      </Field>
      {enCours ? (
        <p role="status" className="m-0 text-sm text-neutre-800">
          Recherche de votre entreprise…
        </p>
      ) : null}
      {erreur ? <Banner tone="danger">{erreur}</Banner> : null}
      {resultats?.length === 0 ? (
        <Banner tone="attention">
          {fermees
            ? 'Cette entreprise est fermée : l’inscription est impossible.'
            : 'Nous ne trouvons pas cette entreprise. Vérifiez le nom ou le SIREN (9 chiffres).'}
        </Banner>
      ) : null}
      {resultats?.length ? (
        <ul aria-label="Entreprises trouvées" className="m-0 grid list-none gap-2.5 p-0">
          {resultats.map((r) => {
            const e = r.entreprise;
            const libre = r.analyse.inscription === 'libre';
            return (
              <li key={e.siren} className="grid gap-2 rounded-[12px] border border-trait p-3.5">
                <label className={`flex items-start gap-3 ${libre ? 'cursor-pointer' : ''}`}>
                  <input
                    type="radio"
                    name="entreprise"
                    value={e.siren}
                    disabled={!libre}
                    checked={choisie?.entreprise.siren === e.siren}
                    onChange={() => onChoix(r)}
                    className="mt-1 size-5 accent-accent"
                  />
                  <span className="grid gap-0.5">
                    <strong>{e.raisonSociale}</strong>
                    <span className="text-sm text-neutre-800">
                      SIREN {e.siren.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')} ·{' '}
                      {e.adresse.ligne1}, {e.adresse.codePostal} {e.adresse.ville}
                    </span>
                  </span>
                </label>
                {r.analyse.inscription === 'revendiquee' ? (
                  <div className="grid gap-2 rounded-[10px] bg-accent-100 p-3">
                    <p className="m-0 text-sm font-semibold">Cette entreprise a déjà un compte.</p>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={routes.proRejoindre(r.artisanId!)}
                        className={bouton({ variant: 'secondaire' })}
                      >
                        Demander à rejoindre
                      </Link>
                      <Link
                        href={routes.aideSujet('signalement')}
                        className={bouton({ variant: 'fantome' })}
                      >
                        Signaler une usurpation
                      </Link>
                    </div>
                  </div>
                ) : r.analyse.inscription === 'non_revendiquee' ? (
                  <p className="m-0 text-sm">
                    Une fiche existe déjà pour cette entreprise :{' '}
                    <Link href={routes.proRevendiquer(r.artisanId!)}>revendiquez-la</Link>.
                  </p>
                ) : r.analyse.recente ? (
                  <p className="m-0 text-sm text-neutre-800">
                    Entreprise de moins de 3 mois : envoyez votre attestation décennale dès que
                    possible, votre fiche affiche « Assurance non vérifiée » d&apos;ici là.
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
      {resultats !== null ? introuvable : null}
    </section>
  );
}
