import { empreinteEmail } from '../src/serveur/notifications';
import { entreeInscriptionEtape1 } from '@ph/core/schemas';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import {
  enregistrerEtape1,
  enregistrerZone,
  lireBrouillonInscription,
  reprendreInscription,
  type Notification,
} from '../src/serveur/comptes';

const T = Date.UTC(2026, 8, 28, 10);
let db: Firestore;
let auth: Auth;
let envois: Notification[];
let horloge = T;
const s = () => ({
  db,
  auth,
  horloge: () => horloge,
  notifier: async (n: Notification) => void envois.push(n),
  urlSite: 'https://portail-travaux.test',
  jeton: () => 'jeton-de-reprise-0123456789abcdef',
});

beforeAll(() => {
  db = getFirestore(appAdmin());
  auth = getAuth(appAdmin());
});
beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
  envois = [];
  horloge = T;
});

// Formulaire court (17/11/2026) : ni nom, ni téléphone, ni case à cocher.
const etape1 = entreeInscriptionEtape1.parse({
  email: 'julien@test.local',
  codePostal: '33700',
  metierPrincipal: 'couvreur',
  metiers: ['couvreur', 'zingueur'],
  intentions: ['velux'],
});

describe('inscription en plusieurs étapes (COMPTES §3.2)', () => {
  it('ONB-04 : étape 1 → brouillon + lien par email ; le lien reprend à l’étape 2', async () => {
    const { brouillonId } = await enregistrerEtape1(s(), etape1, undefined, '2026-11');
    expect(envois).toHaveLength(1);
    expect(envois[0]).toMatchObject({
      modele: 'reprise-onboarding',
      destinataire: { email: 'julien@test.local' },
    });
    expect(envois[0]!.secrets!.lien).toBe(
      'https://portail-travaux.test/pro/inscription?reprise=jeton-de-reprise-0123456789abcdef',
    );
    const brut = JSON.stringify(
      (await db.collection('brouillonsOnboarding').doc(brouillonId).get()).data(),
    );
    expect(brut).not.toContain('jeton-de-reprise');
    expect(await reprendreInscription(s(), 'jeton-de-reprise-0123456789abcdef')).toBe(brouillonId);
    const b = await lireBrouillonInscription(s(), brouillonId);
    expect(b).toMatchObject({
      etape: 2,
      metiers: ['couvreur', 'zingueur'],
      identite: { email: 'julien@test.local', codePostal: '33700' },
    });
    expect(b?.identite.nom).toBeUndefined();
    expect(b?.identite.telephone).toBeUndefined();
    // Conditions acceptées par l'envoi : version et date gardées dans le brouillon.
    const doc = (await db.collection('brouillonsOnboarding').doc(brouillonId).get()).data()!;
    expect(doc.donnees.cgv).toEqual({ version: '2026-11', le: expect.anything() });
    // Courriel de reprise sans prénom inventé.
    expect(envois[0]!.donnees).toMatchObject({ prenom: '' });
  });

  it('un prospect qui commence son inscription sort de la séquence S1', async () => {
    const ref = db.collection('prospects').doc(empreinteEmail('julien@test.local'));
    await ref.set({ etape: 'prospect' });
    await enregistrerEtape1(s(), etape1, undefined, '2026-11');
    expect((await ref.get()).get('etape')).toBe('inscription_commencee');
  });

  it('étape 2 : zone enregistrée, étape 3 ensuite ; étape 1 refaite (même email) → pas de second envoi, zone reproposée', async () => {
    const { brouillonId } = await enregistrerEtape1(s(), etape1, undefined, '2026-11');
    await enregistrerZone(s(), brouillonId, {
      ville: 'Mérignac',
      centre: { latitude: 44.84, longitude: -0.64 },
      rayonKm: 30,
    });
    expect((await lireBrouillonInscription(s(), brouillonId))?.etape).toBe(3);
    await enregistrerEtape1(s(), etape1, brouillonId, '2026-11');
    expect(envois).toHaveLength(1);
    const b = await lireBrouillonInscription(s(), brouillonId);
    expect(b?.etape).toBe(2);
    // Même code postal : la ville est reproposée d'après lui, jamais celle de l'essai précédent.
    expect(b?.zone).toBeUndefined();
  });

  it('étape 1 refaite avec un autre code postal ou un autre email : l’ancienne zone est oubliée aussi', async () => {
    const { brouillonId } = await enregistrerEtape1(s(), etape1, undefined, '2026-11');
    await enregistrerZone(s(), brouillonId, {
      ville: 'Orléans',
      centre: { latitude: 47.9, longitude: 1.9 },
      rayonKm: 30,
    });
    // Même navigateur, nouveau code postal : la ville est reproposée d'après celui-ci (pas Orléans).
    await enregistrerEtape1(s(), { ...etape1, codePostal: '69003' }, brouillonId, '2026-11');
    const b = await lireBrouillonInscription(s(), brouillonId);
    expect(b?.zone).toBeUndefined();
    expect(b?.identite.codePostal).toBe('69003');
    // Zone choisie de nouveau, puis un autre email (autre personne) : oubliée aussi.
    await enregistrerZone(s(), brouillonId, {
      ville: 'Lyon',
      centre: { latitude: 45.76, longitude: 4.84 },
      rayonKm: 30,
    });
    await enregistrerEtape1(
      s(),
      { ...etape1, codePostal: '69003', email: 'autre.personne@test.local' },
      brouillonId,
      '2026-11',
    );
    expect((await lireBrouillonInscription(s(), brouillonId))?.zone).toBeUndefined();
  });

  it('LAND-01 : la source de la landing est gardée dans le brouillon, la première l’emporte', async () => {
    const avecSource = entreeInscriptionEtape1.parse({
      ...etape1,
      acquisition: { source: 'site-internet-artisan', utm_source: 'google', utm_campaign: 'site' },
    });
    const { brouillonId } = await enregistrerEtape1(s(), avecSource, undefined, '2026-11');
    horloge = T + 60_000;
    await enregistrerEtape1(
      s(),
      { ...avecSource, acquisition: { source: 'logiciel-devis-facture' } },
      brouillonId,
      '2026-11',
    );
    expect((await lireBrouillonInscription(s(), brouillonId))?.acquisition).toEqual({
      source: 'site-internet-artisan',
      utm_source: 'google',
      utm_campaign: 'site',
      landingAt: T,
    });
  });

  it('après 30 jours : brouillon et lien expirés', async () => {
    const { brouillonId } = await enregistrerEtape1(s(), etape1, undefined, '2026-11');
    horloge = T + 31 * 86_400_000;
    expect(await lireBrouillonInscription(s(), brouillonId)).toBeNull();
    expect(await reprendreInscription(s(), 'jeton-de-reprise-0123456789abcdef')).toBeNull();
  });
});
