/**
 * Jeton d'identité signé par Google (OIDC) d'un compte de service : prouve qu'un appel vient de
 * nos Cloud Functions, sans secret partagé (31/12/2026). Vérifie la signature RS256 avec les clés
 * publiques de Google, l'émetteur, le destinataire exact, le compte appelant et l'expiration.
 */

export interface CleGoogle {
  kid: string;
  kty: string;
  n: string;
  e: string;
  alg?: string;
}

const EMETTEURS = new Set(['https://accounts.google.com', 'accounts.google.com']);

const decoder = (partie: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(partie.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const json = (partie: string): Record<string, unknown> =>
  JSON.parse(new TextDecoder().decode(decoder(partie))) as Record<string, unknown>;

export async function verifierJetonGoogle(
  jeton: string,
  o: {
    audience: string;
    comptes: readonly string[];
    cles: readonly CleGoogle[];
    maintenant: number;
  },
): Promise<boolean> {
  const parties = jeton.split('.');
  if (parties.length !== 3) return false;
  const [h, p, s] = parties as [string, string, string];
  let entete: Record<string, unknown>;
  let charge: Record<string, unknown>;
  try {
    entete = json(h);
    charge = json(p);
  } catch {
    return false;
  }
  if (entete.alg !== 'RS256') return false;
  const cle = o.cles.find((c) => c.kid === entete.kid && c.kty === 'RSA');
  if (!cle) return false;
  const publique = await crypto.subtle.importKey(
    'jwk',
    { kty: 'RSA', n: cle.n, e: cle.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const signee = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    publique,
    decoder(s),
    new TextEncoder().encode(`${h}.${p}`),
  );
  if (!signee) return false;
  const exp = Number(charge.exp) * 1000;
  const iat = Number(charge.iat) * 1000;
  return (
    EMETTEURS.has(String(charge.iss)) &&
    charge.aud === o.audience &&
    o.comptes.includes(String(charge.email)) &&
    charge.email_verified === true &&
    exp > o.maintenant &&
    iat <= o.maintenant + 60_000
  );
}

let enCache: { cles: CleGoogle[]; jusqua: number } | null = null;

/** Clés publiques de Google (JWKS), gardées une heure en mémoire. */
export async function clesGoogle(maintenant: number): Promise<CleGoogle[]> {
  if (enCache && enCache.jusqua > maintenant) return enCache.cles;
  const r = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  if (!r.ok) throw new Error(`Clés Google indisponibles (${r.status})`);
  const { keys } = (await r.json()) as { keys: CleGoogle[] };
  enCache = { cles: keys, jusqua: maintenant + 3_600_000 };
  return keys;
}
