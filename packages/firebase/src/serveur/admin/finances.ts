import { FORMULES_PAYANTES, type FormulePayante } from '@ph/core/paiements';
import { bornesMois, mrrCentimes, prixPack, type PieceComptable } from '@ph/core/admin';
import { tvaDe } from '@ph/core/facturation';
import { AggregateField, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import { auditerAdmin } from './audit';

/** Back-office › Finances (ADMIN §2.8, maquette « Admin Finances »). */

export interface FinancesAdmin {
  mrr: number;
  /** Abonnés actifs par formule (PAIEMENTS §6). */
  abonnes: Record<FormulePayante, number>;
  /** `null` si le total n'a pas pu être calculé (index en cours de création…). */
  appelsOffres30j: { ht: number; deblocages: number } | null;
  factures: {
    id: string;
    numero: string;
    client: string;
    ht: number;
    ttc: number;
    statut: string;
    le: number;
  }[];
  remboursements: { id: string; client: string; motif: string; en: string; le: number }[];
  codesPromo: {
    code: string;
    pourcentage: number;
    produits: string[];
    utilisations: number;
    max: number | null;
    actif: boolean;
    source: string;
    duree: 'once' | 'repeating' | 'forever';
    dureeMois: number | null;
    /** Fin de validité en ms, `null` sans date de fin. */
    expireLe: number | null;
  }[];
}

const ms = (t: unknown) => (t as Timestamp | undefined)?.toMillis() ?? 0;
const ACTIFS = ['active', 'trialing', 'past_due'];

async function nomsArtisans(db: Firestore, ids: string[]): Promise<Map<string, string>> {
  const uniques = [...new Set(ids)];
  if (!uniques.length) return new Map();
  const docs = await db.getAll(...uniques.map((id) => db.doc(chemins.artisan(id))));
  return new Map(docs.map((d) => [d.id, (d.get('nomCommercial') as string | undefined) ?? d.id]));
}

export async function lireFinancesAdmin(db: Firestore, maintenant: number): Promise<FinancesAdmin> {
  const depuis = Timestamp.fromMillis(maintenant - 30 * 86_400_000);
  const achats = db.collection(collections.achatsLeads).where('createdAt', '>=', depuis);
  const [abos, ao, factures, remb, promos] = await Promise.all([
    db.collection(collections.abonnements).where('statut', 'in', ACTIFS).get(),
    // Un total indisponible (index en cours de création…) n'empêche pas la page de s'afficher.
    achats
      .aggregate({ ht: AggregateField.sum('prixHtCentimes'), n: AggregateField.count() })
      .get()
      .then((r) => ({ ht: r.data().ht ?? 0, deblocages: r.data().n }))
      .catch((err: unknown) => {
        console.warn('finances admin : total des appels d’offres indisponible', err);
        return null;
      }),
    db.collection(collections.factures).orderBy('createdAt', 'desc').limit(30).get(),
    db
      .collection(collections.remboursementsLeads)
      .where('statut', '==', 'accepte')
      .orderBy('decisionLe', 'desc')
      .limit(20)
      .get(),
    // Codes du back-office d'abord (ceux qu'on gère), puis des codes personnels de la conversion.
    Promise.all([
      db.collection(collections.codesPromo).where('source', '==', 'admin').limit(100).get(),
      db.collection(collections.codesPromo).limit(50).get(),
    ]).then(([a, b]) => [...a.docs, ...b.docs.filter((d) => d.get('source') !== 'admin')]),
  ]);
  const lignes = abos.docs.map((a) => ({
    produit: a.get('produit') as string,
    statut: a.get('statut') as string,
    sieges: (a.get('sieges') as number | undefined) ?? 0,
  }));
  const compte = (produit: string) => lignes.filter((l) => l.produit === produit).length;
  const noms = await nomsArtisans(db, [
    ...factures.docs.map((f) => f.get('artisanId') as string),
    ...remb.docs.map((r) => r.get('artisanId') as string),
  ]);
  return {
    mrr: mrrCentimes(lignes),
    abonnes: Object.fromEntries(FORMULES_PAYANTES.map((f) => [f, compte(f)])) as Record<
      FormulePayante,
      number
    >,
    appelsOffres30j: ao,
    factures: factures.docs.map((f) => ({
      id: f.id,
      numero: f.get('numero') as string,
      client: noms.get(f.get('artisanId') as string) ?? '',
      ht: f.get('montantHtCentimes') as number,
      ttc: f.get('montantTtcCentimes') as number,
      statut: f.get('statut') as string,
      le: ms(f.get('createdAt')),
    })),
    remboursements: remb.docs.map((r) => ({
      id: r.id,
      client: noms.get(r.get('artisanId') as string) ?? '',
      motif: (r.get('motifDecision') as string | undefined) ?? '',
      en: (r.get('rembourseEn') as string | undefined) ?? '',
      le: ms(r.get('decisionLe')),
    })),
    codesPromo: promos.map((p) => ({
      code: p.id,
      pourcentage: p.get('pourcentage') as number,
      produits: (p.get('produits') as string[] | undefined) ?? [],
      utilisations: (p.get('utilisations') as number | undefined) ?? 0,
      max: (p.get('maxUtilisations') as number | undefined) ?? null,
      actif: p.get('actif') === true,
      source: (p.get('source') as string | undefined) ?? 'admin',
      duree: (p.get('duree') as 'once' | 'repeating' | 'forever' | undefined) ?? 'once',
      dureeMois: (p.get('dureeMois') as number | undefined) ?? null,
      expireLe: ms(p.get('expireLe')) || null,
    })),
  };
}

/**
 * Pièces d'un mois (`adminExportFinances`) : factures payées, déblocages payés par carte, packs
 * de crédits (prix du catalogue D29). L'export est journalisé.
 */
export async function piecesDuMois(
  db: Firestore,
  e: { mois: string; acteurUid: string; maintenant: number },
): Promise<PieceComptable[]> {
  const [debut, fin] = bornesMois(e.mois).map((x) => Timestamp.fromMillis(x)) as [
    Timestamp,
    Timestamp,
  ];
  const [factures, achats, packs] = await Promise.all([
    db
      .collection(collections.factures)
      .where('statut', '==', 'paid')
      .where('payeeLe', '>=', debut)
      .where('payeeLe', '<', fin)
      .get(),
    db
      .collection(collections.achatsLeads)
      .where('createdAt', '>=', debut)
      .where('createdAt', '<', fin)
      .get(),
    db
      .collectionGroup('mouvements')
      .where('type', '==', 'achat_pack')
      .where('createdAt', '>=', debut)
      .where('createdAt', '<', fin)
      .get(),
  ]);
  const cartes = achats.docs.filter(
    (a) => a.get('moyen') === 'carte' && (a.get('prixHtCentimes') as number) > 0,
  );
  const artisanDePack = (p: FirebaseFirestore.QueryDocumentSnapshot) => p.ref.parent.parent!.id;
  const noms = await nomsArtisans(db, [
    ...factures.docs.map((f) => f.get('artisanId') as string),
    ...cartes.map((a) => a.get('artisanId') as string),
    ...packs.docs.map(artisanDePack),
  ]);
  const pieces: PieceComptable[] = [
    ...factures.docs.map((f) => ({
      le: ms(f.get('payeeLe')),
      piece: f.get('numero') as string,
      client: noms.get(f.get('artisanId') as string) ?? '',
      ht: f.get('montantHtCentimes') as number,
      tva: f.get('tvaCentimes') as number,
      ttc: f.get('montantTtcCentimes') as number,
      moyen: 'carte (abonnement)',
    })),
    ...cartes.map((a) => {
      const ht = a.get('prixHtCentimes') as number;
      const tva = a.get('tvaCentimes') as number;
      return {
        le: ms(a.get('createdAt')),
        piece: (a.get('stripeInvoiceId') as string | undefined) ?? `AL-${a.id}`,
        client: noms.get(a.get('artisanId') as string) ?? '',
        ht,
        tva,
        ttc: ht + tva,
        moyen: 'carte (appel d’offres)',
      };
    }),
    ...packs.docs.flatMap((p) => {
      const ht = prixPack(p.get('credits') as number);
      if (ht === null) return [];
      return [
        {
          le: ms(p.get('createdAt')),
          piece: `PK-${(p.get('refId') as string | undefined) ?? p.id}`,
          client: noms.get(artisanDePack(p)) ?? '',
          ht,
          tva: tvaDe(ht),
          ttc: ht + tvaDe(ht),
          moyen: 'carte (pack de crédits)',
        },
      ];
    }),
  ];
  await auditerAdmin(
    db,
    {
      acteurUid: e.acteurUid,
      action: 'adminExportFinances',
      cible: `finances/${e.mois}`,
      apres: { pieces: pieces.length },
    },
    e.maintenant,
  );
  return pieces;
}
