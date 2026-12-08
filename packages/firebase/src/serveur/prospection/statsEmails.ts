import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins } from '../../chemins';

/** Compteurs cumulés d'un email de la séquence : partis, puis retours du fournisseur. */
export type ChampStatEmail = 'envoyes' | 'delivres' | 'ouverts' | 'clics' | 'rebonds' | 'plaintes';
export type StatsEmail = Partial<Record<ChampStatEmail, number>>;

/** `prospectionStats/total.parModele.{modele}.{champ}` : aucune donnée personnelle. */
export async function compterEmailParModele(
  db: Firestore,
  modele: string | undefined,
  champ: ChampStatEmail,
  maintenant: number,
  /** Test A/B de l'objet : les destinataires de l'objet B sont aussi comptés sous « modèle:B ». */
  variante?: 'A' | 'B',
): Promise<void> {
  if (!modele) return;
  await db.doc(chemins.statsProspection('total')).set(
    {
      schemaVersion: 1,
      parModele: {
        [modele]: { [champ]: FieldValue.increment(1) },
        ...(variante === 'B' ? { [`${modele}:B`]: { [champ]: FieldValue.increment(1) } } : {}),
      },
      updatedAt: Timestamp.fromMillis(maintenant),
    },
    { merge: true },
  );
}

/** Lecture : nom du modèle → compteurs. */
export async function lireStatsParModele(db: Firestore): Promise<Record<string, StatsEmail>> {
  const d = (await db.doc(chemins.statsProspection('total')).get()).data();
  return (d?.parModele as Record<string, StatsEmail> | undefined) ?? {};
}
