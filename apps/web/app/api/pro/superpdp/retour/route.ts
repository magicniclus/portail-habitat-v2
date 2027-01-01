import { peut } from '@ph/core/equipe';
import { timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { routes } from '@/lib/routes';
import { URL_SITE } from '@/features/vitrine/seo';
import { lireSessionPro } from '@/server/sessionPro';
import { COOKIE_SUPERPDP, terminerConnexion } from '@/server/superpdp';

export const dynamic = 'force-dynamic';

const egal = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Retour de Super PDP : l'état doit correspondre au cookie, et l'entreprise du cookie être celle
 * de la session (même membre autorisé) ; le code est échangé, les jetons chiffrés enregistrés.
 */
export async function GET(req: Request) {
  const vers = (q: string) =>
    NextResponse.redirect(new URL(`${routes.proDevisParametres}?superpdp=${q}`, URL_SITE));
  const pot = await cookies();
  const [etatAttendu = '', verificateur = '', artisanId = ''] = (
    pot.get(COOKIE_SUPERPDP)?.value ?? ''
  ).split('.');
  pot.delete({ name: COOKIE_SUPERPDP, path: '/api/pro/superpdp' });
  const u = new URL(req.url);
  const code = u.searchParams.get('code');
  const etat = u.searchParams.get('state') ?? '';
  if (!code) return vers('refus');
  if (!etatAttendu || !verificateur || !egal(etatAttendu, etat)) return vers('erreur');
  const s = await lireSessionPro();
  const active = s?.espace.active;
  if (
    !s ||
    s.impersonation ||
    !active ||
    active.artisanId !== artisanId ||
    !peut(active.membre, 'factures.emettre')
  )
    return vers('erreur');
  try {
    await terminerConnexion(artisanId, s.uid, code, verificateur);
    return vers('connecte');
  } catch {
    return vers('erreur');
  }
}
