import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { chemins, collections } from '../src/chemins';
import {
  arreterProspectionAdmin,
  lancerProspectionAdmin,
  lireReglagesProspection,
  reglerProspectionAdmin,
} from '../src/serveur/prospection';

/** Réglages de la prospection dans l'admin : livrée éteinte, allumage et arrêt tracés. */
let db: Firestore;
const T = Date.UTC(2026, 11, 8, 9);
const s = () => ({ db, horloge: () => T });
const REGLAGES = {
  plafondJour: 500,
  monteeProgressive: true,
  publication: { actif: true, parJour: 300, departements: ['33', '2A'], indexerJusqua: 2 },
};

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
});

describe('réglages de la prospection (admin)', () => {
  it('sans aucun réglage enregistré : envois arrêtés, mise en ligne fermée', async () => {
    const r = await lireReglagesProspection(db);
    expect(r.envois.actif).toBe(false);
    expect(r.publication.actif).toBe(false);
  });

  it('enregistrer les réglages n’allume jamais les envois', async () => {
    await reglerProspectionAdmin(s(), {
      acteurUid: 'a1',
      reglages: REGLAGES,
      motif: 'Ouverture 33',
    });
    const r = await lireReglagesProspection(db);
    expect(r.envois).toMatchObject({ actif: false, plafondJour: 500 });
    expect(r.publication).toEqual(REGLAGES.publication);
    const audit = await db.collection(collections.auditLog).get();
    expect(audit.docs.map((d) => d.get('action'))).toEqual(['adminReglagesProspection']);
  });

  it('enregistrer les réglages laisse les envois allumés s’ils l’étaient', async () => {
    await lancerProspectionAdmin(s(), { acteurUid: 'proprio', motif: 'Lancement validé' });
    await reglerProspectionAdmin(s(), { acteurUid: 'a1', reglages: REGLAGES, motif: 'Plafond' });
    expect((await lireReglagesProspection(db)).envois.actif).toBe(true);
  });

  it('lancer : allume, date le départ de la montée progressive, efface l’arrêt automatique', async () => {
    await db.doc(chemins.configProspection()).set({
      actif: false,
      arretAuto: { le: new Date(T - 1000), motif: 'rebonds' },
    });
    await lancerProspectionAdmin(s(), { acteurUid: 'proprio', motif: 'Lancement validé' });
    const r = await lireReglagesProspection(db);
    expect(r.envois).toMatchObject({ actif: true, allumeLe: T });
    expect(r.envois.arretAuto).toBeUndefined();
    const audit = await db.collection(collections.auditLog).get();
    expect(audit.docs[0]!.get('action')).toBe('adminLancerProspection');
  });

  it('arrêter : éteint tout de suite, sans toucher à la mise en ligne des fiches', async () => {
    await reglerProspectionAdmin(s(), {
      acteurUid: 'a1',
      reglages: REGLAGES,
      motif: 'Ouverture 33',
    });
    await lancerProspectionAdmin(s(), { acteurUid: 'proprio', motif: 'Lancement validé' });
    await arreterProspectionAdmin(s(), { acteurUid: 'a2', motif: 'Trop de rebonds' });
    const r = await lireReglagesProspection(db);
    expect(r.envois.actif).toBe(false);
    expect(r.publication.actif).toBe(true);
  });
});
