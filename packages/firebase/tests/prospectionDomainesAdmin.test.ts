import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { collections } from '../src/chemins';
import {
  ajouterDomaineAdmin,
  compterRetourDomaine,
  demarrerDomaineAdmin,
  lireTableauDomaines,
  reglerDomaineAdmin,
  reserverEnvoiDomaine,
  verifierDomaineAdmin,
} from '../src/serveur/prospection';

/** Administration des domaines d'envoi : chaque écriture est auditée, motif à l'appui. */
let db: Firestore;
const T = Date.UTC(2027, 0, 11, 8);
const J = 86_400_000;
const SEUILS = { seuilRebondPct: 3, seuilPlaintePct: 0.05 };
const s = () => ({ db, horloge: () => T });
const NOUVEAU = {
  id: 'a-exemple-fr',
  domaine: 'a.exemple.fr',
  de: 'Portail Travaux <bonjour@a.exemple.fr>',
};
const TROIS = { spf: true, dkim: true, dmarc: true };
const actions = async () =>
  (await db.collection(collections.auditLog).get()).docs.map((d) => d.get('action') as string);

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
});

describe('ajout, vérification et démarrage, avec audit', () => {
  it('ajouter un domaine : audité une fois, jamais écrasé', async () => {
    const e = { acteurUid: 'a1', domaine: NOUVEAU, plafondJour: 2000, motif: 'Premier domaine' };
    expect(await ajouterDomaineAdmin(s(), e)).toBe('ajoute');
    expect(await ajouterDomaineAdmin(s(), e)).toBe('existe');
    expect(await actions()).toEqual(['adminAjouterDomaineEnvoi']);
  });

  it('démarrer : refusé tant que le DNS n’est pas vérifié, puis autorisé, jamais deux fois', async () => {
    await ajouterDomaineAdmin(s(), {
      acteurUid: 'a1',
      domaine: NOUVEAU,
      plafondJour: 2000,
      motif: 'Premier domaine',
    });
    const d = { acteurUid: 'proprio', id: NOUVEAU.id, motif: 'DNS en place' };
    expect(await demarrerDomaineAdmin(s(), d)).toBe('non_verifie');
    await verifierDomaineAdmin(s(), { acteurUid: 'a1', id: NOUVEAU.id, verifie: TROIS });
    expect(await demarrerDomaineAdmin(s(), d)).toBe('demarre');
    expect(await demarrerDomaineAdmin(s(), d)).toBe('deja');
    expect(await actions()).toEqual(
      expect.arrayContaining([
        'adminAjouterDomaineEnvoi',
        'adminVerifierDomaineEnvoi',
        'adminDemarrerDomaineEnvoi',
      ]),
    );
    expect((await actions()).filter((a) => a === 'adminDemarrerDomaineEnvoi')).toHaveLength(1);
  });

  it('pause, reprise, plafond et levée d’une pause automatique : audités', async () => {
    await ajouterDomaineAdmin(s(), {
      acteurUid: 'a1',
      domaine: NOUVEAU,
      plafondJour: 2000,
      motif: 'Premier domaine',
    });
    await reglerDomaineAdmin(s(), {
      acteurUid: 'a1',
      id: NOUVEAU.id,
      reglage: { statut: 'pause', plafondJour: 500 },
      motif: 'Le temps de vérifier',
    });
    let [l] = await lireTableauDomaines(db, T);
    expect(l).toMatchObject({ etat: 'pause', domaine: { plafondJour: 500 } });
    await db.doc(`domainesEnvoi/${NOUVEAU.id}`).update({ pauseAuto: { le: T, motif: 'plaintes' } });
    await reglerDomaineAdmin(s(), {
      acteurUid: 'proprio',
      id: NOUVEAU.id,
      reglage: { statut: 'actif', leverPause: true },
      motif: 'Cause trouvée',
    });
    [l] = await lireTableauDomaines(db, T);
    expect(l?.domaine.pauseAuto).toBeUndefined();
    expect((await actions()).filter((a) => a === 'adminReglerDomaineEnvoi')).toHaveLength(2);
  });
});

describe('tableau des domaines', () => {
  it('état, plafond du jour, envois et retours des sept derniers jours', async () => {
    await ajouterDomaineAdmin(s(), {
      acteurUid: 'a1',
      domaine: NOUVEAU,
      plafondJour: 2000,
      motif: 'Premier domaine',
    });
    await verifierDomaineAdmin(s(), { acteurUid: 'a1', id: NOUVEAU.id, verifie: TROIS });
    await demarrerDomaineAdmin(s(), { acteurUid: 'proprio', id: NOUVEAU.id, motif: 'Prêt' });
    for (let i = 0; i < 3; i++) await reserverEnvoiDomaine(db, T, SEUILS);
    await compterRetourDomaine(db, NOUVEAU.id, 'rebond', T);
    await compterRetourDomaine(db, NOUVEAU.id, 'plainte', T - 9 * J);
    const [l] = await lireTableauDomaines(db, T);
    expect(l).toMatchObject({
      etat: 'en_montee',
      plafondAujourdHui: 50,
      envoyesAujourdHui: 3,
      envoyes7j: 3,
      rebonds7j: 1,
      plaintes7j: 0,
    });
  });

  it('vide tant qu’aucun domaine n’est ajouté', async () => {
    expect(await lireTableauDomaines(db, T)).toEqual([]);
  });
});
