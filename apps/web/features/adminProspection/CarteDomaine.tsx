'use client';

import {
  ETATS_DOMAINE,
  enregistrementsAttendus,
  type EnregistrementDns,
} from '@ph/core/prospection';
import { formatNombre } from '@ph/core/format';
import type { LigneDomaine } from '@ph/firebase/prospection';
import { Badge, Banner, Button, Card, CardBody, CardHeader, CardTitle, Field, Input } from '@ph/ui';
import { useState } from 'react';
import { ConfirmationAdmin } from '@/features/admin/ConfirmationAdmin';
import {
  changerPlafondDomaine,
  demarrerDomaine,
  leverPauseDomaine,
  mettreEnPauseDomaine,
  verifierDomaine,
} from './actionsDomaines';

const SIGNATURES = [
  ['spf', 'SPF'],
  ['dkim', 'DKIM'],
  ['dmarc', 'DMARC'],
] as const;

function Enregistrement({ e }: { e: EnregistrementDns }) {
  return (
    <li className="grid gap-1 rounded-lg border border-trait p-3 text-sm">
      <p className="m-0 font-semibold">{e.cle.toUpperCase()} · TXT</p>
      <p className="m-0 break-all">
        Nom : <code>{e.nom}</code>
      </p>
      <p className="m-0 break-all">
        Valeur : <code>{e.valeur}</code>
      </p>
      {e.aCompleter ? <p className="m-0 text-attention">{e.aCompleter}</p> : null}
    </li>
  );
}

/** Un domaine d'envoi : état, compteurs, signatures DNS, et les gestes qu'il permet. */
export function CarteDomaine({
  l,
  peutConfigurer,
  peutLancer,
  peutPiloter,
}: {
  l: LigneDomaine;
  peutConfigurer: boolean;
  peutLancer: boolean;
  peutPiloter: boolean;
}) {
  const { domaine: d, etat } = l;
  const [plafond, setPlafond] = useState(d.plafondJour);
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const meta = ETATS_DOMAINE[etat];
  const manque = (permission: string, ok: boolean) =>
    ok ? undefined : `Permission requise : ${permission}`;

  const verifier = async () => {
    setEnCours(true);
    setMessage(await verifierDomaine(d.id));
    setEnCours(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          {d.domaine} <Badge tone={meta.tone}>{meta.libelle}</Badge>
        </CardTitle>
      </CardHeader>
      <CardBody className="grid gap-3">
        <p className="m-0 text-sm">{meta.etape}</p>
        {d.pauseAuto ? (
          <Banner tone="danger">
            Pause automatique le {new Date(d.pauseAuto.le).toLocaleDateString('fr-FR')} :{' '}
            {d.pauseAuto.motif === 'rebonds' ? 'trop d’adresses en erreur' : 'trop de signalements'}
            .
          </Banner>
        ) : null}
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {SIGNATURES.map(([cle, nom]) => (
            <li key={cle}>
              <Badge tone={d.verifie[cle] ? 'succes' : 'attention'}>
                {nom} {d.verifie[cle] ? 'en place' : 'absent'}
              </Badge>
            </li>
          ))}
        </ul>
        <p className="m-0 text-sm text-neutre-700">
          Aujourd’hui : {formatNombre(l.envoyesAujourdHui)} sur {formatNombre(l.plafondAujourdHui)}{' '}
          · 7 jours : {formatNombre(l.envoyes7j)} envoyés, {formatNombre(l.rebonds7j)} en erreur,{' '}
          {formatNombre(l.plaintes7j)} signalements · expéditeur : {d.de}
        </p>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">
            Enregistrements DNS à ajouter chez le registraire
          </summary>
          <ul className="m-0 grid list-none gap-2 p-0">
            {enregistrementsAttendus(d.domaine).map((e) => (
              <Enregistrement key={e.cle} e={e} />
            ))}
          </ul>
        </details>
        {message ? <Banner tone="danger">{message}</Banner> : null}
        <div className="flex flex-wrap items-end gap-3">
          <Button
            variant="secondaire"
            disabled={enCours || !peutConfigurer}
            title={manque('conversion.configurer', peutConfigurer)}
            onClick={verifier}
          >
            Vérifier le DNS
          </Button>
          {etat === 'a_demarrer' ? (
            <ConfirmationAdmin
              libelle="Démarrer la mise en réputation"
              titre="Démarrer ce domaine"
              description="Le plafond de ce domaine monte chaque jour (50 le premier). Rien ne part tant que l’interrupteur des envois est sur arrêt."
              desactive={peutLancer ? undefined : 'Réservé au propriétaire'}
              onConfirmer={(motif) => demarrerDomaine(d.id, motif)}
            />
          ) : null}
          {etat === 'pause_auto' ? (
            <ConfirmationAdmin
              libelle="Lever la pause"
              titre="Lever la pause automatique"
              description="Faites-le seulement une fois la cause trouvée : un domaine abîmé ne se répare pas."
              danger
              desactive={peutLancer ? undefined : 'Réservé au propriétaire'}
              onConfirmer={(motif) => leverPauseDomaine(d.id, motif)}
            />
          ) : (
            <ConfirmationAdmin
              libelle={d.statut === 'pause' ? 'Reprendre' : 'Mettre en pause'}
              titre={d.statut === 'pause' ? 'Reprendre les envois' : 'Mettre ce domaine en pause'}
              description="Réversible : le domaine garde sa réputation."
              desactive={manque('conversion.piloter', peutPiloter)}
              onConfirmer={(motif) =>
                mettreEnPauseDomaine(d.id, d.statut === 'pause' ? 'actif' : 'pause', motif)
              }
            />
          )}
          <Field label="Plafond par jour">
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              max={20000}
              value={plafond}
              onChange={(e) => setPlafond(Number(e.target.value))}
            />
          </Field>
          <ConfirmationAdmin
            libelle="Enregistrer le plafond"
            titre="Changer le plafond de ce domaine"
            description="S’applique dès aujourd’hui, sans jamais dépasser la montée en réputation."
            desactive={manque('conversion.configurer', peutConfigurer)}
            onConfirmer={(motif) => changerPlafondDomaine(d.id, plafond, motif)}
          />
        </div>
      </CardBody>
    </Card>
  );
}
