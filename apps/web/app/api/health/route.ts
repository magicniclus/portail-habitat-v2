import { appAdmin } from '@ph/firebase/admin';
import { chemins } from '@ph/firebase/chemins';
import { getFirestore } from 'firebase-admin/firestore';
import { firestoreConfigure } from '@/server/lecture';

export const dynamic = 'force-dynamic';

/**
 * Sonde de disponibilité (supervision, EXPLOITATION §3). Aucune donnée sensible.
 * `?flags=1` : diagnostic de la lecture des flags par les pages publiques (identifiants présents,
 * lecture réussie, durée, type d'erreur), sans aucune valeur secrète.
 */
export async function GET(req: Request) {
  const base = {
    statut: 'ok',
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local',
    horodatage: new Date().toISOString(),
  };
  if (new URL(req.url).searchParams.get('flags') !== '1')
    return Response.json(base, { headers: { 'Cache-Control': 'no-store' } });
  const debut = Date.now();
  let lecture: Record<string, unknown>;
  try {
    const d = await getFirestore(appAdmin()).doc(chemins.configFlags()).get();
    const valeurs = (d.get('valeurs') as Record<string, unknown> | undefined) ?? {};
    lecture = { ok: true, existe: d.exists, dessin: valeurs.dessin ?? null };
  } catch (e) {
    lecture = { ok: false, erreur: String((e as Error).message ?? e).slice(0, 160) };
  }
  return Response.json(
    {
      ...base,
      flags: {
        identifiants: firestoreConfigure(),
        emailCompteService: Boolean(process.env.FIREBASE_ADMIN_CLIENT_EMAIL),
        cleCompteService: Boolean(process.env.FIREBASE_ADMIN_PRIVATE_KEY),
        projet: Boolean(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
        dureeMs: Date.now() - debut,
        ...lecture,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
