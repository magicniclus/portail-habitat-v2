'use client';

import type { ReglagesProspection as Reglages } from '@ph/firebase/prospection';
import { Banner, Card, CardBody, CardHeader, CardTitle, Checkbox, Field, Input } from '@ph/ui';
import { useState } from 'react';
import { ConfirmationAdmin } from '@/features/admin/ConfirmationAdmin';
import { arreterProspection, enregistrerReglagesProspection, lancerProspection } from './actions';

const MOTIFS_ARRET = { rebonds: 'trop d’adresses en erreur', plaintes: 'trop de signalements' };

/** Interrupteur des envois (livré sur arrêt) et rythme de mise en ligne des fiches. */
export function ReglagesProspection({
  actuel,
  peutConfigurer,
  peutLancer,
  peutArreter,
}: {
  actuel: Reglages;
  peutConfigurer: boolean;
  peutLancer: boolean;
  peutArreter: boolean;
}) {
  const [plafondJour, setPlafondJour] = useState(actuel.envois.plafondJour);
  const [montee, setMontee] = useState(actuel.envois.monteeProgressive);
  const [pub, setPub] = useState(actuel.publication);
  const [departements, setDepartements] = useState(actuel.publication.departements.join(', '));
  const [mot, setMot] = useState('');
  const { actif, arretAuto } = actuel.envois;

  return (
    <div className="grid gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Envois aux entreprises : {actif ? 'en marche' : 'à l’arrêt'}</CardTitle>
        </CardHeader>
        <CardBody className="grid gap-3">
          <p className="m-0 text-sm">
            Tant que l’interrupteur est sur arrêt, aucun email ni SMS de prospection ne part, quoi
            qu’il arrive. Seul le propriétaire peut l’allumer.
          </p>
          {arretAuto ? (
            <Banner tone="danger">
              Arrêt automatique le {new Date(arretAuto.le).toLocaleDateString('fr-FR')} :{' '}
              {MOTIFS_ARRET[arretAuto.motif]}.
            </Banner>
          ) : null}
          <div>
            {actif ? (
              <ConfirmationAdmin
                libelle="Arrêter les envois"
                titre="Arrêter les envois"
                description="Plus aucun email ni SMS de prospection ne part, dès maintenant."
                danger
                desactive={peutArreter ? undefined : 'Permission requise : conversion.piloter'}
                onConfirmer={(motif) => arreterProspection(motif)}
              />
            ) : (
              <ConfirmationAdmin
                motifObligatoire
                libelle="Lancer les envois"
                titre="Lancer les envois"
                description="Les emails partent vers de vraies entreprises, dans la limite du plafond du jour."
                danger
                desactive={peutLancer ? undefined : 'Réservé au propriétaire'}
                onConfirmer={(motif) => lancerProspection(mot.trim(), motif)}
              >
                <Field label="Tapez LANCER pour confirmer">
                  <Input value={mot} onChange={(e) => setMot(e.target.value)} autoComplete="off" />
                </Field>
              </ConfirmationAdmin>
            )}
          </div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Plafond des envois</CardTitle>
        </CardHeader>
        <CardBody className="grid gap-3 sm:grid-cols-2">
          <Field label="Emails de prospection max. par jour">
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              max={20000}
              value={plafondJour}
              onChange={(e) => setPlafondJour(Number(e.target.value))}
            />
          </Field>
          <Checkbox checked={montee} onChange={(e) => setMontee(e.target.checked)}>
            Montée progressive (50 le premier jour, puis par paliers)
          </Checkbox>
        </CardBody>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Mise en ligne des fiches d’entreprises</CardTitle>
        </CardHeader>
        <CardBody className="grid gap-3 sm:grid-cols-2">
          <p className="m-0 text-sm sm:col-span-2">
            Les fiches sont mises en ligne chaque matin, par petites vagues, les plus complètes
            d’abord. Indépendant des envois : aucune entreprise n’est contactée.
          </p>
          <Checkbox
            checked={pub.actif}
            onChange={(e) => setPub({ ...pub, actif: e.target.checked })}
          >
            Mise en ligne ouverte
          </Checkbox>
          <Field label="Fiches par jour (5 000 au plus)">
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              max={5000}
              value={pub.parJour}
              onChange={(e) => setPub({ ...pub, parJour: Number(e.target.value) })}
            />
          </Field>
          <Field label="Départements ouverts (vide = France entière, 30 au plus)">
            <Input
              value={departements}
              placeholder="33, 40, 64"
              onChange={(e) => setDepartements(e.target.value)}
            />
          </Field>
          <Field label="Proposées à Google : 0 aucune, 1 RGE, 2 + sociétés, 3 toutes">
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              max={3}
              value={pub.indexerJusqua}
              onChange={(e) => setPub({ ...pub, indexerJusqua: Number(e.target.value) })}
            />
          </Field>
        </CardBody>
      </Card>
      <div>
        <ConfirmationAdmin
          libelle="Enregistrer"
          titre="Enregistrer les réglages"
          description="Les nouvelles valeurs s’appliquent à la prochaine vague. L’interrupteur des envois ne change pas."
          desactive={peutConfigurer ? undefined : 'Permission requise : conversion.configurer'}
          onConfirmer={(motif) =>
            enregistrerReglagesProspection({
              plafondJour,
              monteeProgressive: montee,
              publication: {
                ...pub,
                departements: departements
                  .split(/[\s,;]+/)
                  .map((d) => d.trim().toUpperCase())
                  .filter(Boolean),
              },
              motif,
            })
          }
        />
      </div>
    </div>
  );
}
