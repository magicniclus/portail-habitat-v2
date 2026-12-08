import type { EntrepriseListe } from '@ph/core/prospection';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { chemins } from '../src/chemins';
import {
  importerEntreprisesProspect,
  lireFicheEntreprise,
  lireSitemapEntreprises,
  marquerEntrepriseInscrite,
  publierEntreprises,
} from '../src/serveur/prospection';

/** Une entreprise de la liste s'inscrit : sa fiche à revendiquer cède la place à sa vraie fiche. */
let db: Firestore;
const T = Date.UTC(2026, 11, 8, 3);
// Deux établissements de la même entreprise (même SIREN), et une autre entreprise.
const SIEGE = '73282932000074';
const AGENCE = '73282932000082';
const AUTRE = '55210055400013';

const e = (siret: string): EntrepriseListe => ({
  siret,
  siren: siret.slice(0, 9),
  nom: `ENTREPRISE ${siret.slice(-4)}`,
  codePostal: '33000',
  commune: 'BORDEAUX',
  departement: '33',
  metiers: ['plombier'],
  metierPrincipal: 'plombier',
  sources: ['sirene'],
  entrepreneurIndividuel: false,
  contact: 'sans_email',
});

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
  await importerEntreprisesProspect(db, [e(SIEGE), e(AGENCE), e(AUTRE)], new Map(), T);
  await db.doc(chemins.configProspection()).set({
    actif: false,
    publication: { actif: true, parJour: 100, departements: [], indexerJusqua: 3 },
  });
  await publierEntreprises(db, T);
});

describe('inscription d’une entreprise de la liste', () => {
  it('rattache tous ses établissements, les sort des plans de site, compte la validation', async () => {
    expect(await lireSitemapEntreprises(db, 0)).toHaveLength(3);
    const n = await marquerEntrepriseInscrite(db, SIEGE.slice(0, 9), 'art1', true, T + 1000);
    expect(n).toBe(2);
    for (const siret of [SIEGE, AGENCE]) {
      const d = await db.doc(chemins.entrepriseProspect(siret)).get();
      expect(d.get('artisanId')).toBe('art1');
      expect(d.get('valideLe').toMillis()).toBe(T + 1000);
      expect(d.get('publication.indexable')).toBe(false);
    }
    const plan = await lireSitemapEntreprises(db, 0);
    expect(plan).toHaveLength(1);
    expect(plan[0]!.slug).toContain(AUTRE);
    expect(await lireFicheEntreprise(db, `x-${SIEGE}`, T + 2000)).toEqual({ artisanId: 'art1' });
    const total = await db.doc(chemins.statsProspection('total')).get();
    expect(total.get('validees')).toBe(1);
    expect(total.get('parDepartement')['33']).toMatchObject({ importees: 3, validees: 1 });
  });

  it('rejouée : ne compte pas deux fois', async () => {
    await marquerEntrepriseInscrite(db, SIEGE.slice(0, 9), 'art1', true, T + 1000);
    expect(await marquerEntrepriseInscrite(db, SIEGE.slice(0, 9), 'art1', true, T + 5000)).toBe(0);
    expect((await db.doc(chemins.statsProspection('total')).get()).get('validees')).toBe(1);
  });

  it('fiche créée par l’équipe, pas encore reprise par l’artisan : rattachée sans validation', async () => {
    await marquerEntrepriseInscrite(db, AUTRE.slice(0, 9), 'art2', false, T + 1000);
    const d = await db.doc(chemins.entrepriseProspect(AUTRE)).get();
    expect(d.get('artisanId')).toBe('art2');
    expect(d.get('valideLe')).toBeUndefined();
    expect((await db.doc(chemins.statsProspection('total')).get()).get('validees')).toBeUndefined();
  });

  it('entreprise absente de la liste : rien à faire', async () => {
    expect(await marquerEntrepriseInscrite(db, '123456789', 'art3', true, T)).toBe(0);
  });
});
