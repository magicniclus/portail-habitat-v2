'use client';

import {
  BLOCS_MAX,
  contrasteBlancSur,
  type BlocEdite,
  type ModeleEmailEdite,
} from '@ph/core/prospection';
import { Banner, Button, Field, Input, Select } from '@ph/ui';
import { useEffect, useState } from 'react';
import { ConfirmationAdmin } from '@/features/admin/ConfirmationAdmin';
import {
  enregistrerEmailProspection,
  envoyerEssaiEmailProspection,
  reinitialiserEmailProspection,
} from './actionsEmails';
import { ApercuEmail } from './ApercuEmail';
import { BlocEditable, LIBELLES_BLOC } from './BlocEditable';
import { PanneauIaEmail } from './PanneauIaEmail';

const NOUVEAU: Record<BlocEdite['type'], BlocEdite> = {
  titre: { type: 'titre', texte: 'Nouveau titre' },
  sousTitre: { type: 'sousTitre', texte: 'Nouveau sous-titre' },
  paragraphe: { type: 'paragraphe', texte: 'Votre texte, avec {{nom}} si besoin.' },
  bouton: { type: 'bouton', texte: 'Voir ma fiche', url: '{{lien}}' },
  image: { type: 'image', url: 'https://', alt: '' },
  alerte: { type: 'alerte', texte: 'Information importante', ton: 'info' },
  note: { type: 'note', texte: 'Petit texte' },
  separateur: { type: 'separateur' },
};

function Couleur({
  libelle,
  valeur,
  onChange,
}: {
  libelle: string;
  valeur: string;
  onChange: (v: string) => void;
}) {
  return (
    <Field label={libelle}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={valeur}
          onChange={(e) => onChange(e.target.value)}
          aria-label={libelle}
          className="size-11 cursor-pointer rounded-md border border-neutre-300 bg-white p-1"
        />
        <Input
          value={valeur}
          onChange={(e) => onChange(e.target.value)}
          className="max-w-32 font-mono"
        />
      </div>
    </Field>
  );
}

/**
 * Éditeur d'un email de prospection : blocs, couleurs, aperçu en direct, aide de l'IA. Les mentions
 * légales (origine de l'adresse, désabonnement, éditeur) sont ajoutées à l'envoi et ne se modifient pas.
 */
export function EditeurEmail({
  nom,
  libelle,
  initial,
  modifie,
  peutConfigurer,
  onSujet,
}: {
  nom: string;
  libelle: string;
  initial: ModeleEmailEdite;
  modifie: boolean;
  peutConfigurer: boolean;
  /** Prévient la séquence quand l'objet change (la carte de l'étape se met à jour en direct). */
  onSujet?: (sujet: string) => void;
}) {
  const [m, setM] = useState<ModeleEmailEdite>(initial);
  const [essai, setEssai] = useState<{ ton: 'succes' | 'danger'; texte: string } | null>(null);
  const [essaiEnCours, setEssaiEnCours] = useState(false);
  const [ajout, setAjout] = useState<BlocEdite['type']>('paragraphe');
  const maj = (i: number, b: BlocEdite) =>
    setM({ ...m, blocs: m.blocs.map((x, j) => (j === i ? b : x)) });
  const deplacer = (i: number, s: -1 | 1) => {
    const j = i + s;
    if (j < 0 || j >= m.blocs.length) return;
    const c = [...m.blocs];
    [c[i], c[j]] = [c[j]!, c[i]!];
    setM({ ...m, blocs: c });
  };
  // Un objet B vide n'existe pas : on ne l'envoie pas au serveur.
  const propre = (): ModeleEmailEdite => {
    const { sujetB, ...reste } = m;
    return sujetB?.trim() ? { ...reste, sujetB } : reste;
  };
  useEffect(() => onSujet?.(m.sujet), [m.sujet, onSujet]);
  const contraste = contrasteBlancSur(m.style.bouton);
  const desactive = peutConfigurer ? undefined : 'Permission requise : conversion.configurer';
  return (
    <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-3">
        <PanneauIaEmail nom={nom} contenu={m} onProposition={setM} desactive={!peutConfigurer} />
        <section className="grid gap-3 rounded-lg border border-neutre-300 bg-white p-3 sm:grid-cols-2">
          <Field label="Objet (70 caractères au plus)">
            <Input value={m.sujet} onChange={(e) => setM({ ...m, sujet: e.target.value })} />
          </Field>
          <Field label="Objet B : test A/B, facultatif (la moitié des entreprises le reçoit)">
            <Input
              value={m.sujetB ?? ''}
              placeholder="Laissez vide pour ne pas tester"
              onChange={(e) => setM({ ...m, sujetB: e.target.value })}
            />
          </Field>
          <Field label="Texte d’aperçu (dans la boîte de réception)">
            <Input
              value={m.preheader}
              onChange={(e) => setM({ ...m, preheader: e.target.value })}
            />
          </Field>
          <Couleur
            libelle="Couleur du liseré et des liens"
            valeur={m.style.accent}
            onChange={(v) => setM({ ...m, style: { ...m.style, accent: v } })}
          />
          <div>
            <Couleur
              libelle="Couleur du bouton"
              valeur={m.style.bouton}
              onChange={(v) => setM({ ...m, style: { ...m.style, bouton: v } })}
            />
            <p className={`m-0 mt-1 text-xs ${contraste >= 4.5 ? 'text-succes' : 'text-danger'}`}>
              Lisibilité du texte blanc : {contraste.toFixed(1)} sur 4,5 minimum
            </p>
          </div>
        </section>
        <ol className="m-0 grid list-none gap-2 p-0">
          {m.blocs.map((b, i) => (
            <BlocEditable
              key={i}
              bloc={b}
              onChange={(x) => maj(i, x)}
              onMonter={() => deplacer(i, -1)}
              onDescendre={() => deplacer(i, 1)}
              onRetirer={() => setM({ ...m, blocs: m.blocs.filter((_, j) => j !== i) })}
            />
          ))}
        </ol>
        <div className="flex flex-wrap items-end gap-2">
          <Select
            aria-label="Type de bloc à ajouter"
            value={ajout}
            onChange={(e) => setAjout(e.target.value as BlocEdite['type'])}
            className="max-w-48"
          >
            {Object.entries(LIBELLES_BLOC).map(([t, l]) => (
              <option key={t} value={t}>
                {l}
              </option>
            ))}
          </Select>
          <Button
            type="button"
            variant="secondaire"
            disabled={m.blocs.length >= BLOCS_MAX}
            onClick={() => setM({ ...m, blocs: [...m.blocs, NOUVEAU[ajout]] })}
          >
            Ajouter un bloc
          </Button>
        </div>
        <p className="m-0 text-sm text-neutre-700">
          Ajoutés automatiquement à l’envoi : la mention d’origine de l’adresse, le désabonnement et
          l’éditeur.
        </p>
        {essai ? <Banner tone={essai.ton}>{essai.texte}</Banner> : null}
        <div className="flex flex-wrap gap-2">
          <ConfirmationAdmin
            libelle="Enregistrer cet email"
            titre={`Enregistrer : ${libelle}`}
            description="Cette version sera utilisée à la place de celle du code pour les prochains envois. Les envois restent sur arrêt tant que vous ne les lancez pas."
            desactive={desactive}
            onConfirmer={(motif) => enregistrerEmailProspection({ nom, contenu: propre(), motif })}
          />
          <Button
            type="button"
            variant="secondaire"
            disabled={!peutConfigurer || essaiEnCours}
            onClick={async () => {
              setEssaiEnCours(true);
              setEssai(null);
              const e = await envoyerEssaiEmailProspection(nom, propre());
              setEssaiEnCours(false);
              setEssai(
                e
                  ? { ton: 'danger', texte: e }
                  : {
                      ton: 'succes',
                      texte:
                        'Essai mis en file : il arrive dans votre boîte avec l’objet « [Essai] … ».',
                    },
              );
            }}
          >
            {essaiEnCours ? 'Envoi…' : 'M’envoyer un essai'}
          </Button>
          {modifie ? (
            <ConfirmationAdmin
              libelle="Revenir à l’original"
              titre={`Revenir à l’email d’origine : ${libelle}`}
              description="Votre version est supprimée ; l’audit en garde une trace."
              danger
              desactive={desactive}
              onConfirmer={(motif) => reinitialiserEmailProspection({ nom, motif })}
            />
          ) : null}
        </div>
      </div>
      <ApercuEmail nom={nom} contenu={m} />
    </div>
  );
}
