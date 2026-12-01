import { entreeProposerDevis } from '@ph/core/schemas';
import { action } from '@/server/action';
import { routeJson } from '@/server/json';
import { proposerAvecDevis } from '@/server/propositionsPro';

export const dynamic = 'force-dynamic';

const proposer = action(
  {
    schema: entreeProposerDevis,
    nom: 'proposerProjetDevis',
    rateLimit: { cle: 'projets-proposer', max: 30, fenetre: '1h' },
  },
  async (e, ctx) => proposerAvecDevis(ctx.uid!, e),
);

/** Proposition sur un projet à chiffrer avec un devis du module (D95, PRJ-05). */
export const POST = (requete: Request) => routeJson(requete, proposer);
