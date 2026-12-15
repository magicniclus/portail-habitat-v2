import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, describe, expect, it } from 'vitest';
import { appAdmin } from '../src/admin';
import { lireRefusAppCheck, noterRefusAppCheck } from '../src/serveur/admin/refusAppCheck';

/** Refus « navigateur non vérifié » : compteur par jour, lu par le tableau de bord de l'admin. */
let db: Firestore;
beforeAll(() => {
  db = getFirestore(appAdmin());
});

const JOUR = Date.parse('2026-12-15T10:00:00Z');

describe('refus App Check', () => {
  it('compte par jour et par action, avec ou sans jeton ; lecture aujourd’hui et hier', async () => {
    const t = JOUR + Math.floor(Math.random() * 1000) * 86_400_000 * 3;
    await noterRefusAppCheck(db, t, { action: 'inscriptionEtape1', avecJeton: false });
    await noterRefusAppCheck(db, t, { action: 'inscriptionEtape1', avecJeton: true });
    await noterRefusAppCheck(db, t, { action: 'paiementCheckout', avecJeton: false, nombre: 1 });
    await noterRefusAppCheck(db, t - 86_400_000, { action: 'inscriptionEtape1', avecJeton: false });
    const r = await lireRefusAppCheck(db, t);
    expect(r).toEqual({
      aujourdhui: 3,
      hier: 1,
      sansJeton: 2,
      actions: { inscriptionEtape1: 2, paiementCheckout: 1 },
    });
  });

  it('plusieurs refus regroupés en une écriture (« nombre »)', async () => {
    const t = JOUR + 5_000 * 86_400_000;
    await noterRefusAppCheck(db, t, { action: 'paiementCheckout', avecJeton: true, nombre: 7 });
    expect(await lireRefusAppCheck(db, t)).toMatchObject({
      aujourdhui: 7,
      sansJeton: 0,
      actions: { paiementCheckout: 7 },
    });
  });

  it('aucun refus : tout à zéro', async () => {
    expect(await lireRefusAppCheck(db, JOUR + 9_999 * 86_400_000)).toEqual({
      aujourdhui: 0,
      hier: 0,
      sansJeton: 0,
      actions: {},
    });
  });
});
