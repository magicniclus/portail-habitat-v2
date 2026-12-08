import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import {
  compterEmailParModele,
  lireStatsParModele,
  suivreEvenementProspection,
} from '../src/serveur/prospection';

/** Statistiques par email de la séquence : cumulées, une seule fois par retour. */
let db: Firestore;
const T = Date.UTC(2027, 0, 11, 9);
const ENVOI = { refObjet: 'entreprisesProspect/55210055400013', dejaCompte: false };

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
});

describe('statistiques par email', () => {
  it('rien de compté au départ', async () => {
    expect(await lireStatsParModele(db)).toEqual({});
  });

  it('compte les envois et les retours séparément pour chaque email', async () => {
    await compterEmailParModele(db, 'prospection-fiche', 'envoyes', T);
    await compterEmailParModele(db, 'prospection-fiche', 'envoyes', T);
    await compterEmailParModele(db, 'prospection-site', 'envoyes', T);
    await suivreEvenementProspection(db, { ...ENVOI, modele: 'prospection-fiche' }, 'ouvert', T);
    await suivreEvenementProspection(db, { ...ENVOI, modele: 'prospection-fiche' }, 'clic', T);
    expect(await lireStatsParModele(db)).toEqual({
      'prospection-fiche': { envoyes: 2, ouverts: 1, clics: 1 },
      'prospection-site': { envoyes: 1 },
    });
  });

  it('un retour déjà compté ne l’est pas deux fois', async () => {
    const e = { ...ENVOI, modele: 'prospection-fiche' };
    await suivreEvenementProspection(db, e, 'ouvert', T);
    await suivreEvenementProspection(db, { ...e, dejaCompte: true }, 'ouvert', T);
    expect((await lireStatsParModele(db))['prospection-fiche']).toEqual({ ouverts: 1 });
  });

  it('sans modèle connu : rien n’est compté par email', async () => {
    await compterEmailParModele(db, undefined, 'envoyes', T);
    await suivreEvenementProspection(db, ENVOI, 'ouvert', T);
    expect(await lireStatsParModele(db)).toEqual({});
  });
});
