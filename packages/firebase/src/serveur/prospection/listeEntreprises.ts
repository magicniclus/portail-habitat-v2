import { etatEntreprise, type EtatEntreprise } from '@ph/core/prospection';
import { FieldPath, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { collections } from '../../chemins';

export interface LigneEntreprise {
  siret: string;
  nom: string;
  commune: string;
  departement: string;
  metier: string;
  etat: EtatEntreprise;
  /** Étape de la séquence atteinte (0 = pas encore contactée). */
  etape: number;
  /** Prochain email prévu (ms) ; absent si rien n'est dû. */
  prochainLe?: number;
  rge: boolean;
}

const PAGE = 400;
const PAGES_MAX = 10;
/** Avant 2020 : rang d'attente, pas une échéance. */
const DEBUT_ECHEANCES = Date.UTC(2020, 0, 1);

/**
 * Liste des entreprises de la prospection, par pages de `limite`. Le département filtre en base ;
 * le métier et l'état filtrent à la lecture (10 pages de 400 au plus par appel). Ni adresse email
 * ni téléphone : l'écran n'en a pas besoin.
 */
export async function listerEntreprisesProspect(
  db: Firestore,
  f: {
    departement?: string;
    metier?: string;
    etat?: EtatEntreprise;
    apres?: string;
    limite?: number;
  },
): Promise<{ lignes: LigneEntreprise[]; suivant: string | null }> {
  const limite = Math.max(1, Math.min(100, f.limite ?? 50));
  let base = db.collection(collections.entreprisesProspect).orderBy(FieldPath.documentId());
  if (f.departement)
    base = db
      .collection(collections.entreprisesProspect)
      .where('departement', '==', f.departement)
      .orderBy(FieldPath.documentId());
  let curseur = f.apres;
  const lignes: LigneEntreprise[] = [];
  for (let page = 0; page < PAGES_MAX; page += 1) {
    const lu = await (curseur ? base.startAfter(curseur) : base).limit(PAGE).get();
    for (const d of lu.docs) {
      curseur = d.id;
      const metiers = (d.get('metiers') as string[] | undefined) ?? [];
      if (f.metier && !metiers.includes(f.metier)) continue;
      const a = d.get('aContacterLe');
      const aMs = a instanceof Timestamp ? a.toMillis() : undefined;
      const etat = etatEntreprise({
        artisanId: d.get('artisanId'),
        retrait: d.get('retrait'),
        contact: d.get('contact'),
        sequence: d.get('sequence'),
        aContacterLe: aMs,
      });
      if (f.etat && etat !== f.etat) continue;
      lignes.push({
        siret: d.id,
        nom: d.get('nom') as string,
        commune: d.get('commune') as string,
        departement: d.get('departement') as string,
        metier: d.get('metierPrincipal') as string,
        etat,
        etape: (d.get('sequence.etape') as number | undefined) ?? 0,
        ...(aMs !== undefined && aMs >= DEBUT_ECHEANCES ? { prochainLe: aMs } : {}),
        rge: Boolean(d.get('rge')),
      });
      if (lignes.length >= limite) return { lignes, suivant: curseur ?? null };
    }
    if (lu.size < PAGE) return { lignes, suivant: null };
  }
  return { lignes, suivant: curseur ?? null };
}
