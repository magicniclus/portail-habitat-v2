import { entreePaiementFacture } from '@ph/core/schemas';
import { enregistrerPaiement } from '@ph/firebase/devis';
import { action } from '@/server/action';
import { entrepriseAutorisee } from '@/server/demandesPro';
import { servicesDevis } from '@/server/devis';
import { routeJson } from '@/server/json';
import { suiteFacturePlateforme } from '@/server/superpdp';
import { after } from 'next/server';

export const dynamic = 'force-dynamic';

const payer = action(
  {
    schema: entreePaiementFacture,
    nom: 'enregistrerPaiement',
    rateLimit: { cle: 'factures', max: 120, fenetre: '1h' },
  },
  async (e, ctx) => {
    const artisanId = await entrepriseAutorisee(ctx.uid!, 'factures.emettre');
    const r = await enregistrerPaiement(servicesDevis(), { artisanId, uid: ctx.uid! }, e);
    // Facture soldée et transmise : encaissement déclaré à la plateforme (D62).
    after(() => suiteFacturePlateforme(artisanId, e.factureId, 'paiement'));
    return r;
  },
);

/** Paiement reçu (partiel ou complet). */
export const POST = (requete: Request) => routeJson(requete, payer);
