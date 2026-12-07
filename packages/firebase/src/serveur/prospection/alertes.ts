import { plagesGeohash } from '@ph/core/geo';
import { vuePubliqueProjet } from '@ph/core/projets';
import {
  RAYON_ALERTE_KM,
  entreprisesAAlerter,
  type EntrepriseAlertable,
} from '@ph/core/prospection';
import { FieldValue, Timestamp, type QueryDocumentSnapshot } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import { versProjet } from '../projets/lecture';
import {
  MODELE_ALERTE,
  canalProjetsOuvert,
  donneesEmailProspect,
  prospectionAllumee,
  type ServicesPlanification,
} from './envois';

const SCHEMA_VERSION = 1;

export interface BilanAlerte {
  alertees: number;
  raison?: 'arret' | 'canal_ferme' | 'projet_ferme';
}

/**
 * Alerte « une demande près de chez vous » : à la publication d'un projet à chiffrer, prévient par
 * email les entreprises non inscrites du même métier à moins de 50 km, les plus proches d'abord.
 * Rien tant que l'interrupteur de la prospection est sur arrêt ; chaque email repasse ensuite par
 * la porte du départ (plafond du jour, taux, entreprise toujours contactable). Une entreprise
 * désabonnée, opposée, inscrite ou dont la fiche est retirée n'est jamais prévenue.
 *
 * Coût : une requête par zone autour du chantier, sur les seules entreprises contactables.
 */
export async function alerterProspects(
  s: ServicesPlanification,
  projetId: string,
): Promise<BilanAlerte> {
  const maintenant = s.horloge();
  if (!(await prospectionAllumee(s.db))) return { alertees: 0, raison: 'arret' };
  if (!(await canalProjetsOuvert(s.db))) return { alertees: 0, raison: 'canal_ferme' };
  const doc = await s.db.doc(chemins.projet(projetId)).get();
  const projet = doc.exists ? versProjet(doc) : null;
  const vue = projet && vuePubliqueProjet(projet, { nomMetier: s.nomMetier, maintenant });
  if (!projet || !vue?.ouvert) return { alertees: 0, raison: 'projet_ferme' };

  const base = s.db
    .collection(collections.entreprisesProspect)
    .where('contact', '==', 'contactable');
  const lots = await Promise.all(
    plagesGeohash(projet.geo, RAYON_ALERTE_KM).map(([debut, fin]) =>
      base.where('geohash', '>=', debut).where('geohash', '<', fin).get(),
    ),
  );
  const docs = new Map<string, QueryDocumentSnapshot>();
  for (const d of lots.flatMap((l) => l.docs)) docs.set(d.id, d);
  const cibles = entreprisesAAlerter(
    [...docs.values()].map((d): EntrepriseAlertable => ({
      ...(d.data() as EntrepriseAlertable),
      siret: d.id,
      alerte: {
        dernierLe: (d.get('alerte.dernierLe') as Timestamp | undefined)?.toMillis() ?? 0,
        projets: (d.get('alerte.projets') as number[] | undefined) ?? [],
      },
    })),
    { numero: projet.numero, geo: projet.geo, metiersIds: vue.metiersIds },
    maintenant,
  );

  const date = Timestamp.fromMillis(maintenant);
  let alertees = 0;
  for (const cible of cibles) {
    const d = docs.get(cible.siret)!;
    const res = (await s.notifier({
      modele: MODELE_ALERTE,
      destinataire: { email: cible.email! },
      refObjet: d.ref.path,
      // Un email par projet et par entreprise, même si le déclencheur se rejoue.
      variante: `projet-${projet.numero}`,
      donnees: {
        ...donneesEmailProspect(d, s.nomMetier, maintenant, vue),
        distanceKm: cible.distanceKm,
      },
    })) as { email?: string; ignores?: Record<string, string> } | undefined;
    // Arrêt posé pendant l'envoi : on s'arrête là.
    if (res?.ignores?.email === 'prospection_arretee') break;
    if (!res?.email) {
      if (res?.ignores?.email === 'bloque_suppression')
        await d.ref.update({
          contact: 'desinscrit',
          aContacterLe: FieldValue.delete(),
          updatedAt: date,
        });
      continue;
    }
    await d.ref.update({
      'alerte.dernierLe': date,
      'alerte.nombre': FieldValue.increment(1),
      'alerte.projets': FieldValue.arrayUnion(projet.numero),
      updatedAt: date,
    });
    alertees += 1;
  }
  if (alertees > 0) {
    const compteurs = {
      schemaVersion: SCHEMA_VERSION,
      alertes: FieldValue.increment(alertees),
      updatedAt: date,
    };
    const ecritures = s.db.batch();
    for (const cle of [new Date(maintenant).toISOString().slice(0, 10), 'total'])
      ecritures.set(s.db.doc(chemins.statsProspection(cle)), compteurs, { merge: true });
    await ecritures.commit();
  }
  return { alertees };
}
