import { casseVille } from '@ph/core/format';
import type { NomModele } from '@ph/core/notifications';
import {
  creneauEnvoi,
  deciderEnvoiProspection,
  conditionRemplie,
  dansCible,
  cibleVide,
  etapeProspection,
  type EtapeSequence,
  varianteSujet,
  projetPourProspect,
  plafondDuJour,
  slugEntreprise,
  tailleLot,
  type CibleProspection,
  type CompteursProspection,
  type DecisionEnvoiProspection,
  type ProjetDansEmail,
  type ProjetProposable,
  compterDemandesParDepartement,
  demandesAMontrer,
} from '@ph/core/prospection';
import { FLAGS } from '@ph/core/flags';
import { vuePubliqueProjet } from '@ph/core/projets';
import {
  FieldValue,
  Timestamp,
  type DocumentSnapshot,
  type Firestore,
  type Query,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import type { Notifier } from '../comptes/services';
import { lireProjetsPublies } from '../projets/lecture';
import { lireConfigProspection } from './admin';
import { compterRetourDomaine } from './domaines';
import { lireModeleEmailProspection } from './modelesEmail';
import { compterEmailParModele } from './statsEmails';
import { rangPremierContact, repartition } from './rang';

/** Alerte « une demande près de chez vous » (`alertes.ts`). */
export const MODELE_ALERTE = 'prospection-demande';
const SCHEMA_VERSION = 1;
const J = 86_400_000;
const jourDe = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** Avant cette date, `aContacterLe` est un rang d'attente (premier contact), pas une échéance. */
const DEBUT_ECHEANCES = Date.UTC(2020, 0, 1);

const refsSemaine = (db: Firestore, maintenant: number) =>
  Array.from({ length: 7 }, (_, i) => db.doc(chemins.statsProspection(jourDe(maintenant - i * J))));

function compter(jours: readonly DocumentSnapshot[]): CompteursProspection {
  const somme = (champ: string) =>
    jours.reduce((n, d) => n + ((d.get(champ) as number | undefined) ?? 0), 0);
  return {
    envoyesAujourdHui: (jours[0]?.get('envoyes') as number | undefined) ?? 0,
    envoyes7j: somme('envoyes'),
    rebonds7j: somme('rebonds'),
    plaintes7j: somme('plaintes'),
  };
}

/** Vrai seulement si le propriétaire a allumé les envois et qu'aucun arrêt automatique n'est posé. */
export async function prospectionAllumee(db: Firestore): Promise<boolean> {
  const c = await lireConfigProspection(db);
  return c.actif === true && typeof c.allumeLe === 'number' && !c.arretAuto;
}

/**
 * Dernière porte avant un envoi de prospection : relit l'interrupteur, le plafond du jour et les
 * taux de rebond et de plainte, puis réserve une place dans le compteur du jour. Un seuil dépassé
 * éteint la machine (arrêt automatique) : seul le propriétaire peut la rallumer.
 */
export async function reserverEnvoiProspection(
  db: Firestore,
  maintenant: number,
): Promise<DecisionEnvoiProspection> {
  const refConfig = db.doc(chemins.configProspection());
  const date = Timestamp.fromMillis(maintenant);
  return db.runTransaction(async (t) => {
    // Lu dans la transaction : un arrêt posé à l'instant bloque cet envoi.
    await t.get(refConfig);
    const config = await lireConfigProspection(db);
    const refs = refsSemaine(db, maintenant);
    const decision = deciderEnvoiProspection(config, compter(await t.getAll(...refs)), maintenant);
    if (decision.autorise) {
      t.set(
        refs[0]!,
        { schemaVersion: SCHEMA_VERSION, envoyes: FieldValue.increment(1), updatedAt: date },
        { merge: true },
      );
    } else if (decision.raison === 'rebonds' || decision.raison === 'plaintes') {
      t.set(
        refConfig,
        { actif: false, arretAuto: { le: date, motif: decision.raison }, updatedAt: date },
        { merge: true },
      );
    }
    return decision;
  });
}

const siretDeRef = (refObjet: string) =>
  refObjet.startsWith(`${collections.entreprisesProspect}/`) ? refObjet.split('/')[1] : undefined;

/** L'entreprise peut-elle encore recevoir un email (ni inscrite, ni opposée, ni retirée) ? */
export async function prospectContactable(db: Firestore, refObjet: string): Promise<boolean> {
  const siret = siretDeRef(refObjet);
  if (!siret) return false;
  const d = await db.doc(chemins.entrepriseProspect(siret)).get();
  return (
    d.exists &&
    d.get('contact') === 'contactable' &&
    !d.get('artisanId') &&
    d.get('publication.etat') === 'publiee'
  );
}

/**
 * Porte du départ d'un email de prospection (tâche d'envoi) : entreprise toujours contactable,
 * interrupteur allumé, plafond du jour et taux respectés. Une nouvelle tentative après une panne
 * du fournisseur ne compte pas deux fois.
 */
export async function autoriserEnvoiProspection(
  db: Firestore,
  envoi: { id: string; refObjet: string; reserveProspection?: boolean; modele?: string },
  maintenant: number,
): Promise<boolean> {
  if (!(await prospectContactable(db, envoi.refObjet))) return false;
  const autorise = envoi.reserveProspection
    ? await prospectionAllumee(db)
    : (await reserverEnvoiProspection(db, maintenant)).autorise;
  if (!autorise) {
    // Une alerte annulée n'est pas une étape de la séquence : rien à remettre.
    if (envoi.modele !== MODELE_ALERTE) await remettreEtape(db, envoi.refObjet, maintenant);
    return false;
  }
  if (envoi.reserveProspection) return true;
  // Test A/B : la variante est figée sur l'email au moment de la réservation, pour les retours.
  const ab = envoi.modele
    ? await lireModeleEmailProspection(db, envoi.modele).catch(() => null)
    : null;
  const variante = ab?.sujetB ? varianteSujet(envoi.refObjet, envoi.modele!) : undefined;
  await db
    .collection(collections.emails)
    .doc(envoi.id)
    .update({ reserveProspection: true, ...(variante ? { abSujet: variante } : {}) });
  // Une seule fois par email (la nouvelle tentative après panne passe par `reserveProspection`).
  await compterEmailParModele(db, envoi.modele, 'envoyes', maintenant, variante).catch(
    () => undefined,
  );
  return true;
}

/**
 * Départ refusé avant la réservation (aucun domaine d'envoi disponible) : l'étape n'a pas eu lieu,
 * elle est remise dans la file, comme pour un arrêt ou un plafond.
 */
export async function refuserDepartProspection(
  db: Firestore,
  envoi: { refObjet: string; modele?: string },
  maintenant: number,
): Promise<void> {
  if (envoi.modele !== MODELE_ALERTE) await remettreEtape(db, envoi.refObjet, maintenant);
}

/**
 * Email annulé au départ (arrêt ou plafond) alors que l'entreprise reste contactable : l'étape
 * n'a pas eu lieu, elle est remise dans la file pour le jour où les envois reprennent.
 */
async function remettreEtape(db: Firestore, refObjet: string, maintenant: number): Promise<void> {
  const siret = siretDeRef(refObjet);
  if (!siret) return;
  const ref = db.doc(chemins.entrepriseProspect(siret));
  await db.runTransaction(async (t) => {
    const d = await t.get(ref);
    const etape = (d.get('sequence.etape') as number | undefined) ?? 0;
    if (etape < 1) return;
    const date = Timestamp.fromMillis(maintenant);
    t.update(
      ref,
      etape === 1
        ? {
            sequence: FieldValue.delete(),
            aContacterLe: rangPremierContact((d.get('publication.priorite') as number) ?? 9),
            updatedAt: date,
          }
        : { 'sequence.etape': etape - 1, aContacterLe: date, updatedAt: date },
    );
  });
}

const CHAMP_EVENEMENT = {
  delivre: 'delivres',
  ouvert: 'ouverts',
  clic: 'clics',
  rebond: 'rebonds',
  plainte: 'plaintes',
} as const;

/**
 * Retour du fournisseur sur un email de prospection : compteurs du jour ; une adresse en erreur ou
 * un signalement arrêtent la séquence de l'entreprise, et la machine si un seuil est dépassé.
 */
export async function suivreEvenementProspection(
  db: Firestore,
  envoi: {
    refObjet: string;
    dejaCompte: boolean;
    domaine?: string;
    modele?: string;
    variante?: 'A' | 'B';
  },
  type: keyof typeof CHAMP_EVENEMENT,
  maintenant: number,
): Promise<void> {
  const date = Timestamp.fromMillis(maintenant);
  if (!envoi.dejaCompte) {
    await db.doc(chemins.statsProspection(jourDe(maintenant))).set(
      {
        schemaVersion: SCHEMA_VERSION,
        [CHAMP_EVENEMENT[type]]: FieldValue.increment(1),
        updatedAt: date,
      },
      { merge: true },
    );
  }
  if (!envoi.dejaCompte)
    await compterEmailParModele(
      db,
      envoi.modele,
      CHAMP_EVENEMENT[type],
      maintenant,
      envoi.variante,
    ).catch(() => undefined);
  if (type !== 'rebond' && type !== 'plainte') return;
  // Le retour compte aussi pour le domaine d'envoi d'où l'email est parti (sa propre réputation).
  if (envoi.domaine && !envoi.dejaCompte) {
    await compterRetourDomaine(db, envoi.domaine, type, maintenant).catch(() => undefined);
  }
  const siret = siretDeRef(envoi.refObjet);
  if (siret) {
    await db
      .doc(chemins.entrepriseProspect(siret))
      .update({
        contact: type === 'rebond' ? 'rebond' : 'desinscrit',
        aContacterLe: FieldValue.delete(),
        updatedAt: date,
      })
      .catch(() => undefined);
  }
  const config = await lireConfigProspection(db);
  if (!config.actif) return;
  const compteurs = compter(await db.getAll(...refsSemaine(db, maintenant)));
  // Plafond mis de côté : seuls les taux comptent ici.
  const d = deciderEnvoiProspection(config, { ...compteurs, envoyesAujourdHui: 0 }, maintenant);
  if (!d.autorise && (d.raison === 'rebonds' || d.raison === 'plaintes')) {
    await db
      .doc(chemins.configProspection())
      .set(
        { actif: false, arretAuto: { le: date, motif: d.raison }, updatedAt: date },
        { merge: true },
      );
  }
}

export interface BilanPlanification {
  planifies: number;
  /** Séquences arrêtées en route (désabonnement, entreprise inscrite ou opposée entre-temps). */
  arretes: number;
  raison?: 'arret' | 'arret_auto' | 'rebonds' | 'plaintes' | 'plafond' | 'hors_creneau';
}

export interface ServicesPlanification {
  db: Firestore;
  horloge: () => number;
  notifier: Notifier;
  nomMetier: (id: string) => string | undefined;
}

/**
 * Vrais projets à chiffrer encore ouverts (canal « projets », D95), du plus récent au plus ancien.
 * Vide tant que le canal est fermé (flag `projetsGratuits`) : leurs pages ne sont alors pas en ligne.
 * Une lecture de 300 documents au plus par passage, quel que soit le nombre d'emails.
 */
/** Canal « projets à chiffrer » ouvert (flag `projetsGratuits`) : sinon leurs pages ne sont pas en ligne. */
export async function canalProjetsOuvert(db: Firestore): Promise<boolean> {
  const valeurs = (await db.doc(chemins.configFlags()).get()).get('valeurs') as
    Record<string, boolean> | undefined;
  return valeurs?.projetsGratuits ?? FLAGS.projetsGratuits.defaut;
}

async function projetsOuverts(s: ServicesPlanification, maintenant: number) {
  if (!(await canalProjetsOuvert(s.db))) return [];
  return (await lireProjetsPublies(s.db))
    .map((p) => vuePubliqueProjet(p, { nomMetier: s.nomMetier, maintenant }))
    .filter((p) => p.ouvert);
}

/** Pages de 400 fiches lues au plus pour remplir un lot dans la cible (borne les lectures). */
const PAGES_CIBLE_MAX = 10;

/**
 * Lot de fiches à contacter. Sans cible : les `reste` premières. Avec cible : on parcourt la file
 * par pages et on ne garde que les fiches du bon département et du bon métier.
 */
async function lotDuRang(
  requete: Query,
  reste: number,
  cible: CibleProspection | undefined,
): Promise<QueryDocumentSnapshot[]> {
  if (!cible) return (await requete.limit(reste).get()).docs;
  const gardes: QueryDocumentSnapshot[] = [];
  let apres: QueryDocumentSnapshot | undefined;
  for (let page = 0; page < PAGES_CIBLE_MAX && gardes.length < reste; page += 1) {
    const lu = await (apres ? requete.startAfter(apres) : requete).limit(400).get();
    for (const d of lu.docs) {
      const metiers = (d.get('metiers') as string[] | undefined) ?? [
        d.get('metierPrincipal') as string,
      ];
      if (dansCible(cible, { departement: d.get('departement') as string, metiers }))
        gardes.push(d);
      if (gardes.length >= reste) break;
    }
    if (lu.size < 400) break;
    apres = lu.docs.at(-1);
  }
  return gardes;
}

/**
 * Passage horaire : met en file les emails de prospection dus, relances d'abord, puis premiers
 * contacts, dans la limite du plafond du jour réparti sur les heures de bureau. Ne fait rien tant
 * que l'interrupteur est sur arrêt. Chaque envoi repasse par `reserverEnvoiProspection` au départ.
 */
export async function planifierProspection(s: ServicesPlanification): Promise<BilanPlanification> {
  const maintenant = s.horloge();
  const bilan: BilanPlanification = { planifies: 0, arretes: 0 };
  const config = await lireConfigProspection(s.db);
  const refJour = s.db.doc(chemins.statsProspection(jourDe(maintenant)));
  const jours = await s.db.getAll(...refsSemaine(s.db, maintenant));
  const decision = deciderEnvoiProspection(config, compter(jours), maintenant);
  if (!decision.autorise) return { ...bilan, raison: decision.raison };
  const creneau = creneauEnvoi(maintenant);
  if (!creneau.ouvert) return { ...bilan, raison: 'hors_creneau' };
  const dejaPlanifies = (jours[0]!.get('planifies') as number | undefined) ?? 0;
  let reste = tailleLot(
    plafondDuJour(config, maintenant) - dejaPlanifies,
    creneau.passagesRestants,
  );
  if (reste === 0) return { ...bilan, raison: 'plafond' };

  const date = Timestamp.fromMillis(maintenant);
  const base = s.db.collection(collections.entreprisesProspect);
  const debut = Timestamp.fromMillis(DEBUT_ECHEANCES);
  const requetes = [
    // Relances arrivées à échéance : elles passent avant les nouveaux contacts.
    base.where('aContacterLe', '>=', debut).where('aContacterLe', '<=', date),
    base.where('aContacterLe', '<', debut),
  ];
  const premiers: { departement?: unknown; metierPrincipal?: unknown }[] = [];
  const projets = await projetsOuverts(s, maintenant);
  const demandes = await demandesDeLaSemaine(s, maintenant);
  for (const [rang, requete] of requetes.entries()) {
    if (reste <= 0 || bilan.raison) break;
    // Le filtre ne vise que les premiers contacts : une entreprise déjà contactée finit sa séquence.
    const filtre = rang === 1 && !cibleVide(config.cible);
    const lot = await lotDuRang(
      requete.orderBy('aContacterLe'),
      reste,
      filtre ? config.cible : undefined,
    );
    for (const d of lot) {
      const issue = await contacter(s, d, maintenant, projets, demandes, config.sequence);
      if (issue === 'interrompu') {
        // Arrêt posé pendant le passage : on s'arrête là, la file reste intacte.
        bilan.raison = 'arret';
        break;
      }
      if (issue === 'planifie') {
        bilan.planifies += 1;
        reste -= 1;
        if (!d.get('sequence'))
          premiers.push({
            departement: d.get('departement'),
            metierPrincipal: d.get('metierPrincipal'),
          });
      } else if (issue === 'arrete') bilan.arretes += 1;
    }
  }
  if (bilan.planifies > 0) {
    const compteurs = {
      schemaVersion: SCHEMA_VERSION,
      planifies: FieldValue.increment(bilan.planifies),
      contactees: FieldValue.increment(premiers.length),
      updatedAt: date,
    };
    const ecritures = s.db.batch();
    ecritures.set(refJour, compteurs, { merge: true });
    ecritures.set(
      s.db.doc(chemins.statsProspection('total')),
      {
        schemaVersion: SCHEMA_VERSION,
        ...repartition('contactees', premiers),
        updatedAt: date,
      },
      { merge: true },
    );
    await ecritures.commit();
  }
  return bilan;
}

/**
 * Vraies demandes des 7 derniers jours par département, lues une fois par passage (seul le code
 * postal et le statut sont lus ; aucune donnée du client ne sort d'ici).
 */
async function demandesDeLaSemaine(
  s: ServicesPlanification,
  maintenant: number,
): Promise<Record<string, number>> {
  const snap = await s.db
    .collection(collections.demandes)
    .where('createdAt', '>=', Timestamp.fromMillis(maintenant - 7 * 86_400_000))
    .select('adresseChantier.codePostal', 'statut')
    .get();
  return compterDemandesParDepartement(
    snap.docs.map((x) => ({
      codePostal: x.get('adresseChantier.codePostal') as string | undefined,
      statut: x.get('statut') as string | undefined,
    })),
  );
}

/**
 * Données d'un email de prospection (séquence ou alerte) : l'entreprise, sa fiche, l'origine de
 * son adresse et, s'il y en a un, le vrai projet à montrer (liste blanche, aucune donnée du client).
 */
export function donneesEmailProspect(
  d: DocumentSnapshot,
  nomMetier: (id: string) => string | undefined,
  maintenant: number,
  projet: ProjetDansEmail | null,
  demandesSemaine?: number,
): Record<string, unknown> {
  const metier = d.get('metierPrincipal') as string;
  const sources = (d.get('sources') as string[] | undefined) ?? [];
  return {
    nom: d.get('nom') as string,
    metier: (nomMetier(metier) ?? metier).toLowerCase(),
    ville: casseVille(d.get('commune') as string),
    lien: `/entreprises/${slugEntreprise(d.data() as { siret: string; nom: string; commune: string })}`,
    // Qualification en cours seulement ; l'origine de l'adresse est dite dans tous les cas.
    ...(((d.get('rge.valideJusquau') as string | undefined) ?? '') >= jourDe(maintenant)
      ? { rge: true }
      : {}),
    ...(sources.includes('rge') ? { sourceAdeme: true } : {}),
    ...(sources.includes('site') ? { sourceSite: true } : {}),
    ...(sources.includes('diagnostiqueurs') ? { sourceDiagnostiqueurs: true } : {}),
    ...(demandesSemaine ? { demandesSemaine, departement: d.get('departement') as string } : {}),
    ...(projet
      ? {
          projet: {
            titre: projet.titre,
            lieu: projet.lieu,
            budget: projet.budget,
            delai: projet.delai,
          },
          lienProjet: projet.lien,
        }
      : {}),
  };
}

async function contacter(
  s: ServicesPlanification,
  d: QueryDocumentSnapshot,
  maintenant: number,
  projets: readonly ProjetProposable[],
  demandes: Readonly<Record<string, number>>,
  etapes?: readonly EtapeSequence[],
): Promise<'planifie' | 'arrete' | 'interrompu' | 'saute'> {
  const date = Timestamp.fromMillis(maintenant);
  const etape = (d.get('sequence.etape') as number | undefined) ?? 0;
  const suite = etapeProspection(etape, maintenant, etapes);
  const email = d.get('email') as string | undefined;
  const arreter = (contact?: string) =>
    d.ref
      .update({
        aContacterLe: FieldValue.delete(),
        ...(contact ? { contact } : {}),
        updatedAt: date,
      })
      .then(() => 'arrete' as const);
  if (
    !suite ||
    !email ||
    d.get('contact') !== 'contactable' ||
    d.get('artisanId') ||
    d.get('publication.etat') !== 'publiee'
  )
    return arreter();

  // Condition sur l'email précédent : non remplie, l'étape est sautée (le délai de cette étape
  // s'écoule comme si elle était partie). Sans trace de l'email précédent, la condition est ignorée.
  const condition = etapes?.[etape]?.condition;
  const idPrecedent = d.get('sequence.dernierEmailId') as string | undefined;
  if (condition && condition !== 'toujours' && idPrecedent) {
    const p = await s.db.collection(collections.emails).doc(idPrecedent).get();
    if (
      !conditionRemplie(condition, {
        ouvert: Boolean(p.get('ouvertLe')),
        clique: Boolean(p.get('cliqueLe')),
      })
    ) {
      await d.ref.update({
        'sequence.etape': etape + 1,
        aContacterLe:
          suite.suivantLe !== undefined
            ? Timestamp.fromMillis(suite.suivantLe)
            : FieldValue.delete(),
        updatedAt: date,
      });
      return 'saute';
    }
  }

  const metier = d.get('metierPrincipal') as string;
  // Un vrai projet ouvert du même département et du même métier, pas encore montré : sinon rien.
  const dejaMontres = (d.get('sequence.projets') as number[] | undefined) ?? [];
  // Ni ceux déjà reçus en alerte.
  const dejaAlertes = (d.get('alerte.projets') as number[] | undefined) ?? [];
  const projet = projetPourProspect(
    projets,
    {
      departement: d.get('departement') as string,
      metiers: (d.get('metiers') as string[] | undefined) ?? [metier],
    },
    [...dejaMontres, ...dejaAlertes],
  );
  const res = (await s.notifier({
    modele: suite.modele as NomModele,
    destinataire: { email },
    refObjet: d.ref.path,
    donnees: donneesEmailProspect(
      d,
      s.nomMetier,
      maintenant,
      projet,
      demandesAMontrer(demandes, d.get('departement') as string | undefined),
    ),
  })) as { email?: string; ignores?: Record<string, string> } | undefined;
  if (res?.ignores?.email === 'prospection_arretee') return 'interrompu';
  if (!res?.email) {
    // Adresse désabonnée ou en erreur : plus jamais contactée. Autre refus : on n'insiste pas.
    return arreter(res?.ignores?.email === 'bloque_suppression' ? 'desinscrit' : undefined);
  }
  await d.ref.update({
    sequence: {
      etape: etape + 1,
      dernierLe: date,
      dernierEmailId: res.email,
      premierLe: (d.get('sequence.premierLe') as Timestamp | undefined) ?? date,
      ...(projet || dejaMontres.length > 0
        ? { projets: [...dejaMontres, ...(projet ? [projet.numero] : [])] }
        : {}),
    },
    aContacterLe:
      suite.suivantLe !== undefined ? Timestamp.fromMillis(suite.suivantLe) : FieldValue.delete(),
    updatedAt: date,
  });
  return 'planifie';
}
