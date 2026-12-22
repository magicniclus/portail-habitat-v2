import { getFirestore, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { chemins, collections } from '../src/chemins';
import {
  gererCandidatureEquipe,
  lireCandidaturesArtisan,
  lireCandidaturesEquipe,
  marquerEnvoiClient,
  modererMessageCandidature,
  modifierMessageCandidature,
  presenterFiche,
  retirerCandidature,
  suiviCandidatures,
} from '../src/serveur/projets';

/** Candidatures (10/12/2026) : fiche présentée, 5 par lot, retrait, gestes de l'équipe. */
let db: Firestore;
// Jeudi 10 décembre 2026, 10 h à Paris.
const T0 = Date.UTC(2026, 11, 10, 9);
const J = 86_400_000;
const s = (t = T0) => ({ db, horloge: () => t });

async function artisan(id: string, metiers: string[], formule = 'gratuit') {
  await db.doc(chemins.artisan(id)).set({
    nomCommercial: `Entreprise ${id}`,
    metiers,
    metierPrincipal: metiers[0],
    droits: { formule },
  });
}

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
  await db
    .collection(collections.projets)
    .doc('pj1')
    .set({
      schemaVersion: 1,
      numero: 1750,
      statut: 'ouvert',
      origine: 'equipe',
      titre: 'Pompe à chaleur et fenêtres · maison de 120 m²',
      description: 'Description du projet de test assez longue.',
      metier: 'chauffagiste',
      metiersSecondaires: ['menuisier'],
      pointsCles: [],
      ville: 'Mérignac',
      codePostal: '33700',
      geo: { latitude: 44.84, longitude: -0.65 },
      delai: 'a_definir',
      publieLe: Timestamp.fromMillis(T0 - J),
      clotureAutoLe: Timestamp.fromMillis(T0 + 6 * J),
      nbPropositions: 0,
      createdAt: Timestamp.fromMillis(T0 - J),
    });
});

const fiches = async () => (await db.collection(collections.projets).doc('pj1').get()).data()!;

describe('présenter sa fiche', () => {
  it('candidature enregistrée sur le lot du métier, message facultatif, compteur du lot', async () => {
    await artisan('a1', ['chauffagiste', 'plombier']);
    const r = await presenterFiche(s(), {
      artisanId: 'a1',
      numero: 1750,
      lots: ['chauffagiste', 'menuisier'],
      message: '15 ans d’expérience, certifié RGE.',
    });
    expect(r).toEqual({ acceptes: ['chauffagiste'], complets: [], projetComplet: false });
    const c = (await db.doc(chemins.candidature('pj1', 'a1')).get()).data()!;
    expect(c).toMatchObject({
      artisanId: 'a1',
      nomEntreprise: 'Entreprise a1',
      lots: ['chauffagiste'],
      message: '15 ans d’expérience, certifié RGE.',
      statut: 'presentee',
      partenaire: false,
    });
    expect((await fiches()).fichesParLot).toEqual({ chauffagiste: 1 });
    await expect(
      presenterFiche(s(), { artisanId: 'a1', numero: 1750, lots: ['chauffagiste'], message: '' }),
    ).rejects.toMatchObject({ code: 'CONFLIT' });
  });

  it('message avec téléphone, email ou lien refusé ; métier hors projet refusé', async () => {
    await artisan('a1', ['chauffagiste']);
    await artisan('a2', ['plombier']);
    await expect(
      presenterFiche(s(), {
        artisanId: 'a1',
        numero: 1750,
        lots: ['chauffagiste'],
        message: 'Appelez le 06 12 34 56 78',
      }),
    ).rejects.toMatchObject({ code: 'ENTREE_INVALIDE' });
    await expect(
      presenterFiche(s(), { artisanId: 'a2', numero: 1750, lots: ['chauffagiste'], message: '' }),
    ).rejects.toMatchObject({ code: 'PRECONDITION' });
  });

  it('métier du lot ajouté à la fiche à la candidature (inscription depuis un projet) ; 10 métiers au plus', async () => {
    await artisan('a1', ['ebeniste']);
    const r = await presenterFiche(s(), {
      artisanId: 'a1',
      numero: 1750,
      lots: ['menuisier', 'plombier'],
      message: '',
      ajouterMetiers: true,
    });
    expect(r.acceptes).toEqual(['menuisier']);
    expect((await db.doc(chemins.artisan('a1')).get()).get('metiers')).toEqual([
      'ebeniste',
      'menuisier',
    ]);
    await artisan(
      'a2',
      Array.from({ length: 10 }, (_, i) => `metier-${i}`),
    );
    await expect(
      presenterFiche(s(), {
        artisanId: 'a2',
        numero: 1750,
        lots: ['menuisier'],
        message: '',
        ajouterMetiers: true,
      }),
    ).rejects.toMatchObject({ code: 'PRECONDITION' });
  });

  it('6e fiche sur un lot refusée ; projet complet quand tous les lots sont pleins ; retrait libère la place', async () => {
    for (let i = 1; i <= 6; i++) await artisan(`c${i}`, ['chauffagiste']);
    for (let i = 1; i <= 5; i++)
      await presenterFiche(s(), {
        artisanId: `c${i}`,
        numero: 1750,
        lots: ['chauffagiste'],
        message: '',
      });
    await expect(
      presenterFiche(s(), { artisanId: 'c6', numero: 1750, lots: ['chauffagiste'], message: '' }),
    ).rejects.toThrow('Ce lot est complet : 5 fiches déjà présentées.');
    expect((await fiches()).complet).toBe(false);
    for (let i = 1; i <= 5; i++) await artisan(`m${i}`, ['menuisier']);
    for (let i = 1; i <= 5; i++)
      await presenterFiche(s(), {
        artisanId: `m${i}`,
        numero: 1750,
        lots: ['menuisier'],
        message: '',
      });
    expect((await fiches()).complet).toBe(true);
    await retirerCandidature(s(), { artisanId: 'c2', numero: 1750 });
    expect(await fiches()).toMatchObject({
      complet: false,
      fichesParLot: { chauffagiste: 4, menuisier: 5 },
    });
    await presenterFiche(s(), {
      artisanId: 'c6',
      numero: 1750,
      lots: ['chauffagiste'],
      message: '',
    });
    expect((await fiches()).fichesParLot.chauffagiste).toBe(5);
  });

  it('projet fermé (échéance passée) : refusé', async () => {
    await artisan('a1', ['chauffagiste']);
    await expect(
      presenterFiche(s(T0 + 7 * J), {
        artisanId: 'a1',
        numero: 1750,
        lots: ['chauffagiste'],
        message: '',
      }),
    ).rejects.toThrow('Les candidatures sont fermées pour ce projet.');
  });
});

describe('après la candidature', () => {
  it('message modifiable et retrait possible tant que la fiche n’est pas envoyée au client', async () => {
    await artisan('a1', ['chauffagiste']);
    await presenterFiche(s(), {
      artisanId: 'a1',
      numero: 1750,
      lots: ['chauffagiste'],
      message: 'A',
    });
    await modifierMessageCandidature(s(), {
      artisanId: 'a1',
      numero: 1750,
      message: 'Disponible lundi.',
    });
    expect((await db.doc(chemins.candidature('pj1', 'a1')).get()).get('message')).toBe(
      'Disponible lundi.',
    );
    await expect(
      gererCandidatureEquipe(s(), {
        acteurUid: 'adm',
        projetId: 'pj1',
        artisanId: 'a1',
        geste: 'envoyer',
      }),
    ).rejects.toThrow('Validez d’abord cette fiche.');
    for (const geste of ['valider', 'envoyer'] as const)
      await gererCandidatureEquipe(s(), {
        acteurUid: 'adm',
        projetId: 'pj1',
        artisanId: 'a1',
        geste,
      });
    await expect(
      modifierMessageCandidature(s(), { artisanId: 'a1', numero: 1750, message: 'B' }),
    ).rejects.toMatchObject({ code: 'PRECONDITION' });
    await expect(retirerCandidature(s(), { artisanId: 'a1', numero: 1750 })).rejects.toMatchObject({
      code: 'PRECONDITION',
    });
    const [mine] = await lireCandidaturesArtisan(db, 'a1');
    expect(mine).toMatchObject({ lots: ['chauffagiste'], statut: 'presentee', envoyee: true });
    expect(mine!.projet.numero).toBe(1750);
  });

  it('équipe : ordre d’arrivée sans distinction de formule, modération auditée, statuts vue puis contacté, retrait', async () => {
    await artisan('a1', ['chauffagiste']);
    await artisan('p1', ['chauffagiste'], 'tout_inclus');
    await presenterFiche(s(), {
      artisanId: 'a1',
      numero: 1750,
      lots: ['chauffagiste'],
      message: 'Bonjour',
    });
    await presenterFiche(s(T0 + 1000), {
      artisanId: 'p1',
      numero: 1750,
      lots: ['chauffagiste'],
      message: '',
    });
    expect(
      (await lireCandidaturesEquipe(db, 'pj1')).map((c) => [c.artisanId, c.partenaire]),
    ).toEqual([
      ['a1', false],
      ['p1', true],
    ]);
    await modererMessageCandidature(s(), {
      acteurUid: 'adm',
      projetId: 'pj1',
      artisanId: 'a1',
      message: '',
    });
    for (const geste of ['vue', 'contacte'] as const)
      await gererCandidatureEquipe(s(), {
        acteurUid: 'adm',
        projetId: 'pj1',
        artisanId: 'a1',
        geste,
      });
    const a1 = (await lireCandidaturesEquipe(db, 'pj1')).find((c) => c.artisanId === 'a1')!;
    expect(a1).toMatchObject({ message: '', moderee: true, statut: 'contacte' });
    expect(a1.contacteLe).toBe(T0);
    await gererCandidatureEquipe(s(), {
      acteurUid: 'adm',
      projetId: 'pj1',
      artisanId: 'p1',
      geste: 'retirer',
    });
    expect((await fiches()).fichesParLot.chauffagiste).toBe(1);
    const audits = await db.collection(collections.auditLog).get();
    expect(audits.docs.map((d) => d.get('action')).sort()).toEqual([
      'adminGererCandidature',
      'adminGererCandidature',
      'adminGererCandidature',
      'adminModererCandidature',
    ]);
  });
});

describe('envoi au client et tableau de suivi', () => {
  it('envoi : date sur le projet, candidatures validées envoyées ; relance après l’envoi seulement', async () => {
    await artisan('a1', ['chauffagiste']);
    await artisan('a2', ['chauffagiste']);
    for (const id of ['a1', 'a2'])
      await presenterFiche(s(), {
        artisanId: id,
        numero: 1750,
        lots: ['chauffagiste'],
        message: '',
      });
    await gererCandidatureEquipe(s(), {
      acteurUid: 'adm',
      projetId: 'pj1',
      artisanId: 'a1',
      geste: 'valider',
    });
    await expect(
      marquerEnvoiClient(s(), { acteurUid: 'adm', projetId: 'pj1', quoi: 'relance' }),
    ).rejects.toMatchObject({ code: 'PRECONDITION' });
    await marquerEnvoiClient(s(), { acteurUid: 'adm', projetId: 'pj1', quoi: 'envoi' });
    await marquerEnvoiClient(s(T0 + 2 * J), { acteurUid: 'adm', projetId: 'pj1', quoi: 'relance' });
    const p = await fiches();
    expect((p.envoiClient.envoyeLe as Timestamp).toMillis()).toBe(T0);
    expect((p.envoiClient.relanceLe as Timestamp).toMillis()).toBe(T0 + 2 * J);
    const [c1, c2] = await Promise.all(
      ['a1', 'a2'].map(async (id) => (await db.doc(chemins.candidature('pj1', id)).get()).data()!),
    );
    expect(c1!.envoyeeLe).toBeDefined();
    expect(c2!.envoyeeLe).toBeUndefined();
  });

  it('suivi sur 7 et 30 jours : projets, fiches, moyenne, part contactée, inscrits via les projets', async () => {
    await artisan('a1', ['chauffagiste']);
    await presenterFiche(s(), {
      artisanId: 'a1',
      numero: 1750,
      lots: ['chauffagiste'],
      message: '',
    });
    await gererCandidatureEquipe(s(), {
      acteurUid: 'adm',
      projetId: 'pj1',
      artisanId: 'a1',
      geste: 'contacte',
    });
    await db.doc(chemins.artisan('n1')).set({
      acquisition: { source: 'projets', landingAt: Timestamp.fromMillis(T0 - 10 * J) },
    });
    expect(await suiviCandidatures(db, T0)).toEqual([
      {
        jours: 7,
        projetsPublies: 1,
        fichesPresentees: 1,
        moyenneFiches: 1,
        partContactes: 100,
        nouveauxArtisans: 0,
      },
      {
        jours: 30,
        projetsPublies: 1,
        fichesPresentees: 1,
        moyenneFiches: 1,
        partContactes: 100,
        nouveauxArtisans: 1,
      },
    ]);
  });
});
