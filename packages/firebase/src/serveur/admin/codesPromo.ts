import { parametresStripeCode, type CodeAdmin } from '@ph/core/admin';
import { ErreurMetier } from '@ph/core/erreurs';
import { FORMULES_PAYANTES } from '@ph/core/paiements';
import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import { collections } from '../../chemins';
import type { ClientStripe } from '../facturation/stripe';
import { auditerAdmin } from './audit';

/**
 * Codes promo du back-office (Finances › Codes promo, PAIEMENTS §4 bis) : coupon et code créés chez
 * Stripe, miroir dans `codesPromo/{code}`. L'artisan saisit le code sur la page de paiement Stripe ;
 * les droits suivent le webhook (règle 4). Valables pour toutes les formules.
 */

interface Services {
  db: Firestore;
  stripe: Pick<ClientStripe, 'coupons' | 'promotionCodes'> | null;
  horloge: () => number;
}

const sansStripe = () =>
  new ErreurMetier('PRECONDITION', 'Stripe n’est pas configuré : impossible de gérer les codes.');

export async function creerCodePromoAdmin(
  s: Services,
  e: CodeAdmin & { acteurUid: string },
): Promise<{ code: string }> {
  if (!s.stripe) throw sansStripe();
  const maintenant = s.horloge();
  let p: ReturnType<typeof parametresStripeCode>;
  try {
    p = parametresStripeCode(e, maintenant);
  } catch (err) {
    throw new ErreurMetier('ENTREE_INVALIDE', (err as Error).message);
  }
  const ref = s.db.collection(collections.codesPromo).doc(e.code);
  if ((await ref.get()).exists)
    throw new ErreurMetier('CONFLIT', 'Ce code existe déjà : choisissez-en un autre.');
  const coupon = await s.stripe.coupons.create(p.coupon);
  let promo: { id: string };
  try {
    promo = await s.stripe.promotionCodes.create({
      promotion: { type: 'coupon', coupon: coupon.id },
      ...p.promotion,
    });
  } catch (err) {
    // Code déjà pris chez Stripe (créé à la main dans le tableau de bord, par exemple).
    if (/already exists|code.*(used|taken)/i.test((err as Error).message ?? ''))
      throw new ErreurMetier(
        'CONFLIT',
        'Ce code existe déjà chez Stripe : choisissez-en un autre.',
      );
    throw err;
  }
  const t0 = Timestamp.fromMillis(maintenant);
  const doc = {
    schemaVersion: 1,
    stripePromotionCodeId: promo.id,
    couponId: coupon.id,
    pourcentage: e.pourcentage,
    duree: e.duree,
    ...(e.duree === 'repeating' ? { dureeMois: e.dureeMois } : {}),
    produits: [...FORMULES_PAYANTES],
    actif: true,
    utilisations: 0,
    ...(e.maxUtilisations ? { maxUtilisations: e.maxUtilisations } : {}),
    ...(p.expireLe !== undefined ? { expireLe: Timestamp.fromMillis(p.expireLe) } : {}),
    source: 'admin',
    creePar: e.acteurUid,
    createdAt: t0,
    updatedAt: t0,
  };
  await s.db.runTransaction(async (t) => {
    t.create(ref, doc);
    auditerAdmin(
      s.db,
      {
        acteurUid: e.acteurUid,
        action: 'promos.creer',
        cible: `codesPromo/${e.code}`,
        apres: {
          ...doc,
          createdAt: maintenant,
          updatedAt: maintenant,
          ...(p.expireLe !== undefined ? { expireLe: p.expireLe } : {}),
        },
      },
      maintenant,
      t,
    );
  });
  return { code: e.code };
}

export async function desactiverCodePromoAdmin(
  s: Services,
  e: { code: string; acteurUid: string },
): Promise<void> {
  if (!s.stripe) throw sansStripe();
  const ref = s.db.collection(collections.codesPromo).doc(e.code);
  const d = await ref.get();
  if (!d.exists) throw new ErreurMetier('INTROUVABLE');
  if (d.get('actif') !== true) return;
  const id = d.get('stripePromotionCodeId') as string | undefined;
  if (id) await s.stripe.promotionCodes.update(id, { active: false });
  const maintenant = s.horloge();
  await s.db.runTransaction(async (t) => {
    t.update(ref, { actif: false, updatedAt: Timestamp.fromMillis(maintenant) });
    auditerAdmin(
      s.db,
      {
        acteurUid: e.acteurUid,
        action: 'promos.desactiver',
        cible: `codesPromo/${e.code}`,
        avant: { actif: true },
        apres: { actif: false },
      },
      maintenant,
      t,
    );
  });
}
