import type { entreeInscriptionEtape1, entreeInscriptionEtape2 } from '@ph/core/schemas';
import type { z } from '@ph/core/zod';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { collections } from '../../chemins';
import { empreinteEmail } from '../notifications/notifier';
import { empreinteJeton, JOUR_MS, nouveauJeton, type ServicesComptes } from './services';

type Services = ServicesComptes & { urlSite: string };
const DUREE_MS = 30 * JOUR_MS;

export interface BrouillonInscription {
  brouillonId: string;
  etape: 2 | 3;
  /** Nom et téléphone : absents depuis le formulaire court (17/11/2026), gardés pour les anciens brouillons. */
  identite: { nom?: string; telephone?: string; email: string; codePostal: string };
  /** Conditions acceptées à l'étape 1 (version, date). */
  cgv?: { version: string; le: unknown };
  metierPrincipal: string;
  metiers: string[];
  intentions: string[];
  zone?: {
    ville: string;
    codePostal?: string;
    centre: { latitude: number; longitude: number };
    rayonKm: number;
  };
  /** Landing d'origine (LANDINGS §1) ; `landingAt` en millisecondes. */
  acquisition?: NonNullable<z.output<typeof entreeInscriptionEtape1>['acquisition']> & {
    landingAt: number;
  };
  /** Projet à chiffrer choisi (D95) : le dernier choisi l'emporte. */
  projet?: number;
}

const sansVides = <T extends object>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as T;

const ref = (s: ServicesComptes, id: string) =>
  s.db.collection(collections.brouillonsOnboarding).doc(id);

/**
 * Étape 1 terminée (COMPTES §3.2) : brouillon `brouillonsOnboarding` (30 jours, sans compte) et lien
 * de reprise envoyé par email (ONB-04) ; seule l'empreinte du jeton est stockée.
 */
export async function enregistrerEtape1(
  s: Services,
  e: z.output<typeof entreeInscriptionEtape1>,
  brouillonId: string | undefined,
  /** Version des conditions acceptées par l'envoi du formulaire (phrase sous le bouton). */
  cgvVersion: string,
): Promise<{ brouillonId: string }> {
  const maintenant = s.horloge();
  const existant = brouillonId ? await ref(s, brouillonId).get() : null;
  const doc = existant?.exists
    ? existant.ref
    : s.db.collection(collections.brouillonsOnboarding).doc();
  const donnees = {
    identite: { email: e.email, codePostal: e.codePostal },
    cgv: { version: cgvVersion, le: Timestamp.fromMillis(maintenant) },
    metierPrincipal: e.metierPrincipal,
    metiers: e.metiers,
    intentions: e.intentions,
    // La première landing l'emporte : un second passage par une autre page ne change pas la source.
    ...(e.acquisition && !existant?.get('donnees.acquisition')
      ? { acquisition: { ...sansVides(e.acquisition), landingAt: maintenant } }
      : {}),
    ...(e.projet ? { projet: e.projet } : {}),
  };
  const jeton = (s.jeton ?? nouveauJeton)();
  const nouveau = !existant?.exists || existant.get('emailHash') !== empreinteEmail(e.email);
  // Autre code postal ou autre personne sur ce navigateur : l'ancienne zone ne vaut plus, la ville
  // sera reproposée d'après le nouveau code postal (sinon un essai précédent, ex. Orléans, restait).
  const zonePerimee =
    existant?.exists &&
    existant.get('donnees.zone') !== undefined &&
    (nouveau || existant.get('donnees.identite.codePostal') !== e.codePostal);
  await doc.set(
    {
      schemaVersion: 1,
      etape: 2,
      donnees,
      emailHash: empreinteEmail(e.email),
      ...(nouveau ? { jetonHash: empreinteJeton(jeton) } : {}),
      majLe: Timestamp.fromMillis(maintenant),
      expireLe: Timestamp.fromMillis(maintenant + DUREE_MS),
      ...(existant?.exists ? {} : { createdAt: Timestamp.fromMillis(maintenant) }),
    },
    { merge: true },
  );
  if (zonePerimee) await doc.update({ 'donnees.zone': FieldValue.delete() });
  // Prospect devenu inscrit : la séquence S1 s'arrête (CONVERSION §3 S1).
  const prospect = s.db.collection(collections.prospects).doc(empreinteEmail(e.email));
  if ((await prospect.get()).exists)
    await prospect.update({
      etape: 'inscription_commencee',
      updatedAt: Timestamp.fromMillis(maintenant),
    });
  if (nouveau)
    await s.notifier({
      modele: 'reprise-onboarding',
      destinataire: { email: e.email },
      refObjet: `${collections.brouillonsOnboarding}/${doc.id}`,
      donnees: { prenom: '', nomCommercial: 'votre entreprise' },
      secrets: { lien: `${s.urlSite}/pro/inscription?reprise=${encodeURIComponent(jeton)}` },
    });
  return { brouillonId: doc.id };
}

export async function enregistrerZone(
  s: ServicesComptes,
  brouillonId: string,
  e: z.output<typeof entreeInscriptionEtape2>,
): Promise<void> {
  const d = await ref(s, brouillonId).get();
  if (!d.exists) return;
  await d.ref.update({
    etape: 3,
    'donnees.zone': {
      ville: e.ville,
      ...(e.codePostal ? { codePostal: e.codePostal } : {}),
      centre: e.centre,
      rayonKm: e.rayonKm,
    },
    majLe: Timestamp.fromMillis(s.horloge()),
  });
}

/** Brouillon en cours (cookie httpOnly) ; `null` s'il n'existe plus ou a expiré. */
export async function lireBrouillonInscription(
  s: ServicesComptes,
  brouillonId: string,
): Promise<BrouillonInscription | null> {
  const d = await ref(s, brouillonId).get();
  if (!d.exists || (d.get('expireLe') as Timestamp).toMillis() < s.horloge()) return null;
  return {
    brouillonId,
    etape: d.get('etape') as 2 | 3,
    ...(d.get('donnees') as Omit<BrouillonInscription, 'brouillonId' | 'etape'>),
  };
}

/** Lien de reprise (ONB-04) : identifiant du brouillon, valable jusqu'à son expiration. */
export async function reprendreInscription(
  s: ServicesComptes,
  jeton: string,
): Promise<string | null> {
  const r = await s.db
    .collection(collections.brouillonsOnboarding)
    .where('jetonHash', '==', empreinteJeton(jeton))
    .limit(1)
    .get();
  const d = r.docs[0];
  if (!d || (d.get('expireLe') as Timestamp).toMillis() < s.horloge()) return null;
  return d.id;
}
