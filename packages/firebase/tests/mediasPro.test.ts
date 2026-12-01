import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  appAdmin,
  bucketFichiers,
  cheminDepuisUrlPublique,
  PROJET_EMULATEUR,
  urlPubliqueFichier,
} from '../src/admin';
import { chemins, fichiers } from '../src/chemins';
import {
  enregistrerBanniere,
  enregistrerVideo,
  enregistrerLogo,
  enregistrerRealisation,
  modifierRealisation,
  lireRealisationsPro,
  publierRealisation,
  retirerBanniere,
  supprimerRealisation,
} from '../src/serveur/pro';

let db: Firestore;
const T = Date.UTC(2026, 8, 29, 8);
const s = () => ({ db, bucket: bucketFichiers(), horloge: () => T });
const ctx = (uid: string) => ({ artisanId: 'a1', uid });
const RID = 'realisation0000000001';
const PNG = Buffer.from('89504e470d0a1a0a', 'hex');

const image = (chemin: string, type = 'image/png') =>
  bucketFichiers().file(chemin).save(PNG, { contentType: type });

beforeAll(() => {
  db = getFirestore(appAdmin());
});

beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
  const m = (role: string) => ({ role, statut: 'actif' });
  await Promise.all([
    db.doc(chemins.membre('a1', 'p1')).set(m('proprietaire')),
    db.doc(chemins.membre('a1', 'c1')).set(m('collaborateur')),
    db.doc(chemins.artisan('a1')).set({
      metiers: ['couvreur'],
      metierPrincipal: 'couvreur',
      zoneIntervention: { rayonKm: 30 },
      description: '',
      labels: [],
    }),
  ]);
});

const realisation = (nbPhotos: number) => ({
  rid: RID,
  titre: 'Toiture à Mérignac',
  ville: 'Mérignac',
  description: '',
  photos: Array.from({ length: nbPhotos }, (_, i) => ({
    nomFichier: `photo${i}.png`,
    largeur: 1200,
    hauteur: 800,
  })),
  autorisationProprietaire: true as const,
});

describe('enregistrerLogo', () => {
  it('URL publique, complétude du logo (30) ; collaborateur refusé', async () => {
    await image(fichiers.logo('a1', 'logo.png'));
    await expect(enregistrerLogo(s(), ctx('c1'), 'logo.png')).rejects.toMatchObject({
      code: 'PERMISSION_REFUSEE',
    });
    const r = await enregistrerLogo(s(), ctx('p1'), 'logo.png');
    expect(r.logoUrl).toContain(encodeURIComponent('artisans/a1/logo/logo.png'));
    expect((await db.doc(chemins.artisan('a1')).get()).get('completude')).toBe(30);
  });

  it('fichier non image : refusé', async () => {
    await image(fichiers.logo('a1', 'logo.png'), 'text/html');
    await expect(enregistrerLogo(s(), ctx('p1'), 'logo.png')).rejects.toMatchObject({
      code: 'ENTREE_INVALIDE',
    });
  });
});

describe('publierRealisation', () => {
  it('« Public » : masque ou republie un projet ; collaborateur sans droit refusé', async () => {
    for (let i = 0; i < 2; i++) await image(fichiers.realisation('a1', RID, `photo${i}.png`));
    await enregistrerRealisation(s(), ctx('p1'), realisation(2));
    await publierRealisation(s(), ctx('p1'), { rid: RID, publie: false });
    const ref = db.doc(`${chemins.realisations('a1')}/${RID}`);
    expect((await ref.get()).get('publie')).toBe(false);
    expect((await lireRealisationsPro(db, 'a1'))[0]).toMatchObject({
      publie: false,
      ville: 'Mérignac',
    });
    await publierRealisation(s(), ctx('p1'), { rid: RID, publie: true });
    expect((await ref.get()).get('publie')).toBe(true);
    await expect(
      publierRealisation(s(), ctx('x1'), { rid: RID, publie: false }),
    ).rejects.toMatchObject({ code: 'PERMISSION_REFUSEE' });
  });
});

describe('enregistrerBanniere', () => {
  const lire = async () => (await db.doc(chemins.artisan('a1')).get()).get('bannieres');
  const existe = async (nom: string) =>
    (await bucketFichiers().file(fichiers.banniere('a1', nom)).exists())[0];

  it('URL publique enregistrée ; collaborateur refusé ; non image refusée', async () => {
    await image(fichiers.banniere('a1', 'b.png'));
    await expect(enregistrerBanniere(s(), ctx('c1'), 'b.png')).rejects.toMatchObject({
      code: 'PERMISSION_REFUSEE',
    });
    const r = await enregistrerBanniere(s(), ctx('p1'), 'b.png');
    expect(r.bannieres[0]).toContain(encodeURIComponent('artisans/a1/banniere/b.png'));
    expect(await lire()).toEqual(r.bannieres);
    await image(fichiers.banniere('a1', 'x.png'), 'text/html');
    await expect(enregistrerBanniere(s(), ctx('p1'), 'x.png')).rejects.toMatchObject({
      code: 'ENTREE_INVALIDE',
    });
  });

  it('sans visibilité payante : une seule bannière, l’ancienne est remplacée et supprimée', async () => {
    await image(fichiers.banniere('a1', 'b1.png'));
    await image(fichiers.banniere('a1', 'b2.png'));
    await enregistrerBanniere(s(), ctx('p1'), 'b1.png');
    const r = await enregistrerBanniere(s(), ctx('p1'), 'b2.png');
    // Adresse avec jeton de téléchargement : lisible sans dépendre des règles déployées.
    expect(r.bannieres).toHaveLength(1);
    expect(r.bannieres[0]).toMatch(/&token=[\w-]+$/);
    expect(r.bannieres[0]!.startsWith(urlPubliqueFichier(fichiers.banniere('a1', 'b2.png')))).toBe(
      true,
    );
    expect(cheminDepuisUrlPublique(r.bannieres[0]!)).toBe(fichiers.banniere('a1', 'b2.png'));
    expect(await existe('b1.png')).toBe(false);
  });

  it('visibilité payante : jusqu’à 5 bannières, la 6e est refusée', async () => {
    await db.doc(chemins.artisan('a1')).update({ 'droits.ficheMiseEnAvant': true });
    for (let i = 1; i <= 6; i++) await image(fichiers.banniere('a1', `b${i}.png`));
    for (let i = 1; i <= 5; i++) await enregistrerBanniere(s(), ctx('p1'), `b${i}.png`);
    expect(await lire()).toHaveLength(5);
    await expect(enregistrerBanniere(s(), ctx('p1'), 'b6.png')).rejects.toMatchObject({
      code: 'PRECONDITION',
    });
  });

  it('retrait : bannière ôtée de la liste et fichier supprimé ; inconnue ou collaborateur refusés', async () => {
    await image(fichiers.banniere('a1', 'b.png'));
    const { bannieres } = await enregistrerBanniere(s(), ctx('p1'), 'b.png');
    await expect(retirerBanniere(s(), ctx('c1'), bannieres[0]!)).rejects.toMatchObject({
      code: 'PERMISSION_REFUSEE',
    });
    await expect(
      retirerBanniere(s(), ctx('p1'), 'https://ailleurs.test/x.png'),
    ).rejects.toMatchObject({ code: 'INTROUVABLE' });
    expect((await retirerBanniere(s(), ctx('p1'), bannieres[0]!)).bannieres).toEqual([]);
    expect(await lire()).toEqual([]);
    expect(await existe('b.png')).toBe(false);
  });
});

describe('enregistrerVideo', () => {
  it('lien YouTube canonique ; collaborateur refusé ; lien invalide refusé ; retrait', async () => {
    const lien = 'https://youtu.be/dQw4w9WgXcQ';
    await expect(enregistrerVideo(s(), ctx('c1'), lien)).rejects.toMatchObject({
      code: 'PERMISSION_REFUSEE',
    });
    const r = await enregistrerVideo(s(), ctx('p1'), lien);
    expect(r.videoUrl).toContain('dQw4w9WgXcQ');
    expect((await db.doc(chemins.artisan('a1')).get()).get('videoUrl')).toBe(r.videoUrl);
    await expect(
      enregistrerVideo(s(), ctx('p1'), 'https://ailleurs.test/v.mp4'),
    ).rejects.toMatchObject({ code: 'ENTREE_INVALIDE' });
    expect((await enregistrerVideo(s(), ctx('p1'), null)).videoUrl).toBeNull();
    expect((await db.doc(chemins.artisan('a1')).get()).get('videoUrl')).toBeUndefined();
  });
});

describe('réalisations', () => {
  it('projet de 3 photos enregistré puis supprimé (photos comprises)', async () => {
    for (let i = 0; i < 3; i++) await image(fichiers.realisation('a1', RID, `photo${i}.png`));
    await enregistrerRealisation(s(), ctx('c1'), realisation(3));
    const [r] = await lireRealisationsPro(db, 'a1');
    expect(r).toMatchObject({ id: RID, titre: 'Toiture à Mérignac' });
    expect(r!.photos).toHaveLength(3);
    await supprimerRealisation(s(), ctx('c1'), RID);
    expect(await lireRealisationsPro(db, 'a1')).toEqual([]);
    expect(
      (
        await bucketFichiers()
          .file(fichiers.realisation('a1', RID, 'photo0.png'))
          .exists()
      )[0],
    ).toBe(false);
  });

  it('5 projets au plus en Gratuit (6e refusé) ; illimités avec les photos illimitées', async () => {
    for (let i = 0; i < 5; i++)
      await db.doc(`${chemins.realisations('a1')}/projet${i}`).set({ titre: `P${i}`, ordre: i });
    // Un autre identifiant de projet : les fichiers de Storage restent d'un test à l'autre.
    const autre = { ...realisation(1), rid: 'realisation0000000099' };
    await image(fichiers.realisation('a1', autre.rid, 'photo0.png'));
    await expect(enregistrerRealisation(s(), ctx('p1'), autre)).rejects.toMatchObject({
      code: 'PRECONDITION',
      message: expect.stringMatching(/5 projets/),
    });
    await db.doc(chemins.artisan('a1')).update({ 'droits.photosIllimitees': true });
    await enregistrerRealisation(s(), ctx('p1'), autre);
    expect((await db.collection(chemins.realisations('a1')).get()).size).toBe(6);
  });

  it('photo manquante : refusée', async () => {
    await expect(enregistrerRealisation(s(), ctx('p1'), realisation(1))).rejects.toMatchObject({
      code: 'INTROUVABLE',
    });
  });
});

describe('modifierRealisation', () => {
  const existe = async (nom: string) =>
    (
      await bucketFichiers()
        .file(fichiers.realisation('a1', RID, nom))
        .exists()
    )[0];

  it('texte modifié, une photo remplacée (l’ancienne supprimée) ; collaborateur autorisé', async () => {
    for (let i = 0; i < 2; i++) await image(fichiers.realisation('a1', RID, `photo${i}.png`));
    await enregistrerRealisation(s(), ctx('p1'), realisation(2));
    await image(fichiers.realisation('a1', RID, 'neuve.png'));
    await modifierRealisation(s(), ctx('c1'), {
      rid: RID,
      titre: 'Toiture et zinguerie à Mérignac',
      ville: 'Mérignac',
      description: 'Réfection complète.',
      conservees: [fichiers.realisation('a1', RID, 'photo0.png')],
      nouvelles: [{ nomFichier: 'neuve.png', largeur: 800, hauteur: 600 }],
      autorisationProprietaire: true,
    });
    const [r] = await lireRealisationsPro(db, 'a1');
    expect(r).toMatchObject({
      titre: 'Toiture et zinguerie à Mérignac',
      description: 'Réfection complète.',
    });
    expect(r!.photos.map((p) => p.storagePath)).toEqual([
      fichiers.realisation('a1', RID, 'photo0.png'),
      fichiers.realisation('a1', RID, 'neuve.png'),
    ]);
    expect(await existe('photo1.png')).toBe(false);
    expect(await existe('photo0.png')).toBe(true);
  });

  it('photo d’un autre projet ou projet inconnu : refusés ; sans droit : refusé', async () => {
    await image(fichiers.realisation('a1', RID, 'photo0.png'));
    await enregistrerRealisation(s(), ctx('p1'), realisation(1));
    const e = {
      rid: RID,
      titre: 'Toiture',
      ville: 'Mérignac',
      description: '',
      conservees: ['artisans/a2/realisations/x/photo.png'],
      nouvelles: [],
    };
    await expect(modifierRealisation(s(), ctx('p1'), e)).rejects.toMatchObject({
      code: 'ENTREE_INVALIDE',
    });
    await expect(
      modifierRealisation(s(), ctx('p1'), { ...e, rid: 'inconnue0000000000001', conservees: [] }),
    ).rejects.toMatchObject({ code: 'INTROUVABLE' });
    await expect(
      modifierRealisation(s(), ctx('x1'), {
        ...e,
        conservees: [fichiers.realisation('a1', RID, 'photo0.png')],
      }),
    ).rejects.toMatchObject({ code: 'PERMISSION_REFUSEE' });
  });
});

describe('logo repris sur les PDF', () => {
  it('chemin Storage relu depuis l’URL publique ; une autre URL est ignorée', () => {
    const chemin = 'artisans/a1/logo/logo été.png';
    expect(cheminDepuisUrlPublique(urlPubliqueFichier(chemin))).toBe(chemin);
    expect(cheminDepuisUrlPublique('https://exemple.fr/logo.png')).toBeNull();
    expect(cheminDepuisUrlPublique('https://x/o/%E0%A4%A?alt=media')).toBeNull();
  });
});
