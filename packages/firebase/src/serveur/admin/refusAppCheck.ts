import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import { chemins } from '../../chemins';

/**
 * Refus « Votre navigateur n'a pas pu être vérifié » (App Check, 15/12/2026) : un compteur par jour
 * (total, sans jeton, par action), sans aucune donnée personnelle. Le tableau de bord de l'admin
 * l'affiche pour qu'un réglage Google cassé (inscriptions et paiements bloqués) se voie tout de suite.
 */
const JOUR_MS = 86_400_000;
const jour = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export async function noterRefusAppCheck(
  db: Firestore,
  maintenant: number,
  e: { action: string; avecJeton: boolean; nombre?: number },
): Promise<void> {
  const n = e.nombre ?? 1;
  const action = e.action.replace(/[^\w-]/g, '_').slice(0, 60) || 'anonyme';
  await db.doc(chemins.compteurRefusAppCheck(jour(maintenant))).set(
    {
      total: FieldValue.increment(n),
      ...(e.avecJeton ? {} : { sansJeton: FieldValue.increment(n) }),
      actions: { [action]: FieldValue.increment(n) },
    },
    { merge: true },
  );
}

export interface RefusAppCheck {
  aujourdhui: number;
  hier: number;
  /** Aujourd'hui, sans jeton du tout (le navigateur n'a rien obtenu de Google). */
  sansJeton: number;
  /** Aujourd'hui, par action refusée. */
  actions: Record<string, number>;
}

export async function lireRefusAppCheck(db: Firestore, maintenant: number): Promise<RefusAppCheck> {
  const [a, h] = await Promise.all([
    db.doc(chemins.compteurRefusAppCheck(jour(maintenant))).get(),
    db.doc(chemins.compteurRefusAppCheck(jour(maintenant - JOUR_MS))).get(),
  ]);
  return {
    aujourdhui: (a.get('total') as number | undefined) ?? 0,
    hier: (h.get('total') as number | undefined) ?? 0,
    sansJeton: (a.get('sansJeton') as number | undefined) ?? 0,
    actions: (a.get('actions') as Record<string, number> | undefined) ?? {},
  };
}
