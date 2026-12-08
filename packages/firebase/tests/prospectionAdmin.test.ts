import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { chemins, collections } from '../src/chemins';
import {
  arreterProspectionAdmin,
  lancerProspectionAdmin,
  lireReglagesProspection,
  lireJoursProspection,
  lireTableauProspection,
  reglerProspectionAdmin,
  reglerSequenceProspectionAdmin,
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

  it('séquence : enregistrée, auditée, sans toucher à l’interrupteur', async () => {
    const etapes = [
      { modele: 'prospection-fiche', puisJours: 4 },
      { modele: 'prospection-relance-2' },
    ];
    const r = await reglerSequenceProspectionAdmin(s(), {
      acteurUid: 'a1',
      etapes,
      motif: 'Rythme resserré',
    });
    expect(r).toEqual({ ok: true });
    const lu = await lireReglagesProspection(db);
    expect(lu.envois.sequence).toEqual(etapes);
    expect(lu.envois.actif).toBe(false);
    const audit = await db.collection(collections.auditLog).get();
    expect(audit.docs.map((d) => d.get('action'))).toEqual(['adminSequenceProspection']);
  });

  it('séquence : refusée si incohérente, rien n’est écrit', async () => {
    const r = await reglerSequenceProspectionAdmin(s(), {
      acteurUid: 'a1',
      etapes: [{ modele: 'fantome' }],
      motif: 'Test',
    });
    expect(r.ok).toBe(false);
    expect((await lireReglagesProspection(db)).envois.sequence).toBeUndefined();
    expect((await db.collection(collections.auditLog).get()).size).toBe(0);
  });

  it('séquence abîmée en base : ignorée, on retombe sur celle du code', async () => {
    await db.doc(chemins.configProspection()).set({ actif: false, sequence: [{ modele: 'x' }] });
    expect((await lireReglagesProspection(db)).envois.sequence).toBeUndefined();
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

  it('rapport : jours du plus ancien au plus récent, bornés à 90, zéro quand rien n’est écrit', async () => {
    await db.doc(chemins.statsProspection('2026-12-07')).set({ envoyes: 5, ouverts: 2, clics: 1 });
    const r = await lireJoursProspection(db, 7, T);
    expect(r).toHaveLength(7);
    expect(r[0]!.jour).toBe('2026-12-02');
    expect(r.at(-1)!.jour).toBe('2026-12-08');
    expect(r[5]).toMatchObject({
      jour: '2026-12-07',
      envoyes: 5,
      ouverts: 2,
      clics: 1,
      rebonds: 0,
    });
    expect(r[0]).toMatchObject({ envoyes: 0, ouverts: 0 });
    expect(await lireJoursProspection(db, 5000, T)).toHaveLength(90);
  });

  it('tableau de bord : vide au départ, objectif compté sur les fiches validées', async () => {
    const vide = await lireTableauProspection(db, T);
    expect(vide).toMatchObject({ artisansValides: 0, importees: 0, contactables: 0, enAttente: 0 });
    expect(vide.jours).toHaveLength(14);
    expect(vide.jours[0]!.jour).toBe('2026-12-08');
    await db
      .doc(chemins.artisan('a1'))
      .set({ revendiquee: true, acquisition: { utm_source: 'facebook' } });
    await db.doc(chemins.artisan('a2')).set({ revendiquee: false });
    // Deux propositions du même artisan sur deux projets : compté une fois.
    await db.doc(chemins.proposition('p1', 'a1')).set({ artisanId: 'a1' });
    await db.doc(chemins.proposition('p2', 'a1')).set({ artisanId: 'a1' });
    await db.doc(chemins.statsProspection('total')).set({
      importees: 12,
      parDepartement: { '33': { importees: 12, contactees: 3 } },
    });
    await db.doc(chemins.statsProspection('2026-12-07')).set({ envoyes: 5, ouverts: 2 });
    const recent = new Date(T - 86_400_000);
    await db
      .collection(collections.demandes)
      .add({ createdAt: recent, adresseChantier: { codePostal: '33000' } });
    await db
      .collection(collections.demandes)
      .add({ createdAt: new Date(T - 200 * 86_400_000), adresseChantier: { codePostal: '33000' } });
    await db.collection(collections.projets).add({ createdAt: recent, codePostal: '33200' });
    await db.collection(collections.projets).add({ createdAt: recent, codePostal: '64000' });
    const t = await lireTableauProspection(db, T);
    expect(t).toMatchObject({ artisansValides: 1, ayantRepondu: 1, viaFacebook: 1, importees: 12 });
    expect(t.parDepartement['33']).toEqual({ importees: 12, contactees: 3 });
    expect(t.besoinsParDepartement).toEqual({ '33': 2, '64': 1 });
    expect(t.jours[1]).toMatchObject({ jour: '2026-12-07', envoyes: 5, ouverts: 2, rebonds: 0 });
  });
});
