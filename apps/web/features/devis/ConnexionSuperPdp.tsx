'use client';

import { formatDate } from '@ph/core/format';
import { Banner, bouton, BoutonAction, ConfirmDialog } from '@ph/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { posterJson } from '@/lib/posterJson';

const MESSAGES: Record<string, { tone: 'succes' | 'danger' | 'info'; texte: string }> = {
  connecte: {
    tone: 'succes',
    texte: 'Compte Super PDP relié : vos factures émises y seront transmises.',
  },
  refus: { tone: 'info', texte: 'Connexion annulée : rien n’a été relié.' },
  erreur: { tone: 'danger', texte: 'La connexion à Super PDP a échoué. Réessayez.' },
  indisponible: {
    tone: 'info',
    texte: 'La connexion à la plateforme agréée arrive bientôt : rien à faire pour l’instant.',
  },
};

/**
 * Plateforme agréée (D62) : l'entreprise relie SON compte Super PDP (gratuit jusqu'à 1 000
 * factures par mois) ; chaque facture émise y est alors transmise, et son encaissement déclaré.
 */
export function ConnexionSuperPdp({
  disponible,
  modifiable,
  connexion,
  retour,
}: {
  disponible: boolean;
  modifiable: boolean;
  connexion: {
    nom: string;
    numero: string;
    bacASable: boolean;
    aReconnecter: boolean;
    connecteLe?: number;
  } | null;
  retour?: string;
}) {
  const router = useRouter();
  const [confirmer, setConfirmer] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const message = retour ? MESSAGES[retour] : undefined;
  const deconnecter = async () => {
    setConfirmer(false);
    const r = await posterJson<unknown>('/api/pro/superpdp', { confirmer: true });
    if (!r.ok) return setErreur(r.message);
    router.refresh();
  };
  return (
    <section
      aria-labelledby="superpdp"
      className="grid max-w-[720px] gap-3 rounded-[12px] border border-trait p-4"
    >
      <h2 id="superpdp" className="m-0 text-lg">
        Facturation électronique
      </h2>
      <p className="m-0 text-[15px] text-neutre-800">
        À partir du 1er septembre 2027, vos factures aux professionnels doivent passer par une
        plateforme agréée, et vos encaissements auprès des particuliers être déclarés. Reliez votre
        compte Super PDP (gratuit jusqu’à 1 000 factures par mois) : chaque facture émise y sera
        transmise automatiquement.
      </p>
      {message ? <Banner tone={message.tone}>{message.texte}</Banner> : null}
      {erreur ? <Banner tone="danger">{erreur}</Banner> : null}
      {connexion ? (
        <>
          <p className="m-0 text-[15px]" data-testid="superpdp-relie">
            Relié à <strong>{connexion.nom || 'Super PDP'}</strong>
            {connexion.numero ? ` (SIREN ${connexion.numero})` : ''}
            {connexion.connecteLe ? ` depuis le ${formatDate(connexion.connecteLe)}` : ''}
            {connexion.bacASable ? ' · compte de test' : ''}
          </p>
          {connexion.aReconnecter ? (
            <Banner tone="danger">La connexion a expiré : reliez à nouveau votre compte.</Banner>
          ) : null}
        </>
      ) : null}
      {modifiable && disponible ? (
        <div className="flex flex-wrap gap-3">
          {!connexion || connexion.aReconnecter ? (
            <a href="/api/pro/superpdp/connexion" className={bouton({ variant: 'primaire' })}>
              {connexion ? 'Relier à nouveau' : 'Relier mon compte Super PDP'}
            </a>
          ) : (
            <BoutonAction variant="fantome" onClick={() => setConfirmer(true)}>
              Délier le compte
            </BoutonAction>
          )}
        </div>
      ) : null}
      {!disponible && !message ? (
        <p className="m-0 text-sm text-neutre-700">
          Bientôt disponible. En attendant, chaque facture se télécharge au format Factur-X.
        </p>
      ) : null}
      <ConfirmDialog
        open={confirmer}
        onOpenChange={setConfirmer}
        titre="Délier le compte Super PDP ?"
        libelleConfirmer="Délier"
        onConfirmer={deconnecter}
      >
        <p className="m-0">Les prochaines factures ne seront plus transmises automatiquement.</p>
      </ConfirmDialog>
    </section>
  );
}
