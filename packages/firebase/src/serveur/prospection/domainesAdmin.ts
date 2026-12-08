import {
  etatDomaine,
  plafondDomaine,
  type DomaineEnvoi,
  type EtatDomaine,
} from '@ph/core/prospection';
import type { Firestore } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import { auditerAdmin } from '../admin/audit';
import {
  ajouterDomaineEnvoi,
  demarrerDomaineEnvoi,
  enregistrerVerificationDns,
  reglerDomaineEnvoi,
} from './domaines';

/**
 * Back-office › Prospection › Domaines d'envoi : chaque écriture est auditée (acteur, motif,
 * cible). Les permissions sont vérifiées par les actions web, pas ici.
 */
interface Services {
  db: Firestore;
  horloge: () => number;
}

const cible = (id: string) => chemins.domaineEnvoi(id);

export async function ajouterDomaineAdmin(
  s: Services,
  e: {
    acteurUid: string;
    domaine: { id: string; domaine: string; de: string };
    plafondJour: number;
    motif: string;
  },
): Promise<'ajoute' | 'existe'> {
  const r = await ajouterDomaineEnvoi(s.db, e.domaine, e.plafondJour, s.horloge());
  if (r === 'ajoute') {
    await auditerAdmin(
      s.db,
      {
        acteurUid: e.acteurUid,
        action: 'adminAjouterDomaineEnvoi',
        cible: cible(e.domaine.id),
        apres: { domaine: e.domaine.domaine, plafondJour: e.plafondJour },
        motif: e.motif,
      },
      s.horloge(),
    );
  }
  return r;
}

/** Enregistre ce que le DNS a répondu (SPF, DKIM, DMARC) pour ce domaine. */
export async function verifierDomaineAdmin(
  s: Services,
  e: { acteurUid: string; id: string; verifie: DomaineEnvoi['verifie']; motif?: string },
): Promise<void> {
  await enregistrerVerificationDns(s.db, e.id, e.verifie, s.horloge());
  await auditerAdmin(
    s.db,
    {
      acteurUid: e.acteurUid,
      action: 'adminVerifierDomaineEnvoi',
      cible: cible(e.id),
      apres: e.verifie,
      ...(e.motif ? { motif: e.motif } : {}),
    },
    s.horloge(),
  );
}

/** Démarre la mise en réputation (propriétaire) : audité seulement si elle démarre vraiment. */
export async function demarrerDomaineAdmin(
  s: Services,
  e: { acteurUid: string; id: string; motif: string },
): Promise<'demarre' | 'deja' | 'non_verifie' | 'absent'> {
  const r = await demarrerDomaineEnvoi(s.db, e.id, s.horloge());
  if (r === 'demarre') {
    await auditerAdmin(
      s.db,
      {
        acteurUid: e.acteurUid,
        action: 'adminDemarrerDomaineEnvoi',
        cible: cible(e.id),
        apres: { demarreLe: s.horloge() },
        motif: e.motif,
      },
      s.horloge(),
    );
  }
  return r;
}

export async function reglerDomaineAdmin(
  s: Services,
  e: {
    acteurUid: string;
    id: string;
    reglage: { statut?: 'actif' | 'pause'; plafondJour?: number; leverPause?: boolean };
    motif: string;
  },
): Promise<void> {
  await reglerDomaineEnvoi(s.db, e.id, e.reglage, s.horloge());
  await auditerAdmin(
    s.db,
    {
      acteurUid: e.acteurUid,
      action: 'adminReglerDomaineEnvoi',
      cible: cible(e.id),
      apres: e.reglage,
      motif: e.motif,
    },
    s.horloge(),
  );
}

export interface LigneDomaine {
  domaine: DomaineEnvoi;
  etat: EtatDomaine;
  /** Envois permis aujourd'hui à ce domaine (montée en réputation comprise). */
  plafondAujourdHui: number;
  envoyesAujourdHui: number;
  envoyes7j: number;
  rebonds7j: number;
  plaintes7j: number;
}

const JOUR_MS = 86_400_000;
const jourDe = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Les domaines d'envoi avec leur état et leurs compteurs, pour l'écran d'administration. */
export async function lireTableauDomaines(
  db: Firestore,
  maintenant: number,
): Promise<LigneDomaine[]> {
  const s = await db.collection(collections.domainesEnvoi).get();
  const depuisLe = jourDe(maintenant - 6 * JOUR_MS);
  return s.docs
    .map((doc): LigneDomaine => {
      const v = doc.data() as Omit<DomaineEnvoi, 'id'> & {
        jours?: Record<string, { envoyes?: number; rebonds?: number; plaintes?: number }>;
      };
      const domaine: DomaineEnvoi = {
        id: doc.id,
        domaine: v.domaine,
        de: v.de,
        statut: v.statut,
        plafondJour: v.plafondJour,
        verifie: v.verifie,
        ...(v.demarreLe !== undefined ? { demarreLe: v.demarreLe } : {}),
        ...(v.pauseAuto ? { pauseAuto: v.pauseAuto } : {}),
      };
      const l: LigneDomaine = {
        domaine,
        etat: etatDomaine(domaine, maintenant),
        plafondAujourdHui: plafondDomaine(domaine, maintenant),
        envoyesAujourdHui: v.jours?.[jourDe(maintenant)]?.envoyes ?? 0,
        envoyes7j: 0,
        rebonds7j: 0,
        plaintes7j: 0,
      };
      for (const [jour, c] of Object.entries(v.jours ?? {})) {
        if (jour < depuisLe) continue;
        l.envoyes7j += c.envoyes ?? 0;
        l.rebonds7j += c.rebonds ?? 0;
        l.plaintes7j += c.plaintes ?? 0;
      }
      return l;
    })
    .sort((a, b) => a.domaine.id.localeCompare(b.domaine.id));
}
