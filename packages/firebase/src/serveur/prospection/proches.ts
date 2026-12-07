import { plagesGeohash } from '@ph/core/geo';
import {
  ENTREPRISES_PAR_PAGE,
  RAYON_ENTREPRISES_KM,
  entreprisesProches,
  type EntreprisePubliable,
  type EntrepriseProche,
} from '@ph/core/prospection';
import type { Firestore, QueryDocumentSnapshot } from 'firebase-admin/firestore';
import { collections } from '../../chemins';

/** Lectures par zone : borne le coût d'une page, même au centre d'une grande ville. */
const PAR_ZONE = 120;

/**
 * Entreprises en ligne d'un métier autour d'un point (annuaire, pages « métier à une ville »),
 * les plus proches d'abord. Le rayon s'élargit par paliers jusqu'à 50 km : en ville, les
 * premiers kilomètres suffisent à remplir la liste et la recherche s'arrête là.
 */
export async function listerEntreprisesProches(
  db: Firestore,
  metier: string,
  centre: { latitude: number; longitude: number },
  maintenant: number,
): Promise<EntrepriseProche[]> {
  const base = db
    .collection(collections.entreprisesProspect)
    .where('metiers', 'array-contains', metier)
    .where('publication.etat', '==', 'publiee');
  const docs = new Map<string, QueryDocumentSnapshot>();
  let liste: EntrepriseProche[] = [];
  for (const rayon of [10, 25, RAYON_ENTREPRISES_KM]) {
    const lots = await Promise.all(
      plagesGeohash(centre, rayon).map(([debut, fin]) =>
        base.where('geohash', '>=', debut).where('geohash', '<', fin).limit(PAR_ZONE).get(),
      ),
    );
    for (const d of lots.flatMap((l) => l.docs)) docs.set(d.id, d);
    liste = entreprisesProches(
      [...docs.values()].map((d) => ({ ...(d.data() as EntreprisePubliable), siret: d.id })),
      centre,
      { metier, aujourdHui: new Date(maintenant).toISOString().slice(0, 10) },
    );
    if (liste.length >= ENTREPRISES_PAR_PAGE) break;
  }
  return liste;
}
