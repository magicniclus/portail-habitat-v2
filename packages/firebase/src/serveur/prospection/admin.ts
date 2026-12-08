import {
  CONFIG_PROSPECTION_DEFAUT,
  type ConfigProspection,
  type ConfigPublication,
  type EtapeSequence,
  type JourRapport,
  LIBELLES_MODELE_PROSPECTION,
  validerSequence,
} from '@ph/core/prospection';
import { departementDuCodePostal } from '@ph/core/stats';
import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins, collections, GROUPE_PROPOSITIONS } from '../../chemins';
import { auditerAdmin } from '../admin/audit';
import { lireConfigPublication } from './publication';

const SCHEMA_VERSION = 1;

/** Modèles d'email utilisables comme étape (les modèles créés dans l'éditeur s'y ajouteront). */
const MODELES_SEQUENCE: readonly string[] = Object.keys(LIBELLES_MODELE_PROSPECTION);

interface Services {
  db: Firestore;
  horloge: () => number;
}

export interface ReglagesProspection {
  envois: ConfigProspection;
  publication: ConfigPublication;
}

const ms = (v: unknown) => (v instanceof Timestamp ? v.toMillis() : undefined);

/** Interrupteur des envois : arrêté tant que `actif` n'est pas exactement `true` en base. */
export async function lireConfigProspection(db: Firestore): Promise<ConfigProspection> {
  const d = (await db.doc(chemins.configProspection()).get()).data() ?? {};
  const allumeLe = ms(d.allumeLe);
  const arretLe = ms((d.arretAuto as { le?: unknown } | undefined)?.le);
  const nombre = (v: unknown, defaut: number) => (typeof v === 'number' ? v : defaut);
  // Une séquence abîmée en base est ignorée : on retombe sur celle du code plutôt que d'envoyer de travers.
  const brute = d.sequence as EtapeSequence[] | undefined;
  const sequence =
    Array.isArray(brute) && validerSequence(brute, MODELES_SEQUENCE).ok ? brute : undefined;
  const listes = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  const c = d.cible as { departements?: unknown; metiers?: unknown } | undefined;
  const cible = c
    ? { departements: listes(c.departements), metiers: listes(c.metiers) }
    : undefined;
  return {
    actif: d.actif === true,
    plafondJour: nombre(d.plafondJour, CONFIG_PROSPECTION_DEFAUT.plafondJour),
    monteeProgressive: d.monteeProgressive !== false,
    seuilRebondPct: nombre(d.seuilRebondPct, CONFIG_PROSPECTION_DEFAUT.seuilRebondPct),
    seuilPlaintePct: nombre(d.seuilPlaintePct, CONFIG_PROSPECTION_DEFAUT.seuilPlaintePct),
    ...(allumeLe !== undefined ? { allumeLe } : {}),
    ...(sequence ? { sequence } : {}),
    ...(cible && (cible.departements.length || cible.metiers.length) ? { cible } : {}),
    ...(arretLe !== undefined
      ? {
          arretAuto: {
            le: arretLe,
            motif: (d.arretAuto as { motif: 'rebonds' | 'plaintes' }).motif,
          },
        }
      : {}),
  };
}

export async function lireReglagesProspection(db: Firestore): Promise<ReglagesProspection> {
  const [envois, publication] = await Promise.all([
    lireConfigProspection(db),
    lireConfigPublication(db),
  ]);
  return { envois, publication };
}

async function ecrire(
  s: Services,
  e: { acteurUid: string; motif: string },
  action: string,
  champs: Record<string, unknown>,
  apres: unknown,
): Promise<void> {
  const ref = s.db.doc(chemins.configProspection());
  const avant = await lireReglagesProspection(s.db);
  const date = Timestamp.fromMillis(s.horloge());
  await s.db.runTransaction(async (t) => {
    // Création : `actif: false` écrit noir sur blanc ; jamais d'allumage par fusion de champs.
    if (!(await t.get(ref)).exists) t.set(ref, { schemaVersion: SCHEMA_VERSION, actif: false });
    t.set(ref, { ...champs, updatedAt: date }, { merge: true });
    auditerAdmin(
      s.db,
      { acteurUid: e.acteurUid, action, cible: ref.path, avant, apres, motif: e.motif },
      s.horloge(),
      t,
    );
  });
}

/** Plafond des envois et rythme de mise en ligne des fiches. Ne touche jamais à l'interrupteur. */
export async function reglerProspectionAdmin(
  s: Services,
  e: {
    acteurUid: string;
    reglages: { plafondJour: number; monteeProgressive: boolean; publication: ConfigPublication };
    motif: string;
  },
): Promise<void> {
  await ecrire(s, e, 'adminReglagesProspection', e.reglages, e.reglages);
}

/** Séquence d'emails de la prospection : étapes, délais, modèles. Ne touche jamais à l'interrupteur. */
export async function reglerSequenceProspectionAdmin(
  s: Services,
  e: {
    acteurUid: string;
    etapes: EtapeSequence[];
    cible?: { departements: string[]; metiers: string[] } | undefined;
    motif: string;
  },
): Promise<{ ok: true } | { ok: false; message: string }> {
  const v = validerSequence(e.etapes, MODELES_SEQUENCE);
  if (!v.ok) return v;
  const cible = e.cible ?? { departements: [], metiers: [] };
  await ecrire(
    s,
    e,
    'adminSequenceProspection',
    { sequence: e.etapes, cible },
    { sequence: e.etapes, cible },
  );
  return { ok: true };
}

/** Allume les envois (propriétaire seulement : permission vérifiée par l'action). */
export async function lancerProspectionAdmin(
  s: Services,
  e: { acteurUid: string; motif: string },
): Promise<void> {
  await ecrire(
    s,
    e,
    'adminLancerProspection',
    { actif: true, allumeLe: Timestamp.fromMillis(s.horloge()), arretAuto: FieldValue.delete() },
    { actif: true },
  );
}

/** Arrêt immédiat des envois (arrêt d'urgence). La mise en ligne des fiches a son propre réglage. */
export async function arreterProspectionAdmin(
  s: Services,
  e: { acteurUid: string; motif: string },
): Promise<void> {
  await ecrire(s, e, 'adminArreterProspection', { actif: false }, { actif: false });
}

const J = 86_400_000;
const CHAMPS_JOUR = [
  'publiees',
  'planifies',
  'envoyes',
  'delivres',
  'ouverts',
  'clics',
  'rebonds',
  'plaintes',
  'validees',
] as const;
type ChampJour = (typeof CHAMPS_JOUR)[number];
type Repartition = Record<string, { importees?: number; contactees?: number; validees?: number }>;

export interface TableauProspection {
  /** Compteurs cumulés par email de la séquence (nom du modèle → compteurs). */
  parModele: Record<
    string,
    Partial<Record<'envoyes' | 'delivres' | 'ouverts' | 'clics' | 'rebonds' | 'plaintes', number>>
  >;
  /** Objectif : artisans dont la fiche est validée (reprise par l'artisan), toutes origines. */
  artisansValides: number;
  /** Pour information : artisans ayant proposé un devis sur au moins un projet. */
  ayantRepondu: number;
  /** Dont arrivés par Facebook (suivi à part). */
  viaFacebook: number;
  importees: number;
  publiees: number;
  indexables: number;
  retirees: number;
  /** Entreprises avec un email que l'on a le droit de contacter, et celles qui attendent leur premier email. */
  contactables: number;
  enAttente: number;
  contactees: number;
  /** Entreprises de la liste qui ont repris leur fiche, dont après un email de prospection. */
  validees: number;
  valideesApresEmail: number;
  jours: ({ jour: string } & Record<ChampJour, number>)[];
  parDepartement: Repartition;
  parMetier: Repartition;
  /** Demandes et projets des 90 derniers jours par département : aide à choisir où ouvrir d'abord. */
  besoinsParDepartement: Record<string, number>;
}

/** Compteurs jour par jour sur une période (au plus 90 jours), du plus ancien au plus récent. */
export async function lireJoursProspection(
  db: Firestore,
  nbJours: number,
  maintenant: number,
): Promise<JourRapport[]> {
  const n = Math.max(1, Math.min(90, Math.floor(nbJours)));
  const jours = Array.from({ length: n }, (_, i) =>
    new Date(maintenant - (n - 1 - i) * J).toISOString().slice(0, 10),
  );
  const docs = await db.getAll(...jours.map((j) => db.doc(chemins.statsProspection(j))));
  const v = (d: FirebaseFirestore.DocumentSnapshot, c: string) =>
    (d.get(c) as number | undefined) ?? 0;
  return docs.map((d, i) => ({
    jour: jours[i]!,
    envoyes: v(d, 'envoyes'),
    delivres: v(d, 'delivres'),
    ouverts: v(d, 'ouverts'),
    clics: v(d, 'clics'),
    rebonds: v(d, 'rebonds'),
    plaintes: v(d, 'plaintes'),
  }));
}

/**
 * Tableau de bord de la prospection : un document de compteurs, 14 documents de jours et quatre
 * comptages agrégés (facturés une lecture par millier de fiches comptées).
 */
export async function lireTableauProspection(
  db: Firestore,
  maintenant: number,
): Promise<TableauProspection> {
  const prospects = db.collection(collections.entreprisesProspect);
  const artisans = db.collection(collections.artisans);
  const nombre = async (q: FirebaseFirestore.Query) => (await q.count().get()).data().count;
  const refsJours = Array.from({ length: 14 }, (_, i) =>
    db.doc(chemins.statsProspection(new Date(maintenant - i * J).toISOString().slice(0, 10))),
  );
  const depuis = Timestamp.fromMillis(maintenant - 90 * J);
  const [
    total,
    jours,
    propositions,
    demandes,
    projets,
    artisansValides,
    viaFacebook,
    contactables,
    enAttente,
  ] = await Promise.all([
    db.doc(chemins.statsProspection('total')).get(),
    db.getAll(...refsJours),
    // Une proposition = un document dont l'identifiant est celui de l'artisan : identifiants seuls.
    db.collectionGroup(GROUPE_PROPOSITIONS).select().limit(5000).get(),
    db
      .collection(collections.demandes)
      .where('createdAt', '>=', depuis)
      .select('adresseChantier.codePostal')
      .limit(5000)
      .get(),
    db
      .collection(collections.projets)
      .where('createdAt', '>=', depuis)
      .select('codePostal')
      .limit(2000)
      .get(),
    nombre(artisans.where('revendiquee', '==', true)),
    nombre(artisans.where('acquisition.utm_source', '==', 'facebook')),
    nombre(prospects.where('contact', '==', 'contactable')),
    nombre(prospects.where('aContacterLe', '<', Timestamp.fromMillis(Date.UTC(2020, 0, 1)))),
  ]);
  const n = (champ: string) => (total.get(champ) as number | undefined) ?? 0;
  const besoinsParDepartement: Record<string, number> = {};
  for (const cp of [
    ...demandes.docs.map((d) => d.get('adresseChantier.codePostal') as unknown),
    ...projets.docs.map((d) => d.get('codePostal') as unknown),
  ]) {
    const dep = typeof cp === 'string' ? departementDuCodePostal(cp) : null;
    if (dep) besoinsParDepartement[dep] = (besoinsParDepartement[dep] ?? 0) + 1;
  }
  return {
    artisansValides,
    ayantRepondu: new Set(propositions.docs.map((d) => d.id)).size,
    viaFacebook,
    importees: n('importees'),
    publiees: n('publiees'),
    indexables: n('indexables'),
    retirees: n('retirees'),
    contactables,
    enAttente,
    contactees: n('contactees'),
    validees: n('validees'),
    valideesApresEmail: n('valideesApresEmail'),
    jours: jours.map((d) => ({
      jour: d.id,
      ...(Object.fromEntries(
        CHAMPS_JOUR.map((c) => [c, (d.get(c) as number | undefined) ?? 0]),
      ) as Record<ChampJour, number>),
    })),
    parDepartement: (total.get('parDepartement') as Repartition | undefined) ?? {},
    parModele: (total.get('parModele') as TableauProspection['parModele'] | undefined) ?? {},
    parMetier: (total.get('parMetier') as Repartition | undefined) ?? {},
    besoinsParDepartement,
  };
}
