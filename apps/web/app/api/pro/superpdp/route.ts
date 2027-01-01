import { entreeDeconnexionPlateforme } from '@ph/core/schemas';
import { action } from '@/server/action';
import { entrepriseAutorisee } from '@/server/demandesPro';
import { routeJson } from '@/server/json';
import { deconnecter } from '@/server/superpdp';

export const dynamic = 'force-dynamic';

const deconnexion = action(
  {
    schema: entreeDeconnexionPlateforme,
    nom: 'deconnexionPlateforme',
    rateLimit: { cle: 'devis', max: 20, fenetre: '1h' },
  },
  async (_, ctx) => {
    await deconnecter(await entrepriseAutorisee(ctx.uid!, 'factures.emettre'));
    return null;
  },
);

/** Délier le compte Super PDP (jeton révoqué puis supprimé). */
export const POST = (requete: Request) => routeJson(requete, deconnexion);
