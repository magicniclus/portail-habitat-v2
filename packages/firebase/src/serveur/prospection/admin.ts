import {
  CONFIG_PROSPECTION_DEFAUT,
  type ConfigProspection,
  type ConfigPublication,
} from '@ph/core/prospection';
import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins } from '../../chemins';
import { auditerAdmin } from '../admin/audit';
import { lireConfigPublication } from './publication';

const SCHEMA_VERSION = 1;

interface Services {
  db: Firestore;
  horloge: () => number;
}

export interface ReglagesProspection {
  envois: ConfigProspection;
  publication: ConfigPublication;
}

const ms = (v: unknown) => (v instanceof Timestamp ? v.toMillis() : undefined);

/** Interrupteur des envois : arrêté tant que `actif` n'est pas exactement `true` en base. */
export async function lireConfigProspection(db: Firestore): Promise<ConfigProspection> {
  const d = (await db.doc(chemins.configProspection()).get()).data() ?? {};
  const allumeLe = ms(d.allumeLe);
  const arretLe = ms((d.arretAuto as { le?: unknown } | undefined)?.le);
  const nombre = (v: unknown, defaut: number) => (typeof v === 'number' ? v : defaut);
  return {
    actif: d.actif === true,
    plafondJour: nombre(d.plafondJour, CONFIG_PROSPECTION_DEFAUT.plafondJour),
    monteeProgressive: d.monteeProgressive !== false,
    seuilRebondPct: nombre(d.seuilRebondPct, CONFIG_PROSPECTION_DEFAUT.seuilRebondPct),
    seuilPlaintePct: nombre(d.seuilPlaintePct, CONFIG_PROSPECTION_DEFAUT.seuilPlaintePct),
    ...(allumeLe !== undefined ? { allumeLe } : {}),
    ...(arretLe !== undefined
      ? {
          arretAuto: {
            le: arretLe,
            motif: (d.arretAuto as { motif: 'rebonds' | 'plaintes' }).motif,
          },
        }
      : {}),
  };
}

export async function lireReglagesProspection(db: Firestore): Promise<ReglagesProspection> {
  const [envois, publication] = await Promise.all([
    lireConfigProspection(db),
    lireConfigPublication(db),
  ]);
  return { envois, publication };
}

async function ecrire(
  s: Services,
  e: { acteurUid: string; motif: string },
  action: string,
  champs: Record<string, unknown>,
  apres: unknown,
): Promise<void> {
  const ref = s.db.doc(chemins.configProspection());
  const avant = await lireReglagesProspection(s.db);
  const date = Timestamp.fromMillis(s.horloge());
  await s.db.runTransaction(async (t) => {
    // Création : `actif: false` écrit noir sur blanc ; jamais d'allumage par fusion de champs.
    if (!(await t.get(ref)).exists) t.set(ref, { schemaVersion: SCHEMA_VERSION, actif: false });
    t.set(ref, { ...champs, updatedAt: date }, { merge: true });
    auditerAdmin(
      s.db,
      { acteurUid: e.acteurUid, action, cible: ref.path, avant, apres, motif: e.motif },
      s.horloge(),
      t,
    );
  });
}

/** Plafond des envois et rythme de mise en ligne des fiches. Ne touche jamais à l'interrupteur. */
export async function reglerProspectionAdmin(
  s: Services,
  e: {
    acteurUid: string;
    reglages: { plafondJour: number; monteeProgressive: boolean; publication: ConfigPublication };
    motif: string;
  },
): Promise<void> {
  await ecrire(s, e, 'adminReglagesProspection', e.reglages, e.reglages);
}

/** Allume les envois (propriétaire seulement : permission vérifiée par l'action). */
export async function lancerProspectionAdmin(
  s: Services,
  e: { acteurUid: string; motif: string },
): Promise<void> {
  await ecrire(
    s,
    e,
    'adminLancerProspection',
    { actif: true, allumeLe: Timestamp.fromMillis(s.horloge()), arretAuto: FieldValue.delete() },
    { actif: true },
  );
}

/** Arrêt immédiat des envois (arrêt d'urgence). La mise en ligne des fiches a son propre réglage. */
export async function arreterProspectionAdmin(
  s: Services,
  e: { acteurUid: string; motif: string },
): Promise<void> {
  await ecrire(s, e, 'adminArreterProspection', { actif: false }, { actif: false });
}
