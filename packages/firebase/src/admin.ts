import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAppCheck } from 'firebase-admin/app-check';
import { getStorage } from 'firebase-admin/storage';
import { randomUUID } from 'node:crypto';

/** Projet utilisé par les émulateurs : le préfixe « demo- » interdit tout appel à un vrai projet. */
export const PROJET_EMULATEUR = 'demo-portail-travaux';

export function estEmulateur(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(
    env.FIRESTORE_EMULATOR_HOST || env.FIREBASE_AUTH_EMULATOR_HOST || env.FUNCTIONS_EMULATOR,
  );
}

/** Application Admin unique, côté serveur uniquement (site et Functions). */
export function appAdmin(env: NodeJS.ProcessEnv = process.env): App {
  // Application par défaut seulement : firebase-functions crée sa propre application nommée
  // (« __admin__ ») pour lire les évènements Firestore ; elle ne doit pas être prise pour la nôtre.
  const parDefaut = getApps().find((a) => a.name === '[DEFAULT]');
  if (parDefaut) return parDefaut;
  if (estEmulateur(env)) {
    return initializeApp({ projectId: env.GCLOUD_PROJECT ?? PROJET_EMULATEUR });
  }
  if (env.FIREBASE_ADMIN_CLIENT_EMAIL && env.FIREBASE_ADMIN_PRIVATE_KEY) {
    return initializeApp({
      credential: cert({
        projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL,
        privateKey: env.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
  }
  // Sur Google Cloud (Functions), les identifiants viennent de l'environnement.
  return initializeApp();
}

/** Vérifie un jeton App Check envoyé par le navigateur (en-tête `X-Firebase-AppCheck`). */
export async function verifierJetonAppCheck(jeton: string | null | undefined): Promise<boolean> {
  if (!jeton) return false;
  try {
    await getAppCheck(appAdmin()).verifyToken(jeton);
    return true;
  } catch {
    return false;
  }
}

const nomBucket = (env: NodeJS.ProcessEnv) =>
  env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ??
  `${env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? env.GCLOUD_PROJECT ?? PROJET_EMULATEUR}.appspot.com`;

/** Bucket des fichiers (même nom que la configuration du navigateur). */
export function bucketFichiers(env: NodeJS.ProcessEnv = process.env) {
  return getStorage(appAdmin(env)).bucket(nomBucket(env));
}

/** Bucket des replays (`REPLAYS_BUCKET`, cycle de vie 30 jours) ; émulateur : bucket des fichiers. */
export function bucketReplays(env: NodeJS.ProcessEnv = process.env) {
  return env.REPLAYS_BUCKET
    ? getStorage(appAdmin(env)).bucket(env.REPLAYS_BUCKET)
    : bucketFichiers(env);
}

/** Adresse de lecture d'un fichier PUBLIC selon storage.rules (logo, photos de réalisations). */
/** Chemin Storage d'une URL produite par `urlPubliqueFichier` ; `null` si elle n'en vient pas. */
export function cheminDepuisUrlPublique(url: string): string | null {
  const m = /\/o\/([^?]+)\?alt=media(?:&token=[\w-]+)?$/.exec(url);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]!);
  } catch {
    return null;
  }
}

export function urlPubliqueFichier(chemin: string, env: NodeJS.ProcessEnv = process.env): string {
  const hote = env.FIREBASE_STORAGE_EMULATOR_HOST
    ? `http://${env.FIREBASE_STORAGE_EMULATOR_HOST}`
    : 'https://firebasestorage.googleapis.com';
  return `${hote}/v0/b/${nomBucket(env)}/o/${encodeURIComponent(chemin)}?alt=media`;
}

type FichierStockage = ReturnType<ReturnType<typeof bucketFichiers>['file']>;

/**
 * Adresse publique avec jeton de téléchargement (comme `getDownloadURL`) : l'image se lit sans
 * dépendre des règles Storage déployées (projet de développement sans `storage.rules`, règles
 * croisées indisponibles). Réservé aux fichiers PUBLICS ; le jeton est créé s'il manque.
 */
export async function urlPubliqueAvecJeton(
  fichier: FichierStockage,
  env: NodeJS.ProcessEnv = process.env,
): Promise<string> {
  const [meta] = await fichier.getMetadata();
  let jeton = String(meta.metadata?.firebaseStorageDownloadTokens ?? '').split(',')[0] ?? '';
  if (!/^[\w-]+$/.test(jeton)) {
    jeton = randomUUID();
    await fichier.setMetadata({ metadata: { firebaseStorageDownloadTokens: jeton } });
  }
  return `${urlPubliqueFichier(fichier.name, env)}&token=${jeton}`;
}
