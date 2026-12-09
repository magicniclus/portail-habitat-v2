import { retourServeurEnvoi } from '@ph/core/schemas';
import { appliquerEvenement, empreinteEmail } from '@ph/firebase/notifications';
import { timingSafeEqual } from 'node:crypto';
import { servicesNotifications } from '@/server/notifications';

export const dynamic = 'force-dynamic';

/** Jeton partagé avec le serveur d'envoi, comparé en temps constant ; vide = route fermée. */
function autorise(entete: string | null): boolean {
  const jeton = process.env.PROSPECTION_ENVOI_JETON ?? '';
  if (jeton.length < 32 || !entete?.startsWith('Bearer ')) return false;
  const a = Buffer.from(entete.slice(7));
  const b = Buffer.from(jeton);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Retours du serveur d'envoi maison (prospection, D97) : un rebond définitif ou une plainte arrête
 * la séquence de l'entreprise, compte pour son domaine d'envoi et bloque l'adresse (EMAILS §7).
 */
export async function POST(requete: Request) {
  if (!autorise(requete.headers.get('authorization'))) return new Response(null, { status: 401 });
  let brut: unknown;
  try {
    brut = await requete.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  const r = retourServeurEnvoi.safeParse(brut);
  if (!r.success) return new Response(null, { status: 400 });
  const trouve = await appliquerEvenement(
    servicesNotifications(),
    r.data.id,
    r.data.type,
    empreinteEmail,
  );
  return new Response(null, { status: trouve ? 204 : 404 });
}
