/**
 * Sous-ensemble des objets et de l'API Stripe utilisés (sans dépendre du SDK) : le webhook et le
 * Checkout reçoivent un client injecté (vrai SDK en production, faux client dans les tests).
 */

export interface PrixStripe {
  id: string;
  lookup_key: string | null;
}

interface ElementAbonnementStripe {
  id?: string;
  price: PrixStripe;
  quantity?: number;
  current_period_start?: number;
  current_period_end?: number;
}

export interface AbonnementStripe {
  id: string;
  customer: string;
  status: string;
  metadata: Record<string, string>;
  cancel_at_period_end: boolean;
  canceled_at: number | null;
  current_period_start?: number;
  current_period_end?: number;
  items: { data: ElementAbonnementStripe[] };
  discount?: { promotion_code?: string | null } | null;
}

export interface FactureStripe {
  id?: string;
  number: string | null;
  customer: string;
  status: string | null;
  subscription?: string | null;
  parent?: {
    subscription_details?: { subscription?: string; metadata?: Record<string, string> } | null;
  } | null;
  subtotal: number;
  total: number;
  total_excluding_tax?: number | null;
  currency: string;
  invoice_pdf?: string | null;
  hosted_invoice_url?: string | null;
  period_start: number;
  period_end: number;
  lines?: { data: { period?: { start: number; end: number } }[] };
  status_transitions?: { paid_at?: number | null };
  payment_intent?: string | null;
}

export interface SessionCheckoutStripe {
  id: string;
  mode: 'subscription' | 'payment' | 'setup';
  customer: string | null;
  subscription: string | null;
  client_reference_id: string | null;
  metadata: Record<string, string>;
  payment_status?: string;
  payment_intent?: string | null;
}

export interface EvenementStripe {
  id: string;
  type: string;
  created: number;
  data: { object: unknown; previous_attributes?: Record<string, unknown> };
}

/** API appelée par le Checkout et le portail client. */
export interface ClientStripe {
  customers: {
    create(p: {
      email?: string;
      name?: string;
      metadata: Record<string, string>;
    }): Promise<{ id: string }>;
  };
  prices: {
    list(p: { lookup_keys: string[]; active: boolean }): Promise<{ data: PrixStripe[] }>;
  };
  checkout: {
    sessions: {
      create(p: Record<string, unknown>): Promise<{ id: string; url: string | null }>;
    };
  };
  billingPortal: {
    sessions: { create(p: { customer: string; return_url: string }): Promise<{ url: string }> };
  };
  coupons: {
    create(p: {
      /** Absent : identifiant choisi par Stripe (codes du back-office). */
      id?: string;
      percent_off: number;
      duration: 'once' | 'repeating' | 'forever';
      duration_in_months?: number;
      name: string;
      metadata?: Record<string, string>;
    }): Promise<{ id: string }>;
  };
  promotionCodes: {
    create(p: {
      promotion: { type: 'coupon'; coupon: string };
      code: string;
      /** Absent : code utilisable par toute entreprise (codes du back-office). */
      customer?: string;
      max_redemptions?: number;
      expires_at?: number;
      metadata: Record<string, string>;
    }): Promise<{ id: string }>;
    update(id: string, p: { active: boolean }): Promise<{ id: string }>;
  };
  subscriptions: {
    retrieve(id: string): Promise<AbonnementStripe & { schedule?: string | null }>;
    update(
      id: string,
      p: {
        cancel_at_period_end?: boolean;
        discounts?: { coupon: string }[];
        pause_collection?: { behavior: 'void'; resumes_at: number };
        metadata?: Record<string, string>;
        items?: (
          | { id: string; price: string }
          | { price: string; quantity: number }
          | { id: string; deleted: true }
        )[];
        proration_behavior?: 'always_invoice' | 'none';
      },
    ): Promise<{ id: string }>;
  };
  /** Descente de formule à l'échéance (PAIEMENTS §4) : deux phases, puis l'abonnement est libéré. */
  subscriptionSchedules: {
    create(p: { from_subscription: string }): Promise<{
      id: string;
      phases: { start_date: number; end_date: number }[];
    }>;
    update(
      id: string,
      p: {
        end_behavior: 'release';
        phases: {
          items: { price: string; quantity: number }[];
          start_date?: number;
          end_date?: number;
          proration_behavior?: 'none';
          metadata?: Record<string, string>;
        }[];
      },
    ): Promise<{ id: string }>;
  };
  refunds: {
    create(
      p: { payment_intent: string; metadata: Record<string, string> },
      o: { idempotencyKey: string },
    ): Promise<{ id: string }>;
  };
}
