'use client';

import { formatDate } from '@ph/core/format';
import type { VuePubliqueProjet } from '@ph/core/projets';
import { Badge, Banner, Button, bouton } from '@ph/ui';
import { CheckCircleIcon, SealCheckIcon } from '@phosphor-icons/react';
import type { Route } from 'next';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { mesurerProjets } from '@/features/projetsPublics/mesure';
import { routes } from '@/lib/routes';
import { presenterMaFiche } from './actionsCandidature';

export interface FicheAValider {
  nom: string;
  ville: string;
  logoUrl?: string;
  pitch: string;
  description: string;
  nomsMetiers: string[];
  rge: boolean;
  enLigne: boolean;
  limiteVerification?: number;
}

/** Fiche telle que le client la verra : en-tête, métiers, accroche et présentation. */
function Fiche({ f }: { f: FicheAValider }) {
  return (
    <article
      data-fiche-apercu
      className="grid gap-3 rounded-[14px] border border-trait bg-neutre-50 p-4"
    >
      <div className="flex items-center gap-3">
        {f.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- logo de la fiche (Storage public)
          <img src={f.logoUrl} alt="" className="size-14 flex-none rounded-[12px] object-cover" />
        ) : (
          <span className="flex size-14 flex-none items-center justify-center rounded-[12px] bg-nuit text-[20px] font-bold text-blanc">
            {f.nom.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="grid min-w-0 gap-1">
          <strong className="text-[17px] leading-tight">{f.nom}</strong>
          <span className="text-[14px] text-neutre-800">{f.ville}</span>
        </div>
      </div>
      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
        {f.nomsMetiers.map((m) => (
          <li key={m}>
            <Badge tone="neutre">{m}</Badge>
          </li>
        ))}
        {f.rge ? (
          <li>
            <Badge tone="succes">
              <SealCheckIcon size={12} weight="fill" aria-hidden="true" /> RGE
            </Badge>
          </li>
        ) : null}
      </ul>
      {f.pitch ? <p className="m-0 text-[15px] font-semibold">{f.pitch}</p> : null}
      {f.description ? (
        <p className="m-0 text-[15px] whitespace-pre-line text-neutre-800">{f.description}</p>
      ) : null}
    </article>
  );
}

/**
 * Soumettre sa candidature (D105, 22/12/2026) : la fiche telle que le client la verra et un seul
 * bouton ; « Compléter encore ma fiche » ramène à Ma fiche, projet en bandeau. Métier différent
 * de ceux du projet : le bouton ajoute le métier du lot à la fiche en même temps. Le délai de
 * vérification (7 jours) est rappelé, sans bloquer.
 */
export function ValiderFiche({
  projet,
  lots,
  fiche,
  ajoutMetier,
}: {
  projet: VuePubliqueProjet;
  lots: VuePubliqueProjet['lots'];
  fiche: FicheAValider;
  /** Nom du métier du lot, absent de la fiche, ajouté à la soumission. */
  ajoutMetier?: string;
}) {
  const libres = lots.filter((l) => !l.complet).map((l) => l.id);
  const [etat, setEtat] = useState<'choix' | 'envoi' | 'fait' | 'complet'>(
    libres.length ? 'choix' : 'complet',
  );
  const [erreur, setErreur] = useState<string | null>(null);
  useEffect(() => {
    mesurerProjets('projet_fiche_creee', { projet: projet.numero });
  }, [projet.numero]);

  const presenter = async () => {
    setEtat('envoi');
    setErreur(null);
    const r = await presenterMaFiche({
      numero: projet.numero,
      lots: libres,
      message: '',
      ...(ajoutMetier ? { ajouterMetiers: true } : {}),
    });
    if (r.ok) {
      mesurerProjets('projet_candidature', { projet: projet.numero, avecMessage: 0 });
      setEtat('fait');
    } else if (/complet|fermées/.test(r.message)) setEtat('complet');
    else {
      setErreur(r.message);
      setEtat('choix');
    }
  };

  const modifier = `${routes.proFiche}?projet=${projet.numero}` as Route;
  const limite = fiche.limiteVerification ? (
    <p className="m-0 text-[14px] text-neutre-800" data-limite-verification>
      Votre fiche est {fiche.enLigne ? 'en ligne' : 'prête'}. Pour qu’elle reste visible, envoyez
      votre Kbis et votre attestation décennale avant le{' '}
      <strong>{formatDate(fiche.limiteVerification, 'long')}</strong>.{' '}
      <Link
        href={`${routes.proFiche}#documents` as Route}
        className="font-semibold text-accent-700"
      >
        Envoyer mes documents
      </Link>
    </p>
  ) : null;

  if (etat === 'fait')
    return (
      <section
        role="status"
        className="grid gap-3 rounded-[16px] border border-succes bg-succes-fond p-5"
      >
        <p className="m-0 flex items-start gap-2 text-[17px] font-bold">
          <CheckCircleIcon
            size={24}
            weight="fill"
            className="flex-none text-succes"
            aria-hidden="true"
          />
          C’est fait : vous êtes proposé au client.
        </p>
        <p className="m-0 text-[15px]">
          Un logo et quelques photos de chantiers donnent plus de chances d’être choisi.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href={modifier} className={bouton({ variant: 'secondaire' })}>
            Compléter ma fiche
          </Link>
          <Link href={routes.proProjets as Route} className={bouton({ variant: 'secondaire' })}>
            Voir les autres projets
          </Link>
        </div>
        {limite}
      </section>
    );

  return (
    <section
      data-valider-fiche
      className="grid gap-4 rounded-[16px] border border-trait bg-blanc p-5 text-texte"
    >
      <div className="grid gap-1">
        <h1 className="m-0 text-[clamp(22px,3vw,28px)] leading-[1.2]">Soumettre ma candidature</h1>
        <p className="m-0 text-[15px] text-neutre-800">
          Voici votre fiche, telle que le client la verra.
        </p>
      </div>
      <Fiche f={fiche} />
      {etat === 'complet' ? (
        <Banner tone="info">
          Ce projet est complet pour votre métier. Votre fiche est prête pour les suivants.{' '}
          <Link href={routes.proProjets as Route}>Voir les projets ouverts</Link>
        </Banner>
      ) : (
        <>
          {ajoutMetier ? (
            <p className="m-0 text-[15px]">
              Ce chantier demande un autre métier que les vôtres : « {ajoutMetier} » sera ajouté à
              votre fiche.
            </p>
          ) : null}
          {erreur ? <Banner tone="danger">{erreur}</Banner> : null}
          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              type="button"
              disabled={etat === 'envoi'}
              onClick={() => void presenter()}
              className="min-h-12"
            >
              {etat === 'envoi'
                ? 'Envoi…'
                : ajoutMetier
                  ? `Ajouter « ${ajoutMetier} » et soumettre`
                  : 'Soumettre ma candidature'}
            </Button>
            <Link href={modifier} className={bouton({ variant: 'secondaire' })}>
              Compléter encore ma fiche
            </Link>
          </div>
        </>
      )}
      {limite}
    </section>
  );
}
