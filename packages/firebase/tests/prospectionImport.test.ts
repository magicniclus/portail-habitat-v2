import type { EntrepriseRge, VerificationRepertoire } from '@ph/core/prospection';
import { SCHEMAS } from '@ph/core/schemas';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { chemins, collections } from '../src/chemins';
import { importerEntreprisesProspect } from '../src/serveur/prospection';

/** Import des entreprises des listes publiques : rejouable, prudent, sans aucun envoi. */
let db: Firestore;
const T = Date.UTC(2026, 11, 7, 9);
const SIRET = '73282932000074';
const AUTRE = '55210055400013';

const entreprise = (surcharge: Partial<EntrepriseRge> = {}): EntrepriseRge => ({
  siret: SIRET,
  siren: SIRET.slice(0, 9),
  nom: 'DUPONT CHAUFFAGE',
  adresse: '4 RUE DES LILAS',
  codePostal: '33000',
  commune: 'BORDEAUX',
  departement: '33',
  geo: { latitude: 44.84, longitude: -0.58 },
  telephone: '+33556000000',
  email: 'contact@dupont-chauffage.fr',
  siteWeb: 'https://www.dupont-chauffage.fr',
  metiers: ['chauffagiste', 'clim'],
  metierPrincipal: 'chauffagiste',
  sources: ['rge'],
  rge: {
    domaines: ['Pompe à chaleur : chauffage'],
    organismes: ['qualibat'],
    valideJusquau: '2027-06-30',
  },
  contact: 'a_verifier',
  ...surcharge,
});
const verif = (v: VerificationRepertoire): Map<string, VerificationRepertoire> =>
  new Map([[SIRET, v]]);
const lire = async (siret = SIRET) =>
  (await db.doc(chemins.entrepriseProspect(siret)).get()).data()!;

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
});

describe('importerEntreprisesProspect', () => {
  it('crée un document par SIRET, conforme au schéma, contactable seulement après vérification', async () => {
    const bilan = await importerEntreprisesProspect(
      db,
      [entreprise(), entreprise({ siret: AUTRE, siren: AUTRE.slice(0, 9) })],
      verif({
        verdict: 'contactable',
        codeNaf: '43.22B',
        codeNaf25: '43.22H',
        entrepreneurIndividuel: false,
      }),
      T,
    );
    expect(bilan).toMatchObject({
      creees: 2,
      misesAJour: 0,
      parContact: { contactable: 1, a_verifier: 1 },
    });
    const d = await lire();
    expect(d).toMatchObject({
      contact: 'contactable',
      codeNaf: '43.22B',
      departement: '33',
      sources: ['rge'],
    });
    expect(d.geohash).toMatch(/^[0-9b-hjkmnp-z]{10}$/);
    const brut = { ...d, createdAt: d.createdAt.toDate(), verifieLe: d.verifieLe.toDate() };
    expect(SCHEMAS['entreprisesProspect/{}'].safeParse(brut).success).toBe(true);
    expect((await lire(AUTRE)).contact).toBe('a_verifier');
  });

  it('opposition à la prospection : importée, mais jamais contactable', async () => {
    await importerEntreprisesProspect(db, [entreprise()], verif({ verdict: 'opposition' }), T);
    expect((await lire()).contact).toBe('opposition');
  });

  it('rejouer le même import n’écrit rien', async () => {
    const v = verif({ verdict: 'contactable' });
    await importerEntreprisesProspect(db, [entreprise()], v, T);
    const bilan = await importerEntreprisesProspect(db, [entreprise()], v, T + 1000);
    expect(bilan).toMatchObject({ creees: 0, misesAJour: 0, inchangees: 1 });
    expect((await lire()).updatedAt).toBeUndefined();
  });

  it('un nouvel import met à jour les coordonnées sans effacer une désinscription ni une fiche validée', async () => {
    const v = verif({ verdict: 'contactable' });
    await importerEntreprisesProspect(db, [entreprise()], v, T);
    await db
      .doc(chemins.entrepriseProspect(SIRET))
      .update({ contact: 'desinscrit', artisanId: 'a1' });
    const bilan = await importerEntreprisesProspect(
      db,
      [entreprise({ telephone: '+33556111111' })],
      v,
      T + 1000,
    );
    expect(bilan.misesAJour).toBe(1);
    expect(await lire()).toMatchObject({
      contact: 'desinscrit',
      artisanId: 'a1',
      telephone: '+33556111111',
    });
  });

  it('n’écrit que la liste et ses compteurs (aucun envoi, aucune fiche publique)', async () => {
    await importerEntreprisesProspect(db, [entreprise()], verif({ verdict: 'contactable' }), T);
    const racines = (await db.listCollections()).map((c) => c.id);
    expect(racines).toEqual([collections.entreprisesProspect, collections.prospectionStats]);
  });
});
