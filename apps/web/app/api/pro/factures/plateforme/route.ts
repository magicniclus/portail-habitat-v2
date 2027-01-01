import { ErreurMetier } from '@ph/core/erreurs';
import { entreePlateformeFacture } from '@ph/core/schemas';
import { action } from '@/server/action';
import { entrepriseAutorisee } from '@/server/demandesPro';
import { routeJson } from '@/server/json';
import { actualiserFacture, transmettreFacture } from '@/server/superpdp';

export const dynamic = 'force-dynamic';

const agir = action(
  {
    schema: entreePlateformeFacture,
    nom: 'plateformeFacture',
    rateLimit: { cle: 'factures', max: 120, fenetre: '1h' },
  },
  async (e, ctx) => {
    const artisanId = await entrepriseAutorisee(ctx.uid!, 'factures.emettre');
    const r =
      e.action === 'envoyer'
        ? await transmettreFacture(artisanId, e.factureId)
        : await actualiserFacture(artisanId, e.factureId);
    if (!r.ok) throw new ErreurMetier('PRECONDITION', r.message);
    return { codes: r.codes };
  },
);

/** Facture émise : la transmettre à Super PDP, ou relire ses statuts. */
export const POST = (requete: Request) => routeJson(requete, agir);
