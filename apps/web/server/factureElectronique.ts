import 'server-only';
import {
  factureVersCii,
  manquesFactureElectronique,
  type DonneesFactureElectronique,
} from '@ph/core/devis';
import { appAdmin } from '@ph/firebase/admin';
import { chemins } from '@ph/firebase/chemins';
import { getFirestore, Timestamp, type DocumentData } from 'firebase-admin/firestore';
import { entreprise } from './devis';

/** API de la plateforme agréée (D62 : Super PDP) ; surchargeable pour les tests. */
export const API_SUPERPDP = process.env.SUPERPDP_API ?? 'https://api.superpdp.tech';

const date = (v: unknown) => (v instanceof Timestamp ? v.toDate() : undefined);

export type ResultatElectronique =
  | { ok: true; xml: string; numero: string; pdfPath: string }
  | { ok: false; statut: 404 | 422; message: string };

/**
 * Facture émise → XML CII EN16931 (D62). Brouillon ou PDF absent : 404 ; données manquantes
 * pour le format électronique : 422 avec la liste, à compléter dans la facture ou les Paramètres.
 */
export async function factureElectronique(
  artisanId: string,
  factureId: string,
): Promise<ResultatElectronique> {
  const db = getFirestore(appAdmin());
  const snap = await db.doc(chemins.factureClient(artisanId, factureId)).get();
  const x = snap.data() as DocumentData | undefined;
  if (!x?.numero || !x.pdfPath || !(x.emiseLe instanceof Timestamp))
    return { ok: false, statut: 404, message: 'Facture introuvable ou pas encore émise.' };
  const origine =
    x.type === 'avoir' && x.factureOrigineId
      ? (await db.doc(chemins.factureClient(artisanId, x.factureOrigineId as string)).get()).data()
      : undefined;
  const e = await entreprise(artisanId);
  const d: DonneesFactureElectronique = {
    numero: x.numero,
    type: x.type,
    emiseLe: x.emiseLe.toDate(),
    datePrestationLe: date(x.datePrestationLe),
    echeanceLe: date(x.echeanceLe),
    objet: x.objet ?? '',
    typeClient: x.typeClient === 'pro' ? 'pro' : 'particulier',
    client: x.client ?? { nom: '', adresse: '' },
    sirenClient: x.sirenClient,
    tvaIntraClient: x.tvaIntraClient,
    lignes: x.lignes ?? [],
    remisePct: x.remisePct ?? 0,
    totaux: x.totaux,
    acomptesDeduits: x.acomptesDeduits,
    factureOrigineNumero: origine?.numero,
    factureOrigineLe: date(origine?.emiseLe),
    vendeur: {
      raisonSociale: e.raisonSociale,
      siret: e.siret,
      adresseSiege: e.adresseSiege,
      tvaIntra: e.tvaIntra,
      franchiseTva: e.franchiseTva,
      tvaSurDebits: e.tvaSurDebits,
      tauxPenalitesAnnuel: x.penalites?.tauxAnnuel ?? e.tauxPenalitesAnnuel ?? 0,
      conditionsPaiement: (e as { conditionsPaiement?: string }).conditionsPaiement,
    },
    iban: 'iban' in e ? e.iban : undefined,
  };
  const manques = manquesFactureElectronique(d);
  if (manques.length)
    return {
      ok: false,
      statut: 422,
      message: `Pour le format électronique, il manque : ${manques.join(', ')}.`,
    };
  return { ok: true, xml: factureVersCii(d), numero: x.numero, pdfPath: x.pdfPath };
}

/**
 * PDF + XML → Factur-X (PDF/A-3 avec le XML embarqué), par le convertisseur public de la
 * plateforme agréée (sans compte, gratuit). `null` si le service ne répond pas.
 */
export async function versFacturX(pdf: Buffer, xml: string): Promise<Buffer | null> {
  const f = new FormData();
  f.append('pdf', new Blob([new Uint8Array(pdf)], { type: 'application/pdf' }), 'facture.pdf');
  f.append('invoice', new Blob([xml], { type: 'application/xml' }), 'facture.xml');
  try {
    const r = await fetch(`${API_SUPERPDP}/v1.beta/invoices/convert?from=cii&to=factur-x`, {
      method: 'POST',
      body: f,
      signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('pdf')) return null;
    return Buffer.from(await r.arrayBuffer());
  } catch {
    return null;
  }
}
