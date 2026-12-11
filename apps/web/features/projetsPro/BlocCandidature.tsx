'use client';

import {
  AIDE_MESSAGE_CANDIDATURE,
  MESSAGE_CANDIDATURE_MAX,
  verifierMessageCandidature,
  type VuePubliqueProjet,
} from '@ph/core/projets';
import { Banner, Button, Checkbox, Field, Textarea } from '@ph/ui';
import { CheckCircleIcon, SealCheckIcon, StarIcon } from '@phosphor-icons/react';
import type { Route } from 'next';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CarteProjet } from '@/features/projetsPublics/CarteProjet';
import { mesurerProjets } from '@/features/projetsPublics/mesure';
import { routes } from '@/lib/routes';
import { presenterMaFiche } from './actionsCandidature';

export interface FicheApercu {
  nom: string;
  metier: string;
  ville: string;
  noteMoyenne: number;
  nbAvis: number;
  nbPhotos: number;
  logoUrl?: string;
  verifiee: boolean;
}

/** Champ « Un mot pour le client » : 300 caractères, compteur, coordonnées refusées à la saisie. */
export function ChampMessage({
  valeur,
  onChange,
  erreur,
}: {
  valeur: string;
  onChange: (v: string) => void;
  erreur: string | null;
}) {
  return (
    <Field
      label="Un mot pour le client (facultatif)"
      aide={`${valeur.length}/${MESSAGE_CANDIDATURE_MAX} caractères`}
      erreur={erreur ?? undefined}
    >
      <Textarea
        name="message"
        rows={3}
        maxLength={MESSAGE_CANDIDATURE_MAX}
        placeholder={AIDE_MESSAGE_CANDIDATURE}
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

/** Aperçu compact de la fiche telle que le client la verra. */
function Apercu({ f }: { f: FicheApercu }) {
  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-trait bg-neutre-50 p-3">
      {f.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- logo de la fiche (Storage public)
        <img src={f.logoUrl} alt="" className="size-12 flex-none rounded-[10px] object-cover" />
      ) : (
        <span className="flex size-12 flex-none items-center justify-center rounded-[10px] bg-nuit text-[18px] font-bold text-blanc">
          {f.nom.slice(0, 1).toUpperCase()}
        </span>
      )}
      <div className="grid min-w-0 flex-1 gap-0.5 text-[14px]">
        <strong className="flex flex-wrap items-center gap-1.5 text-[15px]">
          {f.nom}
          {f.verifiee ? (
            <span className="inline-flex items-center gap-1 rounded-pill bg-succes px-2 py-0.5 text-[11px] font-bold text-blanc">
              <SealCheckIcon size={12} weight="fill" aria-hidden="true" />
              Entreprise vérifiée
            </span>
          ) : null}
        </strong>
        <span className="text-neutre-800">{[f.metier, f.ville].filter(Boolean).join(' · ')}</span>
        <span className="flex flex-wrap items-center gap-x-2 text-[13px] text-neutre-700">
          {f.nbAvis ? (
            <span className="inline-flex items-center gap-0.5">
              <StarIcon size={13} weight="fill" aria-hidden="true" />
              {f.noteMoyenne.toFixed(1).replace('.', ',')} ({f.nbAvis} avis)
            </span>
          ) : null}
          <span>
            {f.nbPhotos} photo{f.nbPhotos > 1 ? 's' : ''} de chantiers
          </span>
        </span>
      </div>
      <Link href={routes.proFiche as Route} className="text-[14px] font-semibold text-accent-700">
        Modifier ma fiche
      </Link>
    </div>
  );
}

/**
 * Bloc de candidature (10/12/2026) : le projet, le lot de son métier (plusieurs : il coche), l'aperçu
 * de sa fiche, un mot facultatif pré-rempli avec le dernier écrit, et un seul bouton. Puis la
 * confirmation et trois autres projets de son métier. Fiche non encore vérifiée : on le dit ici,
 * une fois la fiche remplie, jamais avant.
 */
export function BlocCandidature({
  projet,
  lots,
  fiche,
  dernierMessage,
  autres,
  maintenant,
  avecPasser = false,
}: {
  projet: VuePubliqueProjet;
  lots: VuePubliqueProjet['lots'];
  fiche: FicheApercu;
  dernierMessage: string;
  autres: VuePubliqueProjet[];
  maintenant: number;
  /** Fin de l'inscription : un lien « Passer » présente la fiche sans message. */
  avecPasser?: boolean;
}) {
  const libres = lots.filter((l) => !l.complet);
  const [choisis, setChoisis] = useState<string[]>(libres.map((l) => l.id));
  const [message, setMessage] = useState(dernierMessage);
  const [erreur, setErreur] = useState<string | null>(null);
  const [complet, setComplet] = useState(!libres.length);
  const [fait, setFait] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const erreurMessage = verifierMessageCandidature(message);
  // Arrivée juste après l'inscription depuis ce projet : la fiche vient d'être créée.
  useEffect(() => {
    if (avecPasser) mesurerProjets('projet_fiche_creee', { projet: projet.numero });
  }, [avecPasser, projet.numero]);

  const envoyer = async (sansMessage = false) => {
    if (!sansMessage && erreurMessage) return;
    setEnCours(true);
    setErreur(null);
    const texte = sansMessage ? '' : message.trim();
    const r = await presenterMaFiche({ numero: projet.numero, lots: choisis, message: texte });
    setEnCours(false);
    if (r.ok) {
      mesurerProjets('projet_candidature', { projet: projet.numero, avecMessage: texte ? 1 : 0 });
      setFait(true);
    } else if (/complet|fermées/.test(r.message)) setComplet(true);
    else setErreur(r.message);
  };

  const suite = (titre: string) =>
    autres.length ? (
      <div className="grid gap-3">
        <h3 className="m-0 text-[17px]">{titre}</h3>
        <ul className="m-0 grid list-none gap-3 p-0">
          {autres.map((p) => (
            <li key={p.numero}>
              <CarteProjet
                p={{ ...p, lien: `${routes.proProjets}/${p.numero}` }}
                maintenant={maintenant}
              />
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  if (fait)
    return (
      <section
        className="grid gap-4 rounded-[16px] border border-succes bg-succes-fond p-5"
        role="status"
      >
        <p className="m-0 flex items-start gap-2 text-[17px] font-bold">
          <CheckCircleIcon
            size={24}
            weight="fill"
            className="flex-none text-succes"
            aria-hidden="true"
          />
          Votre fiche est présentée au client. Vous serez prévenu dès qu’il la consulte.
        </p>
        {!fiche.verifiee ? (
          <p className="m-0 text-[15px]">
            Elle lui sera envoyée après la vérification de votre SIREN et de votre attestation
            décennale.
          </p>
        ) : null}
        {suite('D’autres projets pour vous')}
      </section>
    );

  if (complet)
    return (
      <section className="grid gap-4 rounded-[16px] border border-trait bg-blanc p-5">
        <p className="m-0 text-[17px] font-bold">
          Ce projet est complet : 5 fiches ont déjà été présentées pour votre métier.
        </p>
        <p className="m-0 text-[15px] text-neutre-800">Votre fiche est prête pour les suivants.</p>
        {suite('Les autres projets ouverts de votre secteur')}
      </section>
    );

  return (
    <section className="grid gap-4 rounded-[16px] border border-trait bg-blanc p-5 text-texte">
      <h2 className="m-0 text-[20px] leading-[1.25]">Présentez votre fiche au client</h2>
      <p className="m-0 text-[15px] text-neutre-800">
        {projet.titre}, {projet.lieu}
      </p>
      {lots.length > 1 ? (
        <fieldset className="m-0 grid gap-2 border-0 p-0">
          <legend className="mb-1 text-[15px] font-semibold">Vos lots sur ce projet</legend>
          {lots.map((l) => (
            <Checkbox
              key={l.id}
              checked={choisis.includes(l.id)}
              disabled={l.complet}
              onChange={(e) => {
                const c = e.target.checked;
                setChoisis((x) => (c ? [...x, l.id] : x.filter((y) => y !== l.id)));
              }}
            >
              {l.nom} · {l.complet ? 'Complet' : `${l.presentees}/${l.limite} fiches`}
            </Checkbox>
          ))}
        </fieldset>
      ) : lots[0] ? (
        <p className="m-0 text-[14px] text-neutre-800">
          Lot {lots[0].nom} · {lots[0].presentees}/{lots[0].limite} fiches présentées
        </p>
      ) : null}
      <Apercu f={fiche} />
      <ChampMessage
        valeur={message}
        onChange={setMessage}
        erreur={message ? erreurMessage : null}
      />
      {erreur ? <Banner tone="danger">{erreur}</Banner> : null}
      <Button
        type="button"
        disabled={enCours || !choisis.length || Boolean(erreurMessage)}
        onClick={() => void envoyer()}
        className="min-h-12 w-full"
      >
        {enCours ? 'Envoi…' : 'Présenter ma fiche au client'}
      </Button>
      {avecPasser ? (
        <button
          type="button"
          disabled={enCours || !choisis.length}
          onClick={() => void envoyer(true)}
          className="min-h-11 cursor-pointer border-0 bg-transparent text-[15px] font-semibold text-neutre-800 underline"
        >
          Passer
        </button>
      ) : null}
    </section>
  );
}
