import {
  avancerDomaine,
  controlerDomaineActif,
  domainesAControler,
  domainesAVerifier,
} from '@ph/firebase/sites';
import { clesGoogle, verifierJetonGoogle } from '@/server/jetonGoogle';
import { servicesAchatDomaine } from '@/server/sites';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** Adresse exacte attendue dans le jeton (son destinataire). */
const AUDIENCE = 'https://www.portailtravaux.fr/api/interne/domaines';
/** Comptes de service des Cloud Functions de production autorisés. */
const COMPTES = [
  '643032827778-compute@developer.gserviceaccount.com',
  'portailtravaux-production@appspot.gserviceaccount.com',
];

/**
 * Tâches des domaines (01/01/2027), appelées par `verifierDomaines` (toutes les 2 min) et
 * `controlerDomaines` (chaque jour) : le travail se fait ici, où se trouvent les clés OVH et
 * Vercel, au lieu de les recopier dans les Functions. Jeton Google du compte de service, aucun
 * secret partagé.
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
  const corps = (await req.json().catch(() => null)) as { tache?: unknown } | null;
  if (corps?.tache !== 'verifier' && corps?.tache !== 'controler')
    return new Response(null, { status: 400 });
  const s = servicesAchatDomaine();
  const bilan: Record<string, number> = {};
  const compter = (statut: string | null | undefined) => {
    const k = statut ?? 'ignore';
    bilan[k] = (bilan[k] ?? 0) + 1;
  };
  if (corps.tache === 'verifier') {
    for (const id of await domainesAVerifier(s))
      compter(
        await avancerDomaine(s, id).catch((e: unknown) => {
          console.error('Vérification de domaine', { siteId: id, erreur: String(e) });
          return 'erreur';
        }),
      );
  } else {
    for (const id of await domainesAControler(s))
      compter(
        await controlerDomaineActif(s, id).catch((e: unknown) => {
          console.error('Contrôle de domaine', { siteId: id, erreur: String(e) });
          return 'erreur';
        }),
      );
  }
  return Response.json({ bilan });
}
