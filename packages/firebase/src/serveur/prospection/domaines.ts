import {
  choisirDomaine,
  domaineVerifie,
  motifPauseDomaine,
  type DomaineEnvoi,
} from '@ph/core/prospection';
import { SCHEMA_VERSION } from '@ph/core/schemas';
import {
  FieldValue,
  Timestamp,
  type DocumentSnapshot,
  type Firestore,
} from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';

/**
 * Domaines d'envoi de la prospection (`domainesEnvoi`) : ajout par le propriétaire, démarrage de la
 * mise en réputation, répartition des envois et pause automatique d'un domaine en difficulté.
 * Écrit par le serveur uniquement. Aucun envoi ici : seulement la réservation d'une place.
 */
type Jours = Record<string, { envoyes?: number; rebonds?: number; plaintes?: number }>;
type Seuils = { seuilRebondPct: number; seuilPlaintePct: number };

const JOUR_MS = 86_400_000;
const jourDe = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function depuis(d: DocumentSnapshot): DomaineEnvoi {
  const v = d.data() as Omit<DomaineEnvoi, 'id'>;
  return {
    id: d.id,
    domaine: v.domaine,
    de: v.de,
    statut: v.statut,
    plafondJour: v.plafondJour,
    verifie: v.verifie,
    ...(v.demarreLe !== undefined ? { demarreLe: v.demarreLe } : {}),
    ...(v.pauseAuto ? { pauseAuto: v.pauseAuto } : {}),
  };
}

export async function lireDomainesEnvoi(db: Firestore): Promise<DomaineEnvoi[]> {
  const s = await db.collection(collections.domainesEnvoi).get();
  return s.docs.map(depuis).sort((a, b) => a.id.localeCompare(b.id));
}

/** Ajoute un domaine (déjà contrôlé par `validerNouveauDomaine`) ; un domaine existant n'est jamais écrasé. */
export async function ajouterDomaineEnvoi(
  db: Firestore,
  d: { id: string; domaine: string; de: string },
  plafondJour: number,
  maintenant: number,
): Promise<'ajoute' | 'existe'> {
  const ref = db.doc(chemins.domaineEnvoi(d.id));
  return db.runTransaction(async (t) => {
    if ((await t.get(ref)).exists) return 'existe';
    t.set(ref, {
      schemaVersion: SCHEMA_VERSION,
      domaine: d.domaine,
      de: d.de,
      statut: 'actif',
      plafondJour: Math.max(0, Math.min(20_000, Math.floor(plafondJour))),
      verifie: { spf: false, dkim: false, dmarc: false },
      updatedAt: Timestamp.fromMillis(maintenant),
    });
    return 'ajoute';
  });
}

/** Résultat de la vérification DNS (SPF, DKIM, DMARC) de ce domaine. */
export async function enregistrerVerificationDns(
  db: Firestore,
  id: string,
  verifie: DomaineEnvoi['verifie'],
  maintenant: number,
): Promise<void> {
  await db.doc(chemins.domaineEnvoi(id)).update({
    verifie,
    updatedAt: Timestamp.fromMillis(maintenant),
  });
}

/** Démarre la mise en réputation : exige les trois signatures, et ne la remet jamais à zéro. */
export async function demarrerDomaineEnvoi(
  db: Firestore,
  id: string,
  maintenant: number,
): Promise<'demarre' | 'deja' | 'non_verifie' | 'absent'> {
  const ref = db.doc(chemins.domaineEnvoi(id));
  return db.runTransaction(async (t) => {
    const d = await t.get(ref);
    if (!d.exists) return 'absent';
    const domaine = depuis(d);
    if (domaine.demarreLe !== undefined) return 'deja';
    if (!domaineVerifie(domaine)) return 'non_verifie';
    t.update(ref, { demarreLe: maintenant, updatedAt: Timestamp.fromMillis(maintenant) });
    return 'demarre';
  });
}

/** Réglages du propriétaire : pause ou reprise, plafond, levée d'une pause automatique. */
export async function reglerDomaineEnvoi(
  db: Firestore,
  id: string,
  r: { statut?: 'actif' | 'pause'; plafondJour?: number; leverPause?: boolean },
  maintenant: number,
): Promise<void> {
  await db.doc(chemins.domaineEnvoi(id)).update({
    ...(r.statut ? { statut: r.statut } : {}),
    ...(r.plafondJour !== undefined
      ? { plafondJour: Math.max(0, Math.min(20_000, Math.floor(r.plafondJour))) }
      : {}),
    ...(r.leverPause ? { pauseAuto: FieldValue.delete() } : {}),
    updatedAt: Timestamp.fromMillis(maintenant),
  });
}

/** Retour du fournisseur (rebond définitif ou plainte) sur un email parti de ce domaine. */
export async function compterRetourDomaine(
  db: Firestore,
  id: string,
  type: 'rebond' | 'plainte',
  maintenant: number,
): Promise<void> {
  await db.doc(chemins.domaineEnvoi(id)).update({
    [`jours.${jourDe(maintenant)}.${type === 'rebond' ? 'rebonds' : 'plaintes'}`]:
      FieldValue.increment(1),
    updatedAt: Timestamp.fromMillis(maintenant),
  });
}

/** Garde sur l'email le domaine d'où il part : ses retours (rebond, plainte) compteront pour lui. */
export async function noterDomaineEnvoi(
  db: Firestore,
  emailId: string,
  domaineId: string,
): Promise<void> {
  await db.collection(collections.emails).doc(emailId).update({ domaineEnvoi: domaineId });
}

function somme7j(jours: Jours, maintenant: number) {
  const depuisLe = jourDe(maintenant - 6 * JOUR_MS);
  const c = { envoyes7j: 0, rebonds7j: 0, plaintes7j: 0 };
  for (const [jour, v] of Object.entries(jours)) {
    if (jour < depuisLe) continue;
    c.envoyes7j += v.envoyes ?? 0;
    c.rebonds7j += v.rebonds ?? 0;
    c.plaintes7j += v.plaintes ?? 0;
  }
  return c;
}

/**
 * Réserve une place d'envoi sur le domaine qui a le plus de marge aujourd'hui, et renvoie
 * l'expéditeur à utiliser ; `null` si aucun domaine ne peut envoyer. Un domaine qui dépasse les
 * seuils de rebonds ou de plaintes est mis en pause ici, seul : les autres continuent.
 */
export async function reserverEnvoiDomaine(
  db: Firestore,
  maintenant: number,
  seuils: Seuils,
): Promise<{ id: string; domaine: string; de: string } | null> {
  const aujourdHui = jourDe(maintenant);
  const date = Timestamp.fromMillis(maintenant);
  return db.runTransaction(async (t) => {
    const s = await t.get(db.collection(collections.domainesEnvoi));
    const lus = s.docs.map((doc) => ({
      ref: doc.ref,
      d: depuis(doc),
      jours: (doc.get('jours') ?? {}) as Jours,
    }));
    for (const x of lus) {
      if (x.d.statut !== 'actif' || x.d.pauseAuto) continue;
      const motif = motifPauseDomaine(somme7j(x.jours, maintenant), seuils);
      if (!motif) continue;
      x.d = { ...x.d, pauseAuto: { le: maintenant, motif } };
      t.update(x.ref, { pauseAuto: x.d.pauseAuto, updatedAt: date });
    }
    const envoyes = Object.fromEntries(lus.map((x) => [x.d.id, x.jours[aujourdHui]?.envoyes ?? 0]));
    const choisi = choisirDomaine(
      lus.map((x) => x.d),
      envoyes,
      maintenant,
    );
    if (!choisi) return null;
    const x = lus.find((l) => l.d.id === choisi.id)!;
    // Les jours de plus de 8 jours ne servent plus : le document reste petit.
    const perimes = Object.fromEntries(
      Object.keys(x.jours)
        .filter((j) => j < jourDe(maintenant - 8 * JOUR_MS))
        .map((j) => [`jours.${j}`, FieldValue.delete()]),
    );
    t.update(x.ref, {
      [`jours.${aujourdHui}.envoyes`]: FieldValue.increment(1),
      ...perimes,
      updatedAt: date,
    });
    return { id: choisi.id, domaine: choisi.domaine, de: choisi.de };
  });
}
