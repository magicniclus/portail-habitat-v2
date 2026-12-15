import 'server-only';
import { createHash } from 'node:crypto';
import * as Sentry from '@sentry/nextjs';
import {
  creerEnveloppe,
  type ContexteBase,
  type OptionsEnveloppe,
  type Traitement,
} from '@ph/core/enveloppe';
import type { Resultat } from '@ph/core/resultat';
import { appAdmin, verifierJetonAppCheck } from '@ph/firebase/admin';
import {
  COOKIE_SESSION,
  contexteDepuisJeton,
  dependancesEnveloppe,
  lireSession,
} from '@ph/firebase/serveur';
import { noterRefusAppCheck } from '@ph/firebase/admin-serveur';
import { getFirestore } from 'firebase-admin/firestore';
import { cookies, headers } from 'next/headers';
import { COOKIE_APP_CHECK } from '@/lib/appCheckCookie';
import type { z } from '@ph/core/zod';

// Permission (peut() / admins), limite de débit, audit et idempotence : Firestore via l'Admin SDK.
const envelopper = creerEnveloppe<ContexteBase>({
  ...dependancesEnveloppe(() => getFirestore(appAdmin())),
  signalerErreur: (erreur) => {
    // En développement, l'erreur s'affiche aussi dans le terminal (sans Sentry, sinon rien ne s'y voit).
    if (process.env.NODE_ENV === 'development') console.error('[action]', erreur);
    // Journal Vercel : nom et message seulement, jamais le corps de la requête.
    console.error(
      '[action]',
      erreur instanceof Error
        ? `${erreur.name}: ${erreur.message}`.slice(0, 500)
        : 'erreur inconnue',
    );
    Sentry.captureException(erreur);
  },
});

/** App Check n'a pas d'émulateur : `APP_CHECK_MODE=desactive` en local, jamais en production. */
function appCheckDesactive(): boolean {
  const desactive = process.env.APP_CHECK_MODE === 'desactive';
  if (desactive && process.env.VERCEL_ENV === 'production') {
    throw new Error('APP_CHECK_MODE=desactive est interdit en production.');
  }
  return desactive;
}

/** Jeton App Check de la requête : en-tête (appels fetch) ou cookie (Server Actions). */
async function jetonAppCheck(): Promise<string | undefined> {
  return (
    (await headers()).get('x-firebase-appcheck') ?? (await cookies()).get(COOKIE_APP_CHECK)?.value
  );
}

async function contexteRequete(): Promise<ContexteBase> {
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'inconnue';
  // Cookie vérifié avec les révocations : un membre retiré perd l'accès immédiatement.
  const pot = await cookies();
  const session = await lireSession(pot.get(COOKIE_SESSION)?.value);
  return {
    ...(session ? contexteDepuisJeton(session) : { uid: null }),
    identifiantClient:
      session?.uid ?? `ip:${createHash('sha256').update(ip).digest('hex').slice(0, 16)}`,
    appCheckVerifie:
      appCheckDesactive() ||
      // En-tête (appels fetch) ou cookie posé par le navigateur (Server Actions, sans en-tête).
      (await verifierJetonAppCheck(await jetonAppCheck())),
  };
}

// Refus regroupés en mémoire : une écriture au plus toutes les 30 s par instance (un robot qui
// insiste ne multiplie pas les écritures Firestore, COUTS). Les refus en attente partent ensemble.
const EN_ATTENTE = new Map<string, { avecJeton: boolean; n: number }>();
let dernierEnvoi = 0;
async function compterRefus(action: string, avecJeton: boolean): Promise<void> {
  const cle = `${action}|${avecJeton}`;
  EN_ATTENTE.set(cle, { avecJeton, n: (EN_ATTENTE.get(cle)?.n ?? 0) + 1 });
  if (Date.now() - dernierEnvoi < 30_000) return;
  dernierEnvoi = Date.now();
  const lot = [...EN_ATTENTE.entries()];
  EN_ATTENTE.clear();
  const db = getFirestore(appAdmin());
  await Promise.all(
    lot.map(([c, v]) =>
      noterRefusAppCheck(db, Date.now(), {
        action: c.split('|')[0]!,
        avecJeton: v.avecJeton,
        nombre: v.n,
      }).catch(() => {}),
    ),
  );
}

/**
 * Enveloppe de toute Server Action qui écrit (ARCHITECTURE §7) :
 * `export const inviterMembre = action({ schema, permission }, async (entree, ctx) => …)`.
 * @public
 */
export function action<S extends z.ZodType, R>(
  options: OptionsEnveloppe<S>,
  traitement: Traitement<S, ContexteBase, R>,
): (brut: unknown) => Promise<Resultat<R>> {
  const executer = envelopper(options, traitement);
  return async (brut) => {
    const r = await executer(brut, await contexteRequete());
    // Visiteur bloqué par « navigateur non vérifié » : compté pour l'alerte du tableau de bord
    // (un réglage Google cassé bloquerait inscriptions et paiements). Un échec ici ne gêne rien.
    if (!r.ok && r.code === 'APP_CHECK_INVALIDE')
      await compterRefus(options.nom ?? 'anonyme', Boolean(await jetonAppCheck()));
    return r;
  };
}

/**
 * Enveloppe des envois de mesure du comportement (`/api/t`, COMPORTEMENT §3) : ni session ni
 * App Check (un `sendBeacon` ne porte pas d'en-tête), client identifié par l'IP hachée avec un
 * sel du jour (jamais d'IP en clair).
 */
export function actionMesure<S extends z.ZodType, R>(
  options: OptionsEnveloppe<S>,
  traitement: Traitement<S, ContexteBase, R>,
): (brut: unknown) => Promise<Resultat<R>> {
  const executer = envelopper(
    { ...options, authentification: 'facultative', appCheck: false },
    traitement,
  );
  return async (brut) => {
    const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'inconnue';
    const sel = `${process.env.COMPORTEMENT_SALT_SECRET ?? 'local'}:${new Date().toISOString().slice(0, 10)}`;
    const empreinte = createHash('sha256').update(`${sel}:${ip}`).digest('hex').slice(0, 16);
    return executer(brut, {
      uid: null,
      identifiantClient: `ip:${empreinte}`,
      appCheckVerifie: false,
    });
  };
}
