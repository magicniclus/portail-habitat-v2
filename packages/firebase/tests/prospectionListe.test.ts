import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { collections } from '../src/chemins';
import { listerEntreprisesProspect } from '../src/serveur/prospection';

let db: FirebaseFirestore.Firestore;
const base = (siret: string, p: Record<string, unknown> = {}) =>
  db
    .collection(collections.entreprisesProspect)
    .doc(siret)
    .set({
      nom: `E ${siret}`,
      commune: 'Bordeaux',
      departement: '33',
      metiers: ['plombier'],
      metierPrincipal: 'plombier',
      contact: 'contactable',
      email: 'secret@exemple.test',
      ...p,
    });

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
  await base('001', { aContacterLe: Timestamp.fromMillis(5_000_000) });
  await base('002', { departement: '69', metiers: ['peintre'], metierPrincipal: 'peintre' });
  await base('003', {
    sequence: { etape: 1 },
    aContacterLe: Timestamp.fromMillis(Date.UTC(2026, 11, 20)),
  });
  await base('004', { contact: 'sans_email' });
});

describe('liste des entreprises de la prospection', () => {
  it('toutes, par identifiant, sans adresse email ni téléphone', async () => {
    const r = await listerEntreprisesProspect(db, {});
    expect(r.lignes.map((l) => l.siret)).toEqual(['001', '002', '003', '004']);
    expect(JSON.stringify(r)).not.toContain('secret@');
    expect(r.suivant).toBeNull();
  });
  it('filtre par département, par métier et par état', async () => {
    expect(
      (await listerEntreprisesProspect(db, { departement: '69' })).lignes.map((l) => l.siret),
    ).toEqual(['002']);
    expect((await listerEntreprisesProspect(db, { metier: 'peintre' })).lignes).toHaveLength(1);
    const enSequence = await listerEntreprisesProspect(db, { etat: 'en_sequence' });
    expect(enSequence.lignes[0]).toMatchObject({
      siret: '003',
      etape: 1,
      prochainLe: Date.UTC(2026, 11, 20),
    });
    expect(
      (await listerEntreprisesProspect(db, { etat: 'non_contactable' })).lignes[0]!.siret,
    ).toBe('004');
  });
  it('pages : le curseur reprend après la dernière ligne rendue', async () => {
    const p1 = await listerEntreprisesProspect(db, { limite: 2 });
    expect(p1.lignes.map((l) => l.siret)).toEqual(['001', '002']);
    expect(p1.suivant).toBe('002');
    const p2 = await listerEntreprisesProspect(db, { limite: 2, apres: p1.suivant! });
    expect(p2.lignes.map((l) => l.siret)).toEqual(['003', '004']);
  });
});
