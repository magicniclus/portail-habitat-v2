import { peut } from '@ph/core/equipe';
import { appAdmin } from '@ph/firebase/admin';
import { chemins } from '@ph/firebase/chemins';
import { getFirestore } from 'firebase-admin/firestore';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { routes } from '@/lib/routes';
import { URL_SITE } from '@/features/vitrine/seo';
import { lireSessionPro } from '@/server/sessionPro';
import { COOKIE_SUPERPDP, debutConnexion, plateformeDisponible } from '@/server/superpdp';

export const dynamic = 'force-dynamic';

/** « Relier mon compte Super PDP » : vers la page d'autorisation (ou d'inscription) de Super PDP. */
export async function GET() {
  const s = await lireSessionPro();
  const active = s?.espace.active;
  // Jamais en « voir en tant que » : les jetons engagent l'entreprise.
  if (!s || s.impersonation || !active || !peut(active.membre, 'factures.emettre'))
    return new Response('Accès refusé.', { status: 403 });
  if (!plateformeDisponible())
    return NextResponse.redirect(
      new URL(`${routes.proDevisParametres}?superpdp=indisponible`, URL_SITE),
    );
  const p = await getFirestore(appAdmin())
    .doc(chemins.parametresFacturation(active.artisanId))
    .get();
  const siren = String(p.get('siret') ?? '')
    .replace(/\D/g, '')
    .slice(0, 9);
  const { url, cookie } = debutConnexion(active.artisanId, siren);
  (await cookies()).set(COOKIE_SUPERPDP, cookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 600,
    path: '/api/pro/superpdp',
  });
  return NextResponse.redirect(url);
}
