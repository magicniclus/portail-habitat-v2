import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import { repartition } from './rang';

const SCHEMA_VERSION = 1;
const jourDe = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/**
 * Une entreprise vient d'obtenir sa vraie fiche (`artisans/{id}`) : tous ses établissements de la
 * liste (même SIREN) y sont rattachés, sortent des plans de site et ne sont plus prospectés
 * (l'adresse `/entreprises/…` renvoie vers la vraie fiche). `validee` = fiche reprise par
 * l'artisan lui-même : elle compte dans l'objectif. Rejouable. Renvoie le nombre de fiches touchées.
 */
export async function marquerEntrepriseInscrite(
  db: Firestore,
  siren: string,
  artisanId: string,
  validee: boolean,
  maintenant: number,
): Promise<number> {
  const trouvees = await db
    .collection(collections.entreprisesProspect)
    .where('siren', '==', siren)
    .limit(50)
    .get();
  const date = Timestamp.fromMillis(maintenant);
  return db.runTransaction(async (t) => {
    const docs = await Promise.all(trouvees.docs.map((d) => t.get(d.ref)));
    const aFaire = docs.filter(
      (d) => d.exists && (d.get('artisanId') !== artisanId || (validee && !d.get('valideLe'))),
    );
    if (aFaire.length === 0) return 0;
    const dejaComptee = docs.some((d) => d.get('valideLe'));
    for (const d of aFaire) {
      const n = d.get('publication.sitemap') as number | undefined;
      t.update(d.ref, {
        artisanId,
        ...(validee ? { valideLe: date } : {}),
        'publication.indexable': false,
        'publication.sitemap': FieldValue.delete(),
        aContacterLe: FieldValue.delete(),
        updatedAt: date,
      });
      if (n !== undefined) {
        t.update(db.doc(chemins.sitemapEntreprises(n)), {
          [`urls.${d.id}`]: FieldValue.delete(),
          updatedAt: date,
        });
      }
    }
    if (validee && !dejaComptee) {
      const base = { schemaVersion: SCHEMA_VERSION, updatedAt: date };
      // Une entreprise = une validation, comptée dans le département et le métier de son siège.
      const siege = aFaire[0]!;
      t.set(
        db.doc(chemins.statsProspection('total')),
        {
          ...base,
          ...repartition('validees', [
            {
              departement: siege.get('departement'),
              metierPrincipal: siege.get('metierPrincipal'),
            },
          ]),
          // Validée après au moins un email de prospection.
          ...(docs.some((d) => d.get('sequence'))
            ? { valideesApresEmail: FieldValue.increment(1) }
            : {}),
        },
        { merge: true },
      );
      t.set(
        db.doc(chemins.statsProspection(jourDe(maintenant))),
        { ...base, validees: FieldValue.increment(1) },
        { merge: true },
      );
    }
    return aFaire.length;
  });
}
