import { encoderGeohash } from '@ph/core/geo';
import type { EntrepriseListe } from '@ph/core/prospection';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { chemins } from '../src/chemins';
import {
  importerEntreprisesProspect,
  lireEntreprisesEnLigne,
  lireFicheEntreprise,
  listerEntreprisesProches,
  lireSitemapEntreprises,
  nombreSitemapsEntreprises,
  publierEntreprises,
  retirerFicheEntreprise,
} from '../src/serveur/prospection';

/** Mise en ligne progressive des fiches à revendiquer : fermée par défaut, quota par jour. */
let db: Firestore;
const T = Date.UTC(2026, 11, 8, 3);
const J = 86_400_000;
// SIRET valides (clé de Luhn) : société RGE, société, entrepreneur individuel, autre département.
const RGE = '73282932000074';
const SOCIETE = '55210055400013';
const EI = '40483304800022';
const AILLEURS = '54205118000066';

const e = (siret: string, s: Partial<EntrepriseListe> = {}): EntrepriseListe => ({
  siret,
  siren: siret.slice(0, 9),
  nom: `ENTREPRISE ${siret.slice(0, 4)}`,
  codePostal: '33000',
  commune: 'BORDEAUX',
  departement: '33',
  metiers: ['plombier'],
  metierPrincipal: 'plombier',
  sources: ['sirene'],
  entrepreneurIndividuel: false,
  contact: 'sans_email',
  ...s,
});
const ouvrir = (publication: Record<string, unknown>) =>
  db.doc(chemins.configProspection()).set({ actif: false, publication });
const etat = async (siret: string) =>
  (await db.doc(chemins.entrepriseProspect(siret)).get()).get('publication') as {
    etat: string;
    indexable?: boolean;
  };

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
  await importerEntreprisesProspect(
    db,
    [
      e(EI, { entrepreneurIndividuel: true }),
      e(SOCIETE),
      e(RGE, {
        sources: ['sirene', 'rge'],
        email: 'contact@exemple.fr',
        rge: {
          domaines: ['Chaudière bois'],
          organismes: ['qualibat'],
          valideJusquau: '2027-06-30',
        },
      }),
      e(AILLEURS, { departement: '75', codePostal: '75001', commune: 'PARIS' }),
    ],
    new Map(),
    T - J,
  );
});

describe('publierEntreprises', () => {
  it('sans réglage, ou réglage fermé : rien n’est mis en ligne', async () => {
    expect(await publierEntreprises(db, T)).toMatchObject({ publiees: 0, raison: 'fermee' });
    await ouvrir({ actif: false, parJour: 100, departements: [], indexerJusqua: 3 });
    expect(await publierEntreprises(db, T)).toMatchObject({ publiees: 0, raison: 'fermee' });
    expect((await etat(RGE)).etat).toBe('attente');
    expect(await lireFicheEntreprise(db, `x-${RGE}`, T)).toBeNull();
  });

  it('respecte le quota du jour, les fiches RGE d’abord, même relancée plusieurs fois', async () => {
    await ouvrir({ actif: true, parJour: 2, departements: [], indexerJusqua: 1 });
    expect(await publierEntreprises(db, T)).toMatchObject({ publiees: 2, indexables: 1 });
    expect(await publierEntreprises(db, T + 3600_000)).toMatchObject({
      publiees: 0,
      raison: 'quota_atteint',
    });
    expect(await etat(RGE)).toMatchObject({ etat: 'publiee', indexable: true });
    expect((await etat(EI)).etat).toBe('attente');
    // Le lendemain : la suite, jusqu'à épuisement.
    expect(await publierEntreprises(db, T + J)).toMatchObject({ publiees: 2 });
    expect(await publierEntreprises(db, T + 2 * J)).toMatchObject({
      publiees: 0,
      raison: 'plus_rien',
    });
  });

  it('n’ouvre que les départements choisis', async () => {
    await ouvrir({ actif: true, parJour: 50, departements: ['75'], indexerJusqua: 3 });
    expect(await publierEntreprises(db, T)).toMatchObject({ publiees: 1 });
    expect((await etat(AILLEURS)).etat).toBe('publiee');
    expect((await etat(RGE)).etat).toBe('attente');
  });

  it('seules les fiches indexables entrent dans le plan de site', async () => {
    await ouvrir({ actif: true, parJour: 50, departements: [], indexerJusqua: 1 });
    await publierEntreprises(db, T);
    expect(await nombreSitemapsEntreprises(db)).toBe(1);
    expect(await lireSitemapEntreprises(db, 0)).toEqual([
      { slug: `entreprise-7328-bordeaux-${RGE}`, jour: '2026-12-08' },
    ]);
    expect((await etat(SOCIETE)).indexable).toBe(false);
  });
});

describe('fiches en ligne par département et par métier (plan de site des grandes villes)', () => {
  it('comptées à la mise en ligne, décomptées au retrait', async () => {
    expect(await lireEntreprisesEnLigne(db, ['33', '75'])).toEqual({ '33': {}, '75': {} });
    await ouvrir({ actif: true, parJour: 50, departements: [], indexerJusqua: 1 });
    await publierEntreprises(db, T);
    expect(await lireEntreprisesEnLigne(db, ['33', '75', '13'])).toEqual({
      '33': { plombier: 3 },
      '75': { plombier: 1 },
      '13': {},
    });
    await retirerFicheEntreprise(db, SOCIETE, T + 1000);
    await retirerFicheEntreprise(db, SOCIETE, T + 2000);
    expect(await lireEntreprisesEnLigne(db, ['33'])).toEqual({ '33': { plombier: 2 } });
  });
});

describe('fiche publique et retrait', () => {
  beforeEach(async () => {
    await ouvrir({ actif: true, parJour: 50, departements: [], indexerJusqua: 1 });
    await publierEntreprises(db, T);
  });

  it('fiche en ligne : lisible par son adresse, sans coordonnées', async () => {
    const r = await lireFicheEntreprise(db, `entreprise-7328-bordeaux-${RGE}`, T);
    expect(r).toMatchObject({ fiche: { nom: 'ENTREPRISE 7328', indexable: true } });
    expect(JSON.stringify(r)).not.toContain('exemple.fr');
  });

  it('retrait : hors ligne, hors du plan de site, plus jamais contactée ni remise en ligne', async () => {
    expect(await retirerFicheEntreprise(db, RGE, T + 1000)).toEqual({
      issue: 'retiree',
      slug: `entreprise-7328-bordeaux-${RGE}`,
    });
    expect(await lireFicheEntreprise(db, `x-${RGE}`, T + 2000)).toBeNull();
    expect(await lireSitemapEntreprises(db, 0)).toEqual([]);
    const d = (await db.doc(chemins.entrepriseProspect(RGE)).get()).data()!;
    expect(d.contact).toBe('desinscrit');
    expect(d.retrait).toMatchObject({ origine: 'formulaire' });
    await importerEntreprisesProspect(
      db,
      [e(RGE, { sources: ['sirene', 'rge'], email: 'contact@exemple.fr' })],
      new Map(),
      T + J,
    );
    await publierEntreprises(db, T + J);
    expect((await etat(RGE)).etat).toBe('retiree');
    expect((await retirerFicheEntreprise(db, RGE, T + 2 * J)).issue).toBe('deja');
  });

  it('retrait : rien pour une entreprise inscrite, et bloqué au-delà du plafond du jour', async () => {
    await db.doc(chemins.entrepriseProspect(RGE)).update({ artisanId: 'a1' });
    expect(await retirerFicheEntreprise(db, RGE, T)).toEqual({ issue: 'inscrite' });
    await db.doc(chemins.entrepriseProspect(RGE)).update({ artisanId: FieldValue.delete() });
    await db
      .doc(chemins.statsProspection(new Date(T).toISOString().slice(0, 10)))
      .set({ retirees: 300 }, { merge: true });
    expect(await retirerFicheEntreprise(db, RGE, T)).toEqual({ issue: 'plafond' });
    expect((await etat(RGE)).etat).toBe('publiee');
  });

  it('entreprise fermée depuis : la fiche sort du site et du plan, et ne revient pas', async () => {
    await importerEntreprisesProspect(
      db,
      [e(RGE, { sources: ['sirene', 'rge'], email: 'contact@exemple.fr' })],
      new Map([[RGE, { verdict: 'fermee' as const }]]),
      T + J,
    );
    expect((await etat(RGE)).etat).toBe('retiree');
    expect(await lireFicheEntreprise(db, `x-${RGE}`, T + J)).toBeNull();
    expect(await lireSitemapEntreprises(db, 0)).toEqual([]);
    await publierEntreprises(db, T + 2 * J);
    expect((await etat(RGE)).etat).toBe('retiree');
  });

  it('annuaire : entreprises en ligne du métier à moins de 50 km, la plus proche d’abord', async () => {
    const BORDEAUX = { latitude: 44.8378, longitude: -0.5792 };
    const placer = (siret: string, geo: { latitude: number; longitude: number }) =>
      db
        .doc(chemins.entrepriseProspect(siret))
        .update({ geo, geohash: encoderGeohash(geo.latitude, geo.longitude) });
    const enLigne = (await db.collection('entreprisesProspect').get()).docs.filter(
      (d) => d.get('publication.etat') === 'publiee',
    );
    expect(enLigne.length).toBeGreaterThan(1);
    await placer(enLigne[0]!.id, { latitude: 44.9153, longitude: -0.2439 }); // Libourne
    await placer(enLigne[1]!.id, { latitude: 43.6045, longitude: 1.444 }); // Toulouse
    const metier = enLigne[0]!.get('metiers')[0] as string;
    const r = await listerEntreprisesProches(db, metier, BORDEAUX, T);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ distanceKm: 28, slug: expect.stringContaining(enLigne[0]!.id) });
    expect(JSON.stringify(r)).not.toContain('exemple.fr');
    expect(await listerEntreprisesProches(db, 'metier-inconnu', BORDEAUX, T)).toEqual([]);
  });

  it('entreprise inscrite depuis : la page renvoie vers sa vraie fiche', async () => {
    await db.doc(chemins.entrepriseProspect(RGE)).update({ artisanId: 'a1' });
    expect(await lireFicheEntreprise(db, `x-${RGE}`, T)).toEqual({ artisanId: 'a1' });
  });
});
