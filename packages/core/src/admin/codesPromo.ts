import { minuitParis } from './annonces';

/**
 * Codes promo créés depuis le back-office (Finances › Codes promo, PAIEMENTS §4 bis) : un coupon
 * et un code chez Stripe, saisis par l'artisan dans le champ « Ajouter un code promo » de la page
 * de paiement Stripe. Les droits suivent toujours le webhook (règle 4).
 */

export type DureeCode = 'once' | 'repeating' | 'forever';

export interface CodeAdmin {
  code: string;
  pourcentage: number;
  duree: DureeCode;
  /** Obligatoire pour `repeating`. */
  dureeMois?: number;
  maxUtilisations?: number;
  /** Dernier jour d'utilisation, « AAAA-MM-JJ » (inclus, heure de Paris). */
  expireLe?: string;
}

const METADATA = { source: 'admin' };
const UN_JOUR = 86_400_000;

/** Paramètres du coupon et du code Stripe ; lève une erreur si la date de fin est passée. */
export function parametresStripeCode(c: CodeAdmin, maintenant: number) {
  // Fin du jour choisi = minuit du lendemain à Paris (le lendemain à midi UTC tombe toujours bien).
  const expireLe = c.expireLe
    ? minuitParis(new Date(minuitParis(c.expireLe) + 1.5 * UN_JOUR).toISOString().slice(0, 10))
    : undefined;
  if (expireLe !== undefined && expireLe <= maintenant)
    throw new Error('La date de fin doit être dans le futur.');
  return {
    coupon: {
      percent_off: c.pourcentage,
      duration: c.duree,
      ...(c.duree === 'repeating' ? { duration_in_months: c.dureeMois } : {}),
      name: `${c.code} (−${c.pourcentage} %)`,
      metadata: METADATA,
    },
    promotion: {
      code: c.code,
      ...(c.maxUtilisations ? { max_redemptions: c.maxUtilisations } : {}),
      ...(expireLe !== undefined ? { expires_at: expireLe / 1000 } : {}),
      metadata: METADATA,
    },
    expireLe,
  };
}

/** « 1er mois », « 6 mois », « toujours ». */
export function libelleDureeCode(duree: DureeCode, mois?: number): string {
  if (duree === 'once') return '1er mois';
  if (duree === 'forever') return 'toujours';
  return `${mois ?? 1} mois`;
}
