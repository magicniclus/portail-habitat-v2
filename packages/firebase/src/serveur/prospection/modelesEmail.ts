import { controlerModeleEmail, type ModeleEmailEdite } from '@ph/core/prospection';
import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import { auditerAdmin } from '../admin/audit';

const SCHEMA_VERSION = 1;

/** Emails de la prospection que l'on peut modifier (ce sont les étapes de la séquence). */
export const MODELES_MODIFIABLES = [
  'prospection-fiche',
  'prospection-relance-1',
  'prospection-relance-2',
  'prospection-site',
  'prospection-devis',
] as const;

interface Services {
  db: Firestore;
  horloge: () => number;
}

const contenu = (d: FirebaseFirestore.DocumentData): ModeleEmailEdite => ({
  sujet: d.sujet,
  ...(d.sujetB ? { sujetB: d.sujetB } : {}),
  preheader: d.preheader,
  style: d.style,
  blocs: d.blocs,
});

/** Version modifiée d'un email, ou `null` : le modèle du code s'applique. Un contenu invalide est ignoré. */
export async function lireModeleEmailProspection(
  db: Firestore,
  nom: string,
): Promise<ModeleEmailEdite | null> {
  const d = (await db.doc(chemins.modeleEmailProspection(nom)).get()).data();
  if (!d) return null;
  const m = contenu(d);
  return controlerModeleEmail(m).ok ? m : null;
}

/** Les versions modifiées de tous les emails modifiables (nom → contenu). */
export async function lireModelesEmailProspection(
  db: Firestore,
): Promise<Record<string, ModeleEmailEdite>> {
  const snap = await db.collection(collections.modelesEmailProspection).get();
  const r: Record<string, ModeleEmailEdite> = {};
  for (const d of snap.docs) {
    const m = contenu(d.data());
    if (controlerModeleEmail(m).ok) r[d.id] = m;
  }
  return r;
}

const nomValide = (nom: string) => (MODELES_MODIFIABLES as readonly string[]).includes(nom);

export async function enregistrerModeleEmailAdmin(
  s: Services,
  e: { acteurUid: string; nom: string; contenu: ModeleEmailEdite; motif: string },
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!nomValide(e.nom)) return { ok: false, message: 'Email inconnu.' };
  const v = controlerModeleEmail(e.contenu);
  if (!v.ok) return v;
  const ref = s.db.doc(chemins.modeleEmailProspection(e.nom));
  await s.db.runTransaction(async (t) => {
    const avant = (await t.get(ref)).data() ?? null;
    t.set(ref, {
      schemaVersion: SCHEMA_VERSION,
      ...e.contenu,
      updatedAt: Timestamp.fromMillis(s.horloge()),
    });
    auditerAdmin(
      s.db,
      {
        acteurUid: e.acteurUid,
        action: 'adminModeleEmailProspection',
        cible: ref.path,
        avant: avant ? contenu(avant) : null,
        apres: e.contenu,
        motif: e.motif,
      },
      s.horloge(),
      t,
    );
  });
  return { ok: true };
}

/** Retour au modèle du code : la version modifiée est supprimée (l'audit garde l'ancienne). */
export async function reinitialiserModeleEmailAdmin(
  s: Services,
  e: { acteurUid: string; nom: string; motif: string },
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!nomValide(e.nom)) return { ok: false, message: 'Email inconnu.' };
  const ref = s.db.doc(chemins.modeleEmailProspection(e.nom));
  await s.db.runTransaction(async (t) => {
    const avant = (await t.get(ref)).data() ?? null;
    t.delete(ref);
    auditerAdmin(
      s.db,
      {
        acteurUid: e.acteurUid,
        action: 'adminReinitModeleEmailProspection',
        cible: ref.path,
        avant: avant ? contenu(avant) : null,
        apres: null,
        motif: e.motif,
      },
      s.horloge(),
      t,
    );
  });
  return { ok: true };
}
