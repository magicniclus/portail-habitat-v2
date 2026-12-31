import { beforeAll, describe, expect, it } from 'vitest';
import { verifierJetonGoogle, type CleGoogle } from './jetonGoogle';

const AUD = 'https://www.portailtravaux.fr/api/interne/revalider';
const COMPTE = '643032827778-compute@developer.gserviceaccount.com';
const T = 1_800_000_000_000;
let privee: CryptoKey;
let cle: CleGoogle;

const b64 = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const partie = (o: object) => b64(new TextEncoder().encode(JSON.stringify(o)));

async function jeton(charge: object, kid = 'k1', alg = 'RS256') {
  const tete = `${partie({ alg, kid, typ: 'JWT' })}.${partie(charge)}`;
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privee, new TextEncoder().encode(tete));
  return `${tete}.${b64(sig)}`;
}
const valide = {
  iss: 'https://accounts.google.com',
  aud: AUD,
  email: COMPTE,
  email_verified: true,
  iat: T / 1000 - 10,
  exp: T / 1000 + 3000,
};
const verifier = (j: string) =>
  verifierJetonGoogle(j, { audience: AUD, comptes: [COMPTE], cles: [cle], maintenant: T });

beforeAll(async () => {
  const paire = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify'],
  );
  privee = paire.privateKey;
  const jwk = await crypto.subtle.exportKey('jwk', paire.publicKey);
  cle = { kid: 'k1', kty: 'RSA', n: jwk.n!, e: jwk.e! };
});

describe('jeton Google des Cloud Functions', () => {
  it('jeton signé par Google, pour cette adresse et ce compte : accepté', async () => {
    expect(await verifier(await jeton(valide))).toBe(true);
  });
  it('refusé : autre destinataire, autre compte, expiré, émetteur inconnu, email non vérifié', async () => {
    expect(await verifier(await jeton({ ...valide, aud: 'https://autre.example' }))).toBe(false);
    expect(await verifier(await jeton({ ...valide, email: 'pirate@example.com' }))).toBe(false);
    expect(await verifier(await jeton({ ...valide, exp: T / 1000 - 1 }))).toBe(false);
    expect(await verifier(await jeton({ ...valide, iss: 'https://faux.example' }))).toBe(false);
    expect(await verifier(await jeton({ ...valide, email_verified: false }))).toBe(false);
  });
  it('refusé : signature falsifiée, clé inconnue, algorithme différent, jeton mal formé', async () => {
    const bon = await jeton(valide);
    const [h, , s] = bon.split('.');
    expect(await verifier(`${h}.${partie({ ...valide, email: COMPTE + 'x' })}.${s}`)).toBe(false);
    expect(await verifier(await jeton(valide, 'inconnue'))).toBe(false);
    expect(await verifier(await jeton(valide, 'k1', 'HS256'))).toBe(false);
    expect(await verifier('pas.un.jeton')).toBe(false);
    expect(await verifier('nimporte')).toBe(false);
  });
});
