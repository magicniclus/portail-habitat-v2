import { ErreurMetier } from '@ph/core/erreurs';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { collections } from '../src/chemins';
import { creerCodePromoAdmin, desactiverCodePromoAdmin } from '../src/serveur/admin';
import { compterUtilisationCodeAdmin } from '../src/serveur/cycle/codes';

/** Codes promo du back-office (PAIEMENTS §4 bis) : Stripe d'abord, miroir et audit ensuite. */
let db: Firestore;
// Mercredi 9 décembre 2026, 10 h à Paris.
const T0 = Date.UTC(2026, 11, 9, 9);
const appels: { type: string; p: unknown }[] = [];
let refusCode = false;
const stripe = {
  coupons: {
    create: async (p: Record<string, unknown>) => (
      appels.push({ type: 'coupon', p }),
      { id: `cpn_${appels.length}` }
    ),
  },
  promotionCodes: {
    create: async (p: Record<string, unknown>) => {
      if (refusCode) throw new Error('A promotion code with code "TEST100" already exists.');
      appels.push({ type: 'promo', p });
      return { id: `promo_${appels.length}` };
    },
    update: async (id: string, p: Record<string, unknown>) => (
      appels.push({ type: 'maj', p: { id, ...p } }),
      { id }
    ),
  },
};
const services = () => ({ db, stripe, horloge: () => T0 });
const lire = async (code: string) =>
  (await db.collection(collections.codesPromo).doc(code).get()).data();
const audits = async (action: string) =>
  (await db.collection(collections.auditLog).where('action', '==', action).get()).docs.map((d) =>
    d.data(),
  );

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  appels.length = 0;
  refusCode = false;
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
});

describe('codes promo du back-office', () => {
  it('TEST100 : coupon 100 % pour toujours, code limité à 20, miroir et audit', async () => {
    await creerCodePromoAdmin(services(), {
      code: 'TEST100',
      pourcentage: 100,
      duree: 'forever',
      maxUtilisations: 20,
      acteurUid: 'adm1',
    });
    expect(appels).toEqual([
      {
        type: 'coupon',
        p: {
          percent_off: 100,
          duration: 'forever',
          name: 'TEST100 (−100 %)',
          metadata: { source: 'admin' },
        },
      },
      {
        type: 'promo',
        p: {
          promotion: { type: 'coupon', coupon: 'cpn_1' },
          code: 'TEST100',
          max_redemptions: 20,
          metadata: { source: 'admin' },
        },
      },
    ]);
    expect(await lire('TEST100')).toMatchObject({
      stripePromotionCodeId: 'promo_2',
      couponId: 'cpn_1',
      pourcentage: 100,
      duree: 'forever',
      produits: ['fiche_pro', 'site_pro', 'pack_fiche_site', 'tout_inclus'],
      actif: true,
      utilisations: 0,
      maxUtilisations: 20,
      source: 'admin',
      creePar: 'adm1',
    });
    expect(await audits('promos.creer')).toHaveLength(1);
  });

  it('refuse un code déjà présent, chez nous ou chez Stripe', async () => {
    const e = { code: 'TEST100', pourcentage: 100, duree: 'forever' as const, acteurUid: 'adm1' };
    await creerCodePromoAdmin(services(), e);
    await expect(creerCodePromoAdmin(services(), e)).rejects.toMatchObject({ code: 'CONFLIT' });
    await db.collection(collections.codesPromo).doc('TEST100').delete();
    refusCode = true;
    await expect(creerCodePromoAdmin(services(), e)).rejects.toMatchObject({ code: 'CONFLIT' });
    expect(await lire('TEST100')).toBeUndefined();
  });

  it('sans Stripe ou avec une date passée : refusé, rien n’est écrit', async () => {
    const e = { code: 'TEST100', pourcentage: 100, duree: 'forever' as const, acteurUid: 'adm1' };
    await expect(creerCodePromoAdmin({ ...services(), stripe: null }, e)).rejects.toBeInstanceOf(
      ErreurMetier,
    );
    await expect(
      creerCodePromoAdmin(services(), { ...e, expireLe: '2026-12-01' }),
    ).rejects.toMatchObject({ code: 'ENTREE_INVALIDE' });
    expect(appels).toEqual([]);
    expect(await lire('TEST100')).toBeUndefined();
  });

  it('désactiver : code coupé chez Stripe, miroir inactif, audit ; deuxième fois sans effet', async () => {
    await creerCodePromoAdmin(services(), {
      code: 'TEST100',
      pourcentage: 100,
      duree: 'forever',
      acteurUid: 'adm1',
    });
    appels.length = 0;
    await desactiverCodePromoAdmin(services(), { code: 'TEST100', acteurUid: 'adm1' });
    await desactiverCodePromoAdmin(services(), { code: 'TEST100', acteurUid: 'adm1' });
    expect(appels).toEqual([{ type: 'maj', p: { id: 'promo_2', active: false } }]);
    expect(await lire('TEST100')).toMatchObject({ actif: false });
    expect(await audits('promos.desactiver')).toHaveLength(1);
    await expect(
      desactiverCodePromoAdmin(services(), { code: 'INCONNU', acteurUid: 'adm1' }),
    ).rejects.toMatchObject({ code: 'INTROUVABLE' });
  });

  it('webhook : chaque abonnement créé avec le code compte une utilisation (codes admin seulement)', async () => {
    await creerCodePromoAdmin(services(), {
      code: 'TEST100',
      pourcentage: 100,
      duree: 'forever',
      acteurUid: 'adm1',
    });
    await db
      .collection(collections.codesPromo)
      .doc('PERSO30')
      .set({ source: 'conversion', stripePromotionCodeId: 'promo_perso', utilisations: 0 });
    await compterUtilisationCodeAdmin(db, 'promo_2');
    await compterUtilisationCodeAdmin(db, 'promo_2');
    await compterUtilisationCodeAdmin(db, 'promo_perso');
    await compterUtilisationCodeAdmin(db, 'promo_inconnu');
    expect((await lire('TEST100'))!.utilisations).toBe(2);
    expect((await lire('PERSO30'))!.utilisations).toBe(0);
  });
});
