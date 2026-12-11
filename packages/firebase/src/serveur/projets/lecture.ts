import type { ProjetLu } from '@ph/core/projets';
import { Timestamp, type DocumentSnapshot, type Firestore } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';

/**
 * Lectures des projets à chiffrer (D95). La page publique passe par le serveur : les règles ne
 * donnent `projets/*` qu'à l'équipe, et seule la liste blanche de `ProjetLu` en sort.
 */

export interface ProjetDoc extends ProjetLu {
  id: string;
  demandeId?: string;
  clotureLe?: Date;
  /** Entreprise qui a confié le projet (elle choisit le partenaire). */
  deposePar?: string;
  nomDeposant?: string;
  /** Brouillon : date de publication choisie. */
  datePrevue?: Date;
  /** Fiches envoyées au client / client relancé, à la main par l'équipe. */
  envoiClientLe?: Date;
  relanceClientLe?: Date;
  createdAt: Date;
}

const date = (v: unknown) => (v instanceof Timestamp ? v.toDate() : undefined);

export function versProjet(d: DocumentSnapshot): ProjetDoc {
  const g = <T>(c: string) => d.get(c) as T;
  const optionnel = <T>(c: string) => (d.get(c) as T | undefined) ?? undefined;
  return {
    id: d.id,
    numero: g<number>('numero'),
    statut: g<ProjetLu['statut']>('statut'),
    origine: g<ProjetLu['origine']>('origine'),
    titre: g<string>('titre'),
    description: g<string>('description'),
    metier: g<string>('metier'),
    metiersSecondaires: optionnel<string[]>('metiersSecondaires') ?? [],
    pointsCles: optionnel<string[]>('pointsCles') ?? [],
    ville: g<string>('ville'),
    codePostal: g<string>('codePostal'),
    geo: g<ProjetLu['geo']>('geo'),
    budgetMinCentimes: optionnel<number>('budgetMinCentimes'),
    budgetMaxCentimes: optionnel<number>('budgetMaxCentimes'),
    delai: g<ProjetLu['delai']>('delai'),
    surfaceM2: optionnel<number>('surfaceM2'),
    publieLe: date(d.get('publieLe')),
    clotureAutoLe: date(d.get('clotureAutoLe')),
    nbPropositions: optionnel<number>('nbPropositions') ?? 0,
    fichesParLot: optionnel<Record<string, number>>('fichesParLot') ?? {},
    complet: d.get('complet') === true,
    ...(d.get('demandeId') ? { demandeId: g<string>('demandeId') } : {}),
    ...(date(d.get('clotureLe')) ? { clotureLe: date(d.get('clotureLe'))! } : {}),
    ...(d.get('deposePar')
      ? { deposePar: g<string>('deposePar'), nomDeposant: optionnel<string>('nomDeposant') ?? '' }
      : {}),
    ...(date(d.get('datePrevue')) ? { datePrevue: date(d.get('datePrevue'))! } : {}),
    ...(date(d.get('envoiClient.envoyeLe'))
      ? { envoiClientLe: date(d.get('envoiClient.envoyeLe'))! }
      : {}),
    ...(date(d.get('envoiClient.relanceLe'))
      ? { relanceClientLe: date(d.get('envoiClient.relanceLe'))! }
      : {}),
    createdAt: date(d.get('createdAt')) ?? new Date(0),
  };
}

/**
 * Projets publiés (ouverts puis clôturés), du plus récent au plus ancien. Tri sur le seul numéro
 * (index automatique) puis filtre en mémoire : aucun index composé à déployer.
 */
export async function lireProjetsPublies(db: Firestore, limite = 120): Promise<ProjetDoc[]> {
  const r = await db.collection(collections.projets).orderBy('numero', 'desc').limit(300).get();
  return r.docs
    .map(versProjet)
    .filter((p) => p.statut !== 'brouillon')
    .slice(0, limite);
}

/** Projet publié par son numéro (page publique) ; `null` s'il n'existe pas ou n'est pas publié. */
export async function lireProjetPublie(db: Firestore, numero: number): Promise<ProjetDoc | null> {
  const r = await db.collection(collections.projets).where('numero', '==', numero).limit(1).get();
  const d = r.docs[0];
  if (!d) return null;
  const p = versProjet(d);
  return p.statut === 'brouillon' ? null : p;
}

/** Tous les projets (équipe), brouillons compris. */
export async function lireProjetsEquipe(db: Firestore): Promise<ProjetDoc[]> {
  const r = await db.collection(collections.projets).orderBy('numero', 'desc').limit(300).get();
  return r.docs.map(versProjet);
}

/** Nombre de réalisations (photos de chantiers) d'une entreprise : conseils de fiche (D95). */
export async function compterRealisations(db: Firestore, artisanId: string): Promise<number> {
  const r = await db.collection(chemins.realisations(artisanId)).count().get();
  return r.data().count;
}
