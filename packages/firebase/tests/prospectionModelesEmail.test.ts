import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { collections } from '../src/chemins';
import {
  enregistrerModeleEmailAdmin,
  lireModeleEmailProspection,
  lireModelesEmailProspection,
  reinitialiserModeleEmailAdmin,
} from '../src/serveur/prospection';

/** Emails de prospection modifiés dans l'admin : enregistrés, audités, jamais invalides. */
let db: Firestore;
const T = Date.UTC(2026, 11, 8, 9);
const s = () => ({ db, horloge: () => T });
const CONTENU = {
  sujet: 'La fiche de {{nom}} est en ligne',
  preheader: 'Reprenez-la ou faites-la supprimer',
  style: { accent: '#0a6650', bouton: '#0a6650' },
  blocs: [
    { type: 'titre', texte: 'Bonjour {{nom}}' },
    { type: 'bouton', texte: 'Voir ma fiche', url: '{{lien}}' },
  ],
} as const;

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
});

describe('emails de prospection modifiés', () => {
  it('rien d’enregistré : le modèle du code s’applique', async () => {
    expect(await lireModeleEmailProspection(db, 'prospection-fiche')).toBeNull();
  });

  it('enregistre, relit et audite', async () => {
    const r = await enregistrerModeleEmailAdmin(s(), {
      acteurUid: 'a1',
      nom: 'prospection-fiche',
      contenu: CONTENU as never,
      motif: 'Nouveau ton',
    });
    expect(r).toEqual({ ok: true });
    expect((await lireModeleEmailProspection(db, 'prospection-fiche'))?.sujet).toBe(CONTENU.sujet);
    expect(Object.keys(await lireModelesEmailProspection(db))).toEqual(['prospection-fiche']);
    const audit = await db.collection(collections.auditLog).get();
    expect(audit.docs.map((d) => d.get('action'))).toEqual(['adminModeleEmailProspection']);
  });

  it('refuse un contenu qui enfreint les règles, rien n’est écrit', async () => {
    const r = await enregistrerModeleEmailAdmin(s(), {
      acteurUid: 'a1',
      nom: 'prospection-fiche',
      contenu: { ...CONTENU, sujet: 'Des leads pour vous' } as never,
      motif: 'Test',
    });
    expect(r.ok).toBe(false);
    expect(await lireModeleEmailProspection(db, 'prospection-fiche')).toBeNull();
  });

  it('refuse un email qui n’existe pas', async () => {
    const r = await enregistrerModeleEmailAdmin(s(), {
      acteurUid: 'a1',
      nom: 'bienvenue-pro',
      contenu: CONTENU as never,
      motif: 'Test',
    });
    expect(r.ok).toBe(false);
  });

  it('un contenu abîmé en base est ignoré (modèle du code)', async () => {
    await db.doc('modelesEmailProspection/prospection-fiche').set({ ...CONTENU, sujet: 'lead' });
    expect(await lireModeleEmailProspection(db, 'prospection-fiche')).toBeNull();
    expect(await lireModelesEmailProspection(db)).toEqual({});
  });

  it('réinitialiser : retour au modèle du code, audité', async () => {
    await enregistrerModeleEmailAdmin(s(), {
      acteurUid: 'a1',
      nom: 'prospection-fiche',
      contenu: CONTENU as never,
      motif: 'Essai',
    });
    await reinitialiserModeleEmailAdmin(s(), {
      acteurUid: 'a1',
      nom: 'prospection-fiche',
      motif: 'Retour à l’original',
    });
    expect(await lireModeleEmailProspection(db, 'prospection-fiche')).toBeNull();
    const audit = await db.collection(collections.auditLog).get();
    expect(audit.size).toBe(2);
  });
});
