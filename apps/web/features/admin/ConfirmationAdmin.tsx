'use client';

import { MOTIF_MIN } from '@ph/core/admin';
import { Banner, BoutonAction, Button, Checkbox, Feuille, Field, Textarea } from '@ph/ui';
import { useState, type ReactNode } from 'react';

/**
 * Action de l'admin (ADM-03) : par défaut, un simple bouton « Confirmer » (décision du
 * propriétaire du 31/12/2026) ; le journal d'audit reçoit un motif automatique. Actions très
 * importantes (argent, sanctions, suppression d'entreprise, RGPD, rôles, motif envoyé à
 * l'utilisateur) : `motifObligatoire`, motif saisi puis case de confirmation.
 */
export function ConfirmationAdmin({
  libelle,
  titre,
  description,
  danger = false,
  desactive,
  motifObligatoire = false,
  children,
  onConfirmer,
}: {
  libelle: string;
  titre: string;
  description: ReactNode;
  danger?: boolean;
  /** Infobulle « Permission requise : x.y » quand la permission manque (ADMIN §1). */
  desactive?: string | undefined;
  /** Action très importante : motif saisi (au moins quelques mots) et case de confirmation. */
  motifObligatoire?: boolean;
  /** Champs propres à l'action (nombre de crédits…), avant le motif. */
  children?: ReactNode;
  onConfirmer: (motif: string) => Promise<string | null>;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [motif, setMotif] = useState('');
  const [certain, setCertain] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const pret = !motifObligatoire || (motif.trim().length >= MOTIF_MIN && certain);

  const confirmer = async () => {
    setEnCours(true);
    setErreur(null);
    // Sans motif saisi : motif automatique pour le journal d'audit (le serveur en exige un).
    const e = await onConfirmer(
      motifObligatoire ? motif.trim() : `Confirmé depuis l’admin : ${titre}`,
    );
    setEnCours(false);
    if (e) setErreur(e);
    else {
      setOuvert(false);
      setMotif('');
      setCertain(false);
    }
  };

  return (
    <Feuille
      open={ouvert}
      onOpenChange={setOuvert}
      titre={titre}
      description={description}
      declencheur={
        <Button
          variant={danger ? 'danger' : 'secondaire'}
          disabled={Boolean(desactive)}
          title={desactive}
        >
          {libelle}
        </Button>
      }
      actions={
        <BoutonAction
          variant={danger ? 'danger' : 'primaire'}
          disabled={!pret || enCours}
          onClick={() => confirmer()}
        >
          Confirmer
        </BoutonAction>
      }
    >
      <div className="grid gap-4">
        {children}
        {!motifObligatoire ? null : (
          <>
            <Field label="Motif (obligatoire)">
              <Textarea value={motif} onChange={(e) => setMotif(e.target.value)} rows={3} />
            </Field>
            <Checkbox checked={certain} onChange={(e) => setCertain(e.target.checked)}>
              Je confirme cette action
            </Checkbox>
          </>
        )}
        {erreur ? <Banner tone="danger">{erreur}</Banner> : null}
      </div>
    </Feuille>
  );
}
