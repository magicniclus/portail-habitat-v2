import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import {
  ajouterDomaineEnvoi,
  compterRetourDomaine,
  demarrerDomaineEnvoi,
  enregistrerVerificationDns,
  lireDomainesEnvoi,
  noterDomaineEnvoi,
  reglerDomaineEnvoi,
  refuserDepartProspection,
  reserverEnvoiDomaine,
  suivreEvenementProspection,
} from '../src/serveur/prospection';

/** Domaines d'envoi de la prospection : ajout, démarrage, répartition, pause automatique. */
let db: Firestore;
const T = Date.UTC(2027, 0, 11, 8);
const J = 86_400_000;
const SEUILS = { seuilRebondPct: 3, seuilPlaintePct: 0.05 };

const nouveau = (domaine: string) => ({
  ok: true as const,
  id: domaine.replace(/\./g, '-'),
  domaine,
  de: `Portail Travaux <bonjour@${domaine}>`,
});
const TROIS = { spf: true, dkim: true, dmarc: true };

/** Un domaine prêt : ajouté, signatures vérifiées, démarré. */
async function pret(domaine: string, plafondJour = 2000) {
  const d = nouveau(domaine);
  await ajouterDomaineEnvoi(db, d, plafondJour, T - 20 * J);
  await enregistrerVerificationDns(db, d.id, TROIS, T - 20 * J);
  await demarrerDomaineEnvoi(db, d.id, T);
  return d.id;
}

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
});

describe('ajout et démarrage d’un domaine', () => {
  it('un domaine ajouté ne peut rien envoyer : ni vérifié ni démarré', async () => {
    await ajouterDomaineEnvoi(db, nouveau('a.exemple.fr'), 2000, T);
    expect(await reserverEnvoiDomaine(db, T, SEUILS)).toBeNull();
    const [d] = await lireDomainesEnvoi(db);
    expect(d).toMatchObject({ id: 'a-exemple-fr', statut: 'actif' });
    expect(d?.demarreLe).toBeUndefined();
  });

  it('ajouter deux fois le même domaine ne l’écrase pas', async () => {
    expect(await ajouterDomaineEnvoi(db, nouveau('a.exemple.fr'), 2000, T)).toBe('ajoute');
    await enregistrerVerificationDns(db, 'a-exemple-fr', TROIS, T);
    expect(await ajouterDomaineEnvoi(db, nouveau('a.exemple.fr'), 500, T)).toBe('existe');
    const [d] = await lireDomainesEnvoi(db);
    expect(d).toMatchObject({ plafondJour: 2000, verifie: TROIS });
  });

  it('démarrer exige les trois signatures', async () => {
    await ajouterDomaineEnvoi(db, nouveau('a.exemple.fr'), 2000, T);
    await enregistrerVerificationDns(
      db,
      'a-exemple-fr',
      { spf: true, dkim: false, dmarc: true },
      T,
    );
    expect(await demarrerDomaineEnvoi(db, 'a-exemple-fr', T)).toBe('non_verifie');
    await enregistrerVerificationDns(db, 'a-exemple-fr', TROIS, T);
    expect(await demarrerDomaineEnvoi(db, 'a-exemple-fr', T)).toBe('demarre');
    // Redémarrer ne remet pas la montée en réputation à zéro.
    expect(await demarrerDomaineEnvoi(db, 'a-exemple-fr', T + 5 * J)).toBe('deja');
    expect((await lireDomainesEnvoi(db))[0]?.demarreLe).toBe(T);
    expect(await demarrerDomaineEnvoi(db, 'absent', T)).toBe('absent');
  });
});

describe('répartition des envois entre domaines', () => {
  it('respecte le plafond du jour de chaque domaine, la montée en réputation comprise', async () => {
    const id = await pret('a.exemple.fr');
    for (let i = 0; i < 50; i++) expect((await reserverEnvoiDomaine(db, T, SEUILS))?.id).toBe(id);
    expect(await reserverEnvoiDomaine(db, T, SEUILS)).toBeNull();
    // Le lendemain, le palier monte (100) : 50 de plus peuvent partir.
    expect((await reserverEnvoiDomaine(db, T + J, SEUILS))?.id).toBe(id);
  });

  it('prend le domaine qui a le plus de marge, et donne l’expéditeur à utiliser', async () => {
    const a = await pret('a.exemple.fr');
    const b = await pret('b.exemple.fr');
    await db.doc(`domainesEnvoi/${b}`).update({ demarreLe: T - 6 * J });
    const premier = await reserverEnvoiDomaine(db, T, SEUILS);
    expect(premier).toMatchObject({ id: b, de: 'Portail Travaux <bonjour@b.exemple.fr>' });
    expect(a).toBe('a-exemple-fr');
  });

  it('un domaine en pause, ou le propriétaire qui coupe, ne reçoit plus rien', async () => {
    const id = await pret('a.exemple.fr');
    await reglerDomaineEnvoi(db, id, { statut: 'pause' }, T);
    expect(await reserverEnvoiDomaine(db, T, SEUILS)).toBeNull();
    await reglerDomaineEnvoi(db, id, { statut: 'actif' }, T);
    expect((await reserverEnvoiDomaine(db, T, SEUILS))?.id).toBe(id);
  });
});

describe('pause automatique d’un seul domaine', () => {
  it('trop de rebonds : ce domaine se met en pause, l’autre continue', async () => {
    const a = await pret('a.exemple.fr');
    const b = await pret('b.exemple.fr');
    await db.doc(`domainesEnvoi/${b}`).update({ demarreLe: T - 6 * J });
    // 10 rebonds sur le petit volume de b : seuil absolu atteint.
    for (let i = 0; i < 10; i++) await compterRetourDomaine(db, b, 'rebond', T);
    const suivant = await reserverEnvoiDomaine(db, T, SEUILS);
    expect(suivant?.id).toBe(a);
    const b2 = (await lireDomainesEnvoi(db)).find((d) => d.id === b);
    expect(b2?.pauseAuto).toMatchObject({ motif: 'rebonds' });
    // Le propriétaire lève la pause en la réglant lui-même.
    await reglerDomaineEnvoi(db, b, { statut: 'actif', leverPause: true }, T + J);
    expect((await lireDomainesEnvoi(db)).find((d) => d.id === b)?.pauseAuto).toBeUndefined();
  });

  it('deux plaintes suffisent sur un petit volume', async () => {
    const id = await pret('a.exemple.fr');
    await reserverEnvoiDomaine(db, T, SEUILS);
    await compterRetourDomaine(db, id, 'plainte', T);
    await compterRetourDomaine(db, id, 'plainte', T);
    expect(await reserverEnvoiDomaine(db, T, SEUILS)).toBeNull();
    expect((await lireDomainesEnvoi(db))[0]?.pauseAuto).toMatchObject({ motif: 'plaintes' });
  });

  it('les retours de plus de 7 jours ne comptent plus', async () => {
    const id = await pret('a.exemple.fr');
    for (let i = 0; i < 9; i++) await compterRetourDomaine(db, id, 'rebond', T - 9 * J);
    for (let i = 0; i < 3; i++) await compterRetourDomaine(db, id, 'rebond', T);
    expect((await reserverEnvoiDomaine(db, T, SEUILS))?.id).toBe(id);
  });
});

describe('retours du fournisseur et refus de départ', () => {
  const SIRET = '55210055400013';

  it('un retour sur un email parti d’un domaine est compté pour ce domaine, une seule fois', async () => {
    const id = await pret('a.exemple.fr');
    const envoi = { refObjet: `entreprisesProspect/${SIRET}`, dejaCompte: false, domaine: id };
    await suivreEvenementProspection(db, envoi, 'plainte', T);
    await suivreEvenementProspection(db, { ...envoi, dejaCompte: true }, 'plainte', T);
    await suivreEvenementProspection(db, envoi, 'ouvert', T);
    const jours = (await db.doc(`domainesEnvoi/${id}`).get()).get('jours') as Record<
      string,
      { plaintes?: number; rebonds?: number }
    >;
    expect(jours['2027-01-11']).toEqual({ plaintes: 1 });
  });

  it('le domaine d’envoi est gardé sur l’email, pour y rattacher ses retours', async () => {
    await db.doc('emails/e1').set({ categorie: 'prospection' });
    await noterDomaineEnvoi(db, 'e1', 'a-exemple-fr');
    expect((await db.doc('emails/e1').get()).get('domaineEnvoi')).toBe('a-exemple-fr');
  });

  it('un email sans domaine (ancien envoi) n’abîme rien', async () => {
    const id = await pret('a.exemple.fr');
    await suivreEvenementProspection(
      db,
      { refObjet: `entreprisesProspect/${SIRET}`, dejaCompte: false },
      'rebond',
      T,
    );
    expect((await db.doc(`domainesEnvoi/${id}`).get()).get('jours')).toBeUndefined();
  });

  it('refuser un départ remet l’étape dans la file, sauf pour une alerte', async () => {
    await db.doc(`entreprisesProspect/${SIRET}`).set({
      contact: 'contactable',
      sequence: { etape: 1 },
      publication: { priorite: 2 },
    });
    await refuserDepartProspection(
      db,
      { refObjet: `entreprisesProspect/${SIRET}`, modele: 'prospection-demande' },
      T,
    );
    expect((await db.doc(`entreprisesProspect/${SIRET}`).get()).get('sequence.etape')).toBe(1);
    await refuserDepartProspection(db, { refObjet: `entreprisesProspect/${SIRET}` }, T);
    expect((await db.doc(`entreprisesProspect/${SIRET}`).get()).get('sequence')).toBeUndefined();
  });
});
