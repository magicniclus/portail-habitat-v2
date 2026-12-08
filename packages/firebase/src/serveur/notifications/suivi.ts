import { CATEGORIES_OBLIGATOIRES, type Categorie } from '@ph/core/notifications';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import { lireConfigCycle } from '../cycle/moteur';
import { suivreEvenementProspection } from '../prospection/envois';
import type { ContenuJeton } from './jetons';
import type { ServicesNotifications } from './notifier';

/** Nouvelles tentatives avant l'abandon (EMAILS §1). */
export const TENTATIVES_MAX = 5;

export interface EnvoiEnFile {
  id: string;
  modele: string;
  canal: 'email' | 'sms';
  destinataire: string;
  uid?: string;
  artisanId?: string;
  categorie: Categorie;
  refObjet: string;
  donnees: Record<string, unknown>;
  tentatives: number;
  /** Prospection : place déjà réservée dans le plafond du jour (nouvelle tentative d'envoi). */
  reserveProspection?: boolean;
}

type Services = Pick<ServicesNotifications, 'db' | 'horloge'>;
const ref = (s: Services, id: string) => s.db.collection(collections.emails).doc(id);

/** Envoi à traiter par la tâche, ou `null` s'il a déjà été envoyé, annulé ou abandonné. */
export async function lireEnvoi(s: Services, id: string): Promise<EnvoiEnFile | null> {
  const d = (await ref(s, id).get()).data();
  if (!d || d.statut !== 'en_file') return null;
  return { id, ...(d as Omit<EnvoiEnFile, 'id'>) };
}

export async function marquerEnvoye(s: Services, id: string, fournisseurId: string) {
  await ref(s, id).update({
    statut: 'envoye',
    fournisseurId,
    updatedAt: Timestamp.fromMillis(s.horloge()),
  });
}

/** Relance annulée : la condition n'est plus vraie au moment de l'envoi (`encoreValable`). */
export async function annulerEnvoi(s: Services, id: string) {
  await ref(s, id).update({ statut: 'annule' });
}

/**
 * Échec d'envoi : compte la tentative ; au-delà de 5, statut `echec` et tâche de modération.
 * Renvoie `true` s'il faut réessayer.
 */
export async function noterEchec(s: Services, id: string, erreur: string): Promise<boolean> {
  return s.db.runTransaction(async (tx) => {
    const d = (await tx.get(ref(s, id))).data();
    if (!d) return false;
    const tentatives = (d.tentatives as number) + 1;
    const abandon = tentatives >= TENTATIVES_MAX;
    tx.update(ref(s, id), {
      tentatives,
      erreur: erreur.slice(0, 500),
      ...(abandon ? { statut: 'echec' } : {}),
    });
    if (abandon)
      tx.set(s.db.collection(collections.filesModeration).doc(), {
        schemaVersion: 1,
        createdAt: Timestamp.fromMillis(s.horloge()),
        type: 'envoi_echec',
        refs: { emailId: id },
        priorite: 2,
        statut: 'a_traiter',
        permissionRequise: 'contacts.traiter',
      });
    return !abandon;
  });
}

export type EvenementFournisseur = 'delivre' | 'ouvert' | 'clic' | 'rebond' | 'plainte';

/**
 * Webhook du fournisseur (EMAILS §7) : met à jour le statut ; un rebond définitif ou une plainte
 * ajoute l'adresse à la liste de blocage, et une plainte coupe aussi le marketing.
 */
export async function appliquerEvenement(
  s: Services,
  fournisseurId: string,
  type: EvenementFournisseur,
  empreinte: (email: string) => string,
): Promise<boolean> {
  const trouves = await s.db
    .collection(collections.emails)
    .where('fournisseurId', '==', fournisseurId)
    .limit(1)
    .get();
  const doc = trouves.docs[0];
  if (!doc) return false;
  const t0 = Timestamp.fromMillis(s.horloge());
  // Ouverture et clic gardés à part : un statut plus tardif ne les efface pas (CONVERSION S4).
  await doc.ref.update({
    statut: type,
    ...(type === 'ouvert' && !doc.get('ouvertLe') ? { ouvertLe: t0 } : {}),
    ...(type === 'clic' && !doc.get('cliqueLe') ? { cliqueLe: t0 } : {}),
    updatedAt: t0,
  });
  await suivreOffrePro(s, doc, type, t0);
  if (doc.get('categorie') === 'prospection') {
    // Un même email n'est compté qu'une fois par type de retour (le fournisseur peut répéter).
    const vus = (doc.get('retours') as string[] | undefined) ?? [];
    await suivreEvenementProspection(
      s.db,
      {
        refObjet: doc.get('refObjet') as string,
        dejaCompte: vus.includes(type),
        ...(doc.get('modele') ? { modele: doc.get('modele') as string } : {}),
        ...(doc.get('abSujet') ? { variante: doc.get('abSujet') as 'A' | 'B' } : {}),
        ...(doc.get('domaineEnvoi') ? { domaine: doc.get('domaineEnvoi') as string } : {}),
      },
      type,
      s.horloge(),
    );
    if (!vus.includes(type)) await doc.ref.update({ retours: FieldValue.arrayUnion(type) });
  }
  if (type === 'rebond' || type === 'plainte') {
    await s.db
      .collection(collections.suppressions)
      .doc(empreinte(doc.get('destinataire') as string))
      .set({ schemaVersion: 1, motif: type, createdAt: Timestamp.fromMillis(s.horloge()) });
    const uid = doc.get('uid') as string | undefined;
    if (type === 'plainte' && uid)
      await s.db.doc(chemins.user(uid)).update({ 'preferences.notifs.marketing.email': false });
  }
  return true;
}

/**
 * Désabonnement en un clic (en-tête List-Unsubscribe-Post) : coupe la catégorie du lien, pas tout.
 * Sans compte (prospect), l'adresse passe dans la liste de blocage.
 */
export async function desabonner(s: Services, j: ContenuJeton): Promise<void> {
  const categorie = j.categorie as Categorie | undefined;
  if (categorie && CATEGORIES_OBLIGATOIRES.includes(categorie)) return;
  if (j.sujet.startsWith('u:')) {
    if (!categorie) return;
    await s.db.doc(chemins.user(j.sujet.slice(2))).update({
      [`preferences.notifs.${categorie}.email`]: false,
      updatedAt: Timestamp.fromMillis(s.horloge()),
    });
  } else if (j.sujet.startsWith('e:')) {
    await s.db
      .collection(collections.suppressions)
      .doc(j.sujet.slice(2))
      .set({ schemaVersion: 1, motif: 'demande', createdAt: Timestamp.fromMillis(s.horloge()) });
  }
}

export interface PreferencesPage {
  activite: { email: boolean; inapp: boolean };
  relance: { email: boolean };
  offres_pro: { email: boolean };
  marketing: { email: boolean };
}

/** Page /preferences : lecture et mise à jour des catégories désactivables. */
export async function majPreferences(s: Services, uid: string, p: PreferencesPage) {
  await s.db.doc(chemins.user(uid)).update({
    'preferences.notifs.activite.email': p.activite.email,
    'preferences.notifs.activite.inapp': p.activite.inapp,
    'preferences.notifs.relance.email': p.relance.email,
    'preferences.notifs.offres_pro.email': p.offres_pro.email,
    'preferences.notifs.marketing.email': p.marketing.email,
    updatedAt: FieldValue.serverTimestamp(),
  });
}

/**
 * Emails commerciaux (`offres_pro`, CONVERSION §5) : un email remis compte comme non ouvert
 * jusqu'à son ouverture ; après N non ouverts d'affilée, l'entreprise passe en veille. Une
 * ouverture ou un clic remet le compteur à zéro.
 */
async function suivreOffrePro(
  s: Services,
  doc: FirebaseFirestore.QueryDocumentSnapshot,
  type: EvenementFournisseur,
  t0: Timestamp,
) {
  const artisanId = doc.get('artisanId') as string | undefined;
  if (doc.get('categorie') !== 'offres_pro' || !artisanId) return;
  const ref = s.db.collection(collections.cycleEtat).doc(artisanId);
  if (type === 'delivre' && !doc.get('compteNonOuvert')) {
    const veilleApres = (await lireConfigCycle(s.db)).veilleApres;
    await s.db.runTransaction(async (t) => {
      const etat = await t.get(ref);
      const n = ((etat.get('emailsNonOuvertsConsecutifs') as number | undefined) ?? 0) + 1;
      t.set(ref, { emailsNonOuvertsConsecutifs: n, enVeille: n >= veilleApres }, { merge: true });
      t.update(doc.ref, { compteNonOuvert: true });
    });
  } else if ((type === 'ouvert' || type === 'clic') && !doc.get('ouvertLe') && !doc.get('cliqueLe'))
    await ref.set(
      { emailsNonOuvertsConsecutifs: 0, enVeille: false, updatedAt: t0 },
      { merge: true },
    );
}
