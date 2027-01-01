import 'server-only';
import {
  encaissementPlateforme,
  natureLigne,
  estLigneChiffree,
  type LigneDevis,
} from '@ph/core/devis';
import { appAdmin } from '@ph/firebase/admin';
import { chemins } from '@ph/firebase/chemins';
import { chiffrer, dechiffrer } from '@ph/firebase/devis';
import { FieldValue, getFirestore, Timestamp, type DocumentData } from 'firebase-admin/firestore';
import { createHash, randomBytes } from 'node:crypto';
import { URL_SITE } from '@/features/vitrine/seo';
import { cleChiffrementIban, lirePdf } from './devis';
import { API_SUPERPDP, factureElectronique, versFacturX } from './factureElectronique';

/**
 * Plateforme agréée Super PDP (D62) : chaque entreprise relie SON compte (OAuth 2.1, code
 * d'autorisation + PKCE). Jetons chiffrés (AES-256-GCM, clé des IBAN) dans
 * `plateformeFacturation/{artisanId}`, lu par l'Admin SDK seulement (aucune règle : refus).
 * Rotation du jeton de rafraîchissement à chaque usage : un verrou court évite deux
 * renouvellements simultanés, qui casseraient la chaîne.
 */

const db = () => getFirestore(appAdmin());
const ref = (artisanId: string) => db().doc(chemins.plateformeFacturation(artisanId));
export const RETOUR_SUPERPDP = `${URL_SITE}/api/pro/superpdp/retour`;
export const COOKIE_SUPERPDP = 'superpdp_oauth';
const b64 = (b: Buffer) => b.toString('base64url');

function identifiants() {
  const id = process.env.SUPERPDP_CLIENT_ID;
  const secret = process.env.SUPERPDP_CLIENT_SECRET;
  // Clé explicite exigée hors émulateur : jamais la clé de développement pour de vrais jetons.
  const cle =
    process.env.IBAN_CLE_CHIFFREMENT || process.env.FIRESTORE_EMULATOR_HOST
      ? cleChiffrementIban()
      : undefined;
  return id && secret && cle ? { id, secret, cle } : null;
}

/** La plateforme est configurée (identifiants de l'application et clé de chiffrement). */
export const plateformeDisponible = () => identifiants() !== null;

export class ErreurPlateforme extends Error {
  constructor(
    message: string,
    readonly reconnecter = false,
  ) {
    super(message);
  }
}

// ----- Connexion -----

/** URL d'autorisation et valeur du cookie (état + vérificateur PKCE), 10 minutes. */
export function debutConnexion(artisanId: string, siren: string) {
  const c = identifiants();
  if (!c) throw new ErreurPlateforme('La plateforme n’est pas encore configurée.');
  const etat = b64(randomBytes(24));
  const verificateur = b64(randomBytes(32));
  const p = new URLSearchParams({
    response_type: 'code',
    client_id: c.id,
    redirect_uri: RETOUR_SUPERPDP,
    state: etat,
    code_challenge: b64(createHash('sha256').update(verificateur).digest()),
    code_challenge_method: 'S256',
    ...(/^\d{9}$/.test(siren)
      ? { superpdp_company_number: siren, superpdp_company_number_scheme: 'fr_siren' }
      : {}),
  });
  return {
    url: `${API_SUPERPDP}/oauth2/authorize?${p}`,
    cookie: `${etat}.${verificateur}.${artisanId}`,
  };
}

interface Jetons {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
}

/** Point de jeton : authentification HTTP Basic, puis dans le corps si le serveur la refuse. */
async function demanderJetons(parametres: Record<string, string>) {
  const c = identifiants();
  if (!c) throw new ErreurPlateforme('La plateforme n’est pas encore configurée.');
  const envoyer = (basic: boolean) =>
    fetch(`${API_SUPERPDP}/oauth2/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        ...(basic
          ? {
              Authorization: `Basic ${Buffer.from(`${encodeURIComponent(c.id)}:${encodeURIComponent(c.secret)}`).toString('base64')}`,
            }
          : {}),
      },
      body: new URLSearchParams(
        basic ? parametres : { ...parametres, client_id: c.id, client_secret: c.secret },
      ),
      signal: AbortSignal.timeout(15_000),
    });
  let r = await envoyer(true);
  if (r.status === 401) r = await envoyer(false);
  const corps = (await r.json().catch(() => ({}))) as Partial<Jetons> & { error?: string };
  if (!r.ok || !corps.access_token)
    return { ok: false as const, erreur: corps.error ?? `http_${r.status}` };
  return { ok: true as const, jetons: corps as Jetons };
}

const donneesJetons = (j: Jetons, cle: Buffer, ancienRefresh?: string) => ({
  accessChiffre: chiffrer(j.access_token, cle),
  accessExpireLe: Timestamp.fromMillis(Date.now() + (j.expires_in ?? 1800) * 1000),
  ...(j.refresh_token || ancienRefresh
    ? { refreshChiffre: chiffrer(j.refresh_token ?? ancienRefresh!, cle) }
    : {}),
});

/** Retour de Super PDP : code échangé, entreprise lue, jetons chiffrés enregistrés. */
export async function terminerConnexion(
  artisanId: string,
  uid: string,
  code: string,
  verificateur: string,
): Promise<void> {
  const c = identifiants()!;
  const r = await demanderJetons({
    grant_type: 'authorization_code',
    code,
    redirect_uri: RETOUR_SUPERPDP,
    code_verifier: verificateur,
  });
  if (!r.ok) throw new ErreurPlateforme('La connexion à Super PDP a échoué. Réessayez.');
  const moi = await fetch(`${API_SUPERPDP}/v1.beta/companies/me`, {
    headers: { Authorization: `Bearer ${r.jetons.access_token}` },
    signal: AbortSignal.timeout(15_000),
  });
  const e = (await moi.json().catch(() => ({}))) as DocumentData;
  // L'entreprise reliée doit être celle des paramètres de facturation (même SIREN).
  const siret = (await db().doc(chemins.parametresFacturation(artisanId)).get()).get('siret');
  const siren = String(siret ?? '')
    .replace(/\D/g, '')
    .slice(0, 9);
  // Bac à sable de Super PDP : entreprises fictives (aucune facture réelle), SIREN non comparé.
  const bacASable = e.env === 'sandbox';
  if (!moi.ok || (!bacASable && (!siren || String(e.number ?? '') !== siren))) {
    await revoquer(r.jetons.refresh_token ?? r.jetons.access_token);
    throw new ErreurPlateforme('Ce compte Super PDP n’est pas celui de votre entreprise.');
  }
  await revoquerActuel(artisanId);
  await ref(artisanId).set({
    fournisseur: 'superpdp',
    ...donneesJetons(r.jetons, c.cle),
    entreprise: {
      id: e.id ?? null,
      nom: e.formal_name ?? '',
      numero: e.number ?? '',
      env: e.env ?? '',
    },
    aReconnecter: false,
    connecteLe: FieldValue.serverTimestamp(),
    connectePar: uid,
  });
}

/**
 * Rappel à afficher (bandeau, tableau de bord) : plateforme configurée, membre qui facture,
 * compte pas encore relié ou à reconnecter. `null` : rien à afficher.
 */
export async function rappelPlateforme(
  artisanId: string,
  facturer: boolean,
): Promise<{ aReconnecter: boolean } | null> {
  if (!facturer || !plateformeDisponible()) return null;
  const c = await etatConnexion(artisanId);
  if (c && !c.aReconnecter) return null;
  return { aReconnecter: Boolean(c?.aReconnecter) };
}

export interface EtatConnexion {
  nom: string;
  numero: string;
  bacASable: boolean;
  aReconnecter: boolean;
  connecteLe?: number;
}

export async function etatConnexion(artisanId: string): Promise<EtatConnexion | null> {
  const d = (await ref(artisanId).get()).data();
  if (!d) return null;
  return {
    nom: d.entreprise?.nom ?? '',
    numero: d.entreprise?.numero ?? '',
    bacASable: d.entreprise?.env === 'sandbox',
    aReconnecter: Boolean(d.aReconnecter),
    ...(d.connecteLe instanceof Timestamp ? { connecteLe: d.connecteLe.toMillis() } : {}),
  };
}

async function revoquer(jeton: string): Promise<void> {
  const c = identifiants();
  if (!c) return;
  await fetch(`${API_SUPERPDP}/oauth2/revoke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token: jeton, client_id: c.id, client_secret: c.secret }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => undefined);
}

async function revoquerActuel(artisanId: string): Promise<void> {
  const c = identifiants();
  const d = (await ref(artisanId).get()).data();
  const refresh = c && d?.refreshChiffre ? dechiffrer(d.refreshChiffre, c.cle) : null;
  if (refresh) await revoquer(refresh);
}

/** Déconnexion : jeton révoqué chez Super PDP (au mieux), puis supprimé. */
export async function deconnecter(artisanId: string): Promise<void> {
  await revoquerActuel(artisanId);
  await ref(artisanId).delete();
}

// ----- Jeton d'accès (verrou de renouvellement) -----

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function jetonAcces(artisanId: string, forcer = false): Promise<string> {
  const c = identifiants();
  if (!c) throw new ErreurPlateforme('La plateforme n’est pas encore configurée.');
  const r = ref(artisanId);
  for (let essai = 0; essai < 10; essai++) {
    const etape = await db().runTransaction(async (tx) => {
      const d = (await tx.get(r)).data();
      if (!d) return { quoi: 'absent' as const };
      if (d.aReconnecter) return { quoi: 'reconnecter' as const };
      const expire = (d.accessExpireLe as Timestamp | undefined)?.toMillis() ?? 0;
      if (!forcer && expire - Date.now() > 60_000 && d.accessChiffre)
        return { quoi: 'acces' as const, valeur: dechiffrer(d.accessChiffre, c.cle) };
      const verrou = (d.verrou?.jusqua as Timestamp | undefined)?.toMillis() ?? 0;
      if (verrou > Date.now()) return { quoi: 'attendre' as const };
      const nonce = b64(randomBytes(12));
      tx.update(r, { verrou: { jusqua: Timestamp.fromMillis(Date.now() + 90_000), nonce } });
      return {
        quoi: 'renouveler' as const,
        nonce,
        valeur: d.refreshChiffre ? dechiffrer(d.refreshChiffre, c.cle) : null,
      };
    });
    if (etape.quoi === 'absent') throw new ErreurPlateforme('Entreprise non reliée à Super PDP.');
    if (etape.quoi === 'reconnecter')
      throw new ErreurPlateforme('Reconnectez votre compte Super PDP.', true);
    if (etape.quoi === 'acces' && etape.valeur) return etape.valeur;
    if (etape.quoi === 'attendre') {
      await attendre(700);
      continue;
    }
    if (etape.quoi === 'renouveler') {
      forcer = false;
      // Écrit seulement si le verrou est toujours le nôtre (jamais de jetons plus récents écrasés).
      const ecrire = (donnees: Record<string, unknown>) =>
        db().runTransaction(async (tx) => {
          const d = (await tx.get(r)).data();
          if (d?.verrou?.nonce !== etape.nonce) return false;
          tx.update(r, { ...donnees, verrou: FieldValue.delete() });
          return true;
        });
      let j: Awaited<ReturnType<typeof demanderJetons>>;
      try {
        j = etape.valeur
          ? await demanderJetons({ grant_type: 'refresh_token', refresh_token: etape.valeur })
          : { ok: false as const, erreur: 'invalid_grant' };
      } catch {
        await ecrire({});
        throw new ErreurPlateforme('Super PDP ne répond pas. Réessayez dans un instant.');
      }
      if (!j.ok) {
        const perdu = j.erreur === 'invalid_grant';
        await ecrire(perdu ? { aReconnecter: true } : {});
        throw new ErreurPlateforme(
          perdu ? 'Reconnectez votre compte Super PDP.' : 'Super PDP ne répond pas.',
          perdu,
        );
      }
      await ecrire(donneesJetons(j.jetons, c.cle, etape.valeur ?? undefined));
      return j.jetons.access_token;
    }
    forcer = true;
  }
  throw new ErreurPlateforme('Super PDP ne répond pas. Réessayez dans un instant.');
}

/** Appel authentifié ; un 401 force un renouvellement puis un second essai. */
async function api(
  artisanId: string,
  chemin: string,
  init: { method?: string; body?: BodyInit; type?: string } = {},
): Promise<Response> {
  const appeler = async (forcer: boolean) =>
    fetch(`${API_SUPERPDP}/v1.beta${chemin}`, {
      method: init.method ?? 'GET',
      headers: {
        Authorization: `Bearer ${await jetonAcces(artisanId, forcer)}`,
        ...(init.type ? { 'Content-Type': init.type } : {}),
      },
      ...(init.body ? { body: init.body } : {}),
      signal: AbortSignal.timeout(30_000),
    });
  const r = await appeler(false);
  return r.status === 401 ? appeler(true) : r;
}

const messageErreur = async (r: Response) => {
  const e = (await r.json().catch(() => ({}))) as { message?: string };
  return (e.message ?? `Erreur ${r.status} de la plateforme`).slice(0, 300);
};

// ----- Factures -----

const refFacture = (artisanId: string, factureId: string) =>
  db().doc(chemins.factureClient(artisanId, factureId));

export type ResultatPlateforme =
  { ok: true; codes: string[] } | { ok: false; message: string; ignore?: boolean };

/**
 * Transmet une facture émise à Super PDP (Factur-X : PDF lisible + XML ; XML seul si la
 * conversion échoue). Entreprise non reliée : rien (ignore). Une seule transmission par facture
 * (verrou d'une minute, puis l'identifiant Super PDP enregistré sur la facture).
 */
export async function transmettreFacture(
  artisanId: string,
  factureId: string,
): Promise<ResultatPlateforme> {
  if (!plateformeDisponible() || !(await ref(artisanId).get()).exists)
    return { ok: false, message: 'Entreprise non reliée à Super PDP.', ignore: true };
  const rf = refFacture(artisanId, factureId);
  const libre = await db().runTransaction(async (tx) => {
    const p = (await tx.get(rf)).get('plateforme') as DocumentData | undefined;
    if (p?.id || p?.envoiIncertain) return false;
    if (((p?.enCoursJusqua as Timestamp | undefined)?.toMillis() ?? 0) > Date.now()) return false;
    tx.update(rf, { 'plateforme.enCoursJusqua': Timestamp.fromMillis(Date.now() + 300_000) });
    return true;
  });
  if (!libre) return { ok: false, message: 'Facture déjà transmise ou en cours.' };
  const echec = async (message: string) => {
    await rf.update({
      'plateforme.erreur': message,
      'plateforme.majLe': FieldValue.serverTimestamp(),
      'plateforme.enCoursJusqua': FieldValue.delete(),
    });
    return { ok: false as const, message };
  };
  // Passé le dépôt (ou s'il a pu partir), plus de renvoi automatique : une facture en double
  // chez l'administration serait pire qu'une transmission à vérifier.
  let peutEtreDeposee = false;
  const incertain = async () => {
    const message = 'Transmission peut-être effectuée : vérifiez dans Super PDP avant de renvoyer.';
    await rf.update({
      'plateforme.envoiIncertain': true,
      'plateforme.erreur': message,
      'plateforme.majLe': FieldValue.serverTimestamp(),
      'plateforme.enCoursJusqua': FieldValue.delete(),
    });
    return { ok: false as const, message };
  };
  try {
    const x = await factureElectronique(artisanId, factureId);
    if (!x.ok) return await echec(x.message);
    const facturx = await versFacturX(await lirePdf(x.pdfPath), x.xml);
    await jetonAcces(artisanId);
    peutEtreDeposee = true;
    const r = await api(artisanId, `/invoices?external_id=${encodeURIComponent(factureId)}`, {
      method: 'POST',
      body: facturx ? new Uint8Array(facturx) : x.xml,
      type: facturx ? 'application/pdf' : 'application/xml',
    });
    if (!r.ok && r.status < 500) return await echec(await messageErreur(r));
    if (!r.ok) return await incertain();
    const f = (await r.json()) as { id: number; events?: { status_code: string }[] };
    const codes = (f.events ?? []).map((e) => e.status_code);
    await rf.update({
      'plateforme.id': f.id,
      'plateforme.codes': codes,
      'plateforme.erreur': FieldValue.delete(),
      'plateforme.envoyeeLe': FieldValue.serverTimestamp(),
      'plateforme.majLe': FieldValue.serverTimestamp(),
      'plateforme.enCoursJusqua': FieldValue.delete(),
    });
    return { ok: true, codes };
  } catch (e) {
    if (peutEtreDeposee && !(e instanceof ErreurPlateforme)) return incertain();
    return echec(e instanceof ErreurPlateforme ? e.message : 'Super PDP ne répond pas.');
  }
}

/** Statuts reçus depuis Super PDP (liste complète, par pages). */
export async function actualiserFacture(
  artisanId: string,
  factureId: string,
): Promise<ResultatPlateforme> {
  const rf = refFacture(artisanId, factureId);
  const id = (await rf.get()).get('plateforme.id') as number | undefined;
  if (!id) return { ok: false, message: 'Facture pas encore transmise.' };
  try {
    const codes: string[] = [];
    let erreur: string | undefined;
    let apres: number | undefined;
    for (let page = 0; page < 10; page++) {
      const q = new URLSearchParams({ invoice_id: String(id), limit: '100' });
      if (apres) q.set('starting_after_id', String(apres));
      const r = await api(artisanId, `/invoice_events?${q}`);
      if (!r.ok) return { ok: false, message: await messageErreur(r) };
      const l = (await r.json()) as {
        data: { id: number; status_code: string; status_text?: string }[];
        has_after: boolean;
      };
      for (const e of l.data) {
        codes.push(e.status_code);
        if (['api:invalid', 'api:rejected', 'fr:210', 'fr:213', 'fr:501'].includes(e.status_code))
          erreur = (e.status_text ?? '').slice(0, 300) || undefined;
      }
      apres = l.data.at(-1)?.id;
      if (!l.has_after || !apres) break;
    }
    await rf.update({
      'plateforme.codes': codes,
      'plateforme.erreur': erreur ?? FieldValue.delete(),
      'plateforme.majLe': FieldValue.serverTimestamp(),
    });
    return { ok: true, codes };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof ErreurPlateforme ? e.message : 'Super PDP ne répond pas.',
    };
  }
}

/**
 * Facture soldée : statut « Encaissée » (fr:212), qui déclare le paiement à l'administration
 * (TVA exigible à l'encaissement : prestations, hors option sur les débits). Une seule fois.
 */
export async function declarerEncaissement(
  artisanId: string,
  factureId: string,
): Promise<ResultatPlateforme> {
  const rf = refFacture(artisanId, factureId);
  const x = (await rf.get()).data() as DocumentData | undefined;
  const p = x?.plateforme as DocumentData | undefined;
  if (!x || !p?.id || x.type === 'avoir' || (x.resteCentimes ?? 1) !== 0)
    return { ok: false, message: 'Rien à déclarer.', ignore: true };
  if (((p.codes ?? []) as string[]).includes('fr:212')) return { ok: true, codes: p.codes };
  const param = (await db().doc(chemins.parametresFacturation(artisanId)).get()).data() ?? {};
  const lignes = ((x.lignes ?? []) as LigneDevis[]).filter(estLigneChiffree);
  if (param.tvaSurDebits || lignes.every((l) => natureLigne(l) === 'fourniture'))
    return { ok: false, message: 'TVA sur les débits : pas de déclaration.', ignore: true };
  const paiements = (x.paiements ?? []) as { le?: Timestamp }[];
  const payeeLe = paiements.at(-1)?.le?.toDate() ?? new Date();
  // Une seule déclaration : verrou posé en transaction, date enregistrée après le succès.
  const libre = await db().runTransaction(async (tx) => {
    const q = (await tx.get(rf)).get('plateforme') as DocumentData | undefined;
    if (q?.encaissementDeclareLe) return false;
    const verrou = (q?.encaissementEnCoursJusqua as Timestamp | undefined)?.toMillis() ?? 0;
    if (verrou > Date.now()) return false;
    tx.update(rf, {
      'plateforme.encaissementEnCoursJusqua': Timestamp.fromMillis(Date.now() + 300_000),
    });
    return true;
  });
  if (!libre) return { ok: false, message: 'Encaissement déjà déclaré.', ignore: true };
  try {
    const r = await api(artisanId, '/invoice_events', {
      method: 'POST',
      type: 'application/json',
      body: JSON.stringify({
        invoice_id: p.id,
        status_code: 'fr:212',
        details: encaissementPlateforme(
          { lignes, remisePct: x.remisePct ?? 0 },
          Boolean(param.franchiseTva),
          payeeLe,
        ),
      }),
    });
    if (!r.ok) {
      const message = await messageErreur(r);
      await rf.update({
        'plateforme.erreur': message,
        'plateforme.majLe': FieldValue.serverTimestamp(),
        'plateforme.encaissementEnCoursJusqua': FieldValue.delete(),
      });
      return { ok: false, message };
    }
    await rf.update({
      'plateforme.encaissementDeclareLe': FieldValue.serverTimestamp(),
      'plateforme.encaissementEnCoursJusqua': FieldValue.delete(),
    });
    return actualiserFacture(artisanId, factureId);
  } catch (e) {
    return {
      ok: false,
      message: e instanceof ErreurPlateforme ? e.message : 'Super PDP ne répond pas.',
    };
  }
}

/** Après l'émission ou un paiement : jamais bloquant pour l'artisan (erreur notée sur la facture). */
export async function suiteFacturePlateforme(
  artisanId: string,
  factureId: string,
  quoi: 'emission' | 'paiement',
): Promise<void> {
  try {
    const r =
      quoi === 'emission'
        ? await transmettreFacture(artisanId, factureId)
        : await declarerEncaissement(artisanId, factureId);
    // Message de la plateforme jamais journalisé (il peut citer le client) : il reste sur la facture.
    if (!r.ok && !r.ignore) console.warn('plateforme', quoi, factureId, 'echec');
  } catch {
    console.warn('plateforme', quoi, factureId, 'exception');
  }
}
