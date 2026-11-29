import { CODES_ERREUR } from '@ph/core/erreurs';
import { entreeDepotProposition, TAILLE_MAX_PROPOSITION } from '@ph/core/schemas';
import { action } from '@/server/action';
import { memeOrigine } from '@/server/origine';
import { proposerAvecFichier } from '@/server/propositionsPro';

export const dynamic = 'force-dynamic';

const proposer = action(
  {
    schema: entreeDepotProposition,
    nom: 'proposerProjetFichier',
    rateLimit: { cle: 'projets-proposer', max: 30, fenetre: '1h' },
  },
  async (e, ctx) => proposerAvecFichier(ctx.uid!, e),
);

/** Proposition sur un projet à chiffrer avec son propre devis PDF (D95, PRJ-05), 10 Mo au plus. */
export async function POST(requete: Request): Promise<Response> {
  if (!memeOrigine(requete)) return new Response(null, { status: 403 });
  if (Number(requete.headers.get('content-length') ?? 0) > TAILLE_MAX_PROPOSITION + 64 * 1024)
    return new Response(null, { status: 413 });
  let f: FormData;
  try {
    f = await requete.formData();
  } catch {
    return new Response(null, { status: 400 });
  }
  const fichier = f.get('fichier');
  if (!(fichier instanceof File)) return new Response(null, { status: 400 });
  const r = await proposer({
    numero: Number(f.get('numero')),
    montantHtEuros: Number.parseInt(String(f.get('montantHtEuros') ?? ''), 10),
    message: String(f.get('message') ?? ''),
    nom: fichier.name,
    contenu: new Uint8Array(await fichier.arrayBuffer()),
  });
  return Response.json(r, { status: r.ok ? 200 : CODES_ERREUR[r.code].http });
}
