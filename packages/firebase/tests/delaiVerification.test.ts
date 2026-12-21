import { getFirestore, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { chemins } from '../src/chemins';
import { verifierDelaisVerification } from '../src/serveur/pro';

/** D105 : 7 jours pour faire vérifier l'entreprise, rappel 2 jours avant, puis fiche masquée. */
let db: Firestore;
const J = 86_400_000;
const T = Date.UTC(2026, 11, 21, 5);
const envois: { modele: string; refObjet: string }[] = [];
const s = (t: number) => ({
  db,
  horloge: () => t,
  notifier: async (n: unknown) => void envois.push(n as (typeof envois)[number]),
});

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  envois.length = 0;
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
});

const artisan = (id: string, limiteLe: number, statut = 'en_cours') =>
  db.doc(chemins.artisan(id)).set({
    statut: 'actif',
    enLigne: true,
    sirenReconnu: { par: 'repertoire', le: Timestamp.fromMillis(T - 7 * J) },
    proprietaireUid: `u-${id}`,
    verification: { statut, limiteLe: Timestamp.fromMillis(limiteLe) },
  });

describe('verifierDelaisVerification', () => {
  it('rappel une fois à J-2, puis fiche masquée à la limite, avec un email chaque fois', async () => {
    const limite = T + 2 * J;
    await artisan('a1', limite);
    await artisan('loin', T + 6 * J);
    expect(await verifierDelaisVerification(s(T))).toEqual({ rappels: 1, masquees: 0 });
    expect(await verifierDelaisVerification(s(T + J))).toEqual({ rappels: 0, masquees: 0 });
    expect(await verifierDelaisVerification(s(limite))).toEqual({ rappels: 0, masquees: 1 });
    const a = (await db.doc(chemins.artisan('a1')).get()).data()!;
    expect(a.enLigne).toBe(false);
    expect(a.masqueeVerification).toBeDefined();
    expect(a.verification.limiteLe).toBeUndefined();
    expect(envois.map((e) => e.modele)).toEqual(['verification-rappel', 'fiche-masquee']);
    expect(await verifierDelaisVerification(s(limite + J))).toEqual({ rappels: 0, masquees: 0 });
  });
  it('document envoyé en attente : pas masquée tant que l’équipe ne l’a pas contrôlé', async () => {
    await artisan('a2', T - J);
    await db
      .collection(chemins.documents('a2'))
      .add({ type: 'decennale', statut: 'en_attente', createdAt: Timestamp.fromMillis(T - J) });
    expect(await verifierDelaisVerification(s(T))).toEqual({ rappels: 0, masquees: 0 });
    expect((await db.doc(chemins.artisan('a2')).get()).get('enLigne')).toBe(true);
  });
  it('entreprise déjà vérifiée : rien', async () => {
    await artisan('a3', T - J, 'verifie');
    expect(await verifierDelaisVerification(s(T))).toEqual({ rappels: 0, masquees: 0 });
  });
});
