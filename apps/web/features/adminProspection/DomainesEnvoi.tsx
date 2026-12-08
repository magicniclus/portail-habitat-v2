'use client';

import type { LigneDomaine } from '@ph/firebase/prospection';
import { Card, CardBody, CardHeader, CardTitle, Field, Input } from '@ph/ui';
import { useState } from 'react';
import { ConfirmationAdmin } from '@/features/admin/ConfirmationAdmin';
import { ajouterDomaine } from './actionsDomaines';
import { CarteDomaine } from './CarteDomaine';

/** Domaines d'envoi de la prospection : le propriétaire en ajoute, chacun bâtit sa réputation. */
export function DomainesEnvoi({
  lignes,
  peutConfigurer,
  peutLancer,
  peutPiloter,
}: {
  lignes: LigneDomaine[];
  peutConfigurer: boolean;
  peutLancer: boolean;
  peutPiloter: boolean;
}) {
  const [domaine, setDomaine] = useState('');
  const [nom, setNom] = useState('Portail Travaux');
  const [plafond, setPlafond] = useState(2000);

  return (
    <div className="grid gap-4">
      <p className="m-0 max-w-[70ch] text-sm">
        Chaque domaine d’envoi construit sa propre réputation, de 50 emails le premier jour à son
        plafond. Le trafic se répartit entre ceux qui ont de la marge ; un domaine en difficulté se
        met en pause seul, sans toucher aux autres ni aux emails du site. Sans domaine prêt, aucun
        email de prospection ne part.
      </p>
      {lignes.length === 0 ? (
        <p className="m-0 text-sm text-neutre-700">Aucun domaine d’envoi pour l’instant.</p>
      ) : (
        lignes.map((l) => (
          <CarteDomaine
            key={l.domaine.id}
            l={l}
            peutConfigurer={peutConfigurer}
            peutLancer={peutLancer}
            peutPiloter={peutPiloter}
          />
        ))
      )}
      <Card>
        <CardHeader>
          <CardTitle>Ajouter un domaine d’envoi</CardTitle>
        </CardHeader>
        <CardBody className="grid gap-3 sm:grid-cols-3">
          <Field label="Nom de domaine (ex. envoi.exemple.fr)">
            <Input
              value={domaine}
              onChange={(e) => setDomaine(e.target.value)}
              autoComplete="off"
            />
          </Field>
          <Field label="Nom de l’expéditeur">
            <Input value={nom} onChange={(e) => setNom(e.target.value)} />
          </Field>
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
          <div className="sm:col-span-3">
            <ConfirmationAdmin
              libelle="Ajouter ce domaine"
              titre="Ajouter un domaine d’envoi"
              description="Le domaine est ajouté à l’arrêt : il ne pourra rien envoyer avant la vérification du DNS et son démarrage par le propriétaire."
              desactive={peutConfigurer ? undefined : 'Permission requise : conversion.configurer'}
              onConfirmer={async (motif) => {
                const e = await ajouterDomaine({
                  domaine,
                  nomExpediteur: nom,
                  plafondJour: plafond,
                  motif,
                });
                if (!e) setDomaine('');
                return e;
              }}
            />
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
