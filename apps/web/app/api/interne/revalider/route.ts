import { revalidatePath } from 'next/cache';
import { clesGoogle, verifierJetonGoogle } from '@/server/jetonGoogle';

export const dynamic = 'force-dynamic';

/** Adresse exacte attendue dans le jeton (son destinataire). */
const AUDIENCE = 'https://www.portailtravaux.fr/api/interne/revalider';
/** Comptes de service des Cloud Functions de production autorisés. */
const COMPTES = [
  '643032827778-compute@developer.gserviceaccount.com',
  'portailtravaux-production@appspot.gserviceaccount.com',
];
const SLUG = '[a-z0-9]+(?:-[a-z0-9]+)*';
const FICHE = new RegExp(`^/(?:artisans/${SLUG}|metiers/${SLUG}/${SLUG})$`);

/**
 * Rafraîchir la page publique d'une fiche (31/12/2026) : appelé par le déclencheur
 * `projeterArtisan` quand une fiche est mise en ligne, masquée (délai de vérification dépassé),
 * suspendue ou retirée. Sans cela, la page restait en cache jusqu'à un mois. Appel authentifié
 * par un jeton Google du compte de service des Functions, aucun secret partagé.
 */
export async function POST(req: Request) {
  const jeton = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '');
  const maintenant = Date.now();
  const ok =
    jeton.length > 0 &&
    (await verifierJetonGoogle(jeton, {
      audience: AUDIENCE,
      comptes: COMPTES,
      cles: await clesGoogle(maintenant),
      maintenant,
    }));
  if (!ok) return new Response(null, { status: 401 });
  const corps = (await req.json().catch(() => null)) as { chemins?: unknown } | null;
  const chemins = Array.isArray(corps?.chemins) ? corps.chemins.slice(0, 20) : [];
  const valides = chemins.filter((c): c is string => typeof c === 'string' && FICHE.test(c));
  if (!valides.length) return new Response(null, { status: 400 });
  for (const c of valides) revalidatePath(c);
  return Response.json({ rafraichies: valides.length });
}
