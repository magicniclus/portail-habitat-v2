import { appAdmin } from '@ph/firebase/admin';
import { chemins } from '@ph/firebase/chemins';
import { getFirestore } from 'firebase-admin/firestore';
import { cleChiffrementIban } from '@/server/devis';
import { firestoreConfigure } from '@/server/lecture';
import { plateformeDisponible } from '@/server/superpdp';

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
  // `?facturation=1` : réglages de la plateforme agréée présents (booléens seulement).
  if (new URL(req.url).searchParams.get('facturation') === '1')
    return Response.json(
      {
        ...base,
        facturation: {
          clientId: Boolean(process.env.SUPERPDP_CLIENT_ID),
          secret: Boolean(process.env.SUPERPDP_CLIENT_SECRET),
          cleDefinie: Boolean(process.env.IBAN_CLE_CHIFFREMENT),
          cleValide: Boolean(cleChiffrementIban()),
          disponible: plateformeDisponible(),
        },
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  // `?domaines=1` : clés du registrar et de l'hébergeur présentes (booléens seulement).
  if (new URL(req.url).searchParams.get('domaines') === '1') {
    const e = process.env;
    return Response.json(
      {
        ...base,
        domaines: {
          ovh: Boolean(e.OVH_APP_KEY && e.OVH_APP_SECRET && e.OVH_CONSUMER_KEY),
          vercel: Boolean(e.VERCEL_API_TOKEN && e.VERCEL_PROJET_SITES),
          equipeVercel: Boolean(e.VERCEL_EQUIPE),
        },
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }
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
