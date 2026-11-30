import { DELAI_SANS_REPONSE_MS } from '@ph/core/projets';
import type { EntreeSaisieProjet } from '@ph/core/schemas';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { chemins, collections } from '../src/chemins';
import {
  changerStatutProjet,
  cloturerProjetsEchus,
  cloturerSiEchus,
  prolongerProjets,
  recalculerProjets,
  choisirPartenaire,
  fichierPourDeposant,
  lireProjetsConfies,
  daterProjets,
  deciderProposition,
  enregistrerProjet,
  enregistrerProposition,
  entreprisesPourProjet,
  lireClientPourArtisanRetenu,
  lireProjetEquipe,
  lireProjetPublie,
  lireProjetsPublies,
  lirePropositionsArtisan,
  prevenirPropositionsSansReponse,
  suivreSignature,
  supprimerProjets,
} from '../src/serveur/projets';

let db: Firestore;
let t = Date.UTC(2026, 10, 29, 10);
const s = () => ({ db, horloge: () => t });
const LYON = { latitude: 45.76, longitude: 4.85 };

const saisie = (titre = 'Rénovation d’une salle de bains'): EntreeSaisieProjet => ({
  origine: 'plan',
  titre,
  description: 'Douche à l’italienne, meuble double vasque, faïence toute hauteur.',
  metier: 'plombier',
  metiersSecondaires: [],
  pointsCles: ['Logement occupé'],
  ville: 'Lyon',
  codePostal: '69003',
  budgetMinEuros: 8000,
  budgetMaxEuros: 12000,
  delai: 'de_1_a_3_mois',
  client: { nom: 'Mme Durand', telephone: '06 12 34 56 78', email: 'durand@exemple.fr' },
});

async function entreprise(id: string, metiers = ['plombier']) {
  await db.doc(chemins.artisan(id)).set({
    nomCommercial: `Entreprise ${id}`,
    metiers,
    statut: 'actif',
    proprietaireUid: `u-${id}`,
    description: 'x'.repeat(400),
    logoUrl: 'https://exemple.fr/logo.png',
    noteMoyenne: 4.6,
    nbAvis: 8,
    zoneIntervention: { centre: LYON, rayonKm: 30 },
  });
}

const proposer = (artisanId: string, numero: number, montant = 980_000) =>
  enregistrerProposition(s(), {
    artisanId,
    numero,
    mode: 'fichier',
    fichier: {
      storagePath: `projets/x/propositions/${artisanId}/devis.pdf`,
      nom: 'devis.pdf',
      taille: 10,
    },
    montantHtCentimes: montant,
    message: 'Disponible en janvier.',
  });

beforeAll(() => {
  db = getFirestore(appAdmin());
});

beforeEach(async () => {
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
  t = Date.UTC(2026, 10, 29, 10);
});

describe('projets à chiffrer (D95)', () => {
  it('numéros 1750 puis 1751 ; brouillon invisible ; aucune donnée du client dans le projet', async () => {
    const a = await enregistrerProjet(s(), { acteurUid: 'admin', saisie: saisie(), centre: LYON });
    const b = await enregistrerProjet(s(), {
      acteurUid: 'admin',
      saisie: saisie('Peinture'),
      centre: LYON,
    });
    expect([a.numero, b.numero]).toEqual([1750, 1751]);
    expect(await lireProjetPublie(db, 1750)).toBeNull();
    const doc = (await db.doc(chemins.projet(a.id)).get()).data()!;
    expect(JSON.stringify(doc)).not.toMatch(/Durand|06 12|exemple\.fr/);
    const client = (await db.doc(chemins.clientProjet(a.id)).get()).data()!;
    expect(client).toMatchObject({ nom: 'Mme Durand', telephone: '+33612345678' });
    const audit = await db.collection(collections.auditLog).get();
    expect(audit.docs.map((d) => d.get('action'))).toContain('adminCreerProjet');
  });

  it('publication, propositions, tri, décisions, client donné au seul retenu, commission', async () => {
    const { id } = await enregistrerProjet(s(), {
      acteurUid: 'admin',
      saisie: saisie(),
      centre: LYON,
    });
    const pub = await changerStatutProjet(s(), {
      acteurUid: 'admin',
      projetId: id,
      statut: 'ouvert',
    });
    expect(pub.premierePublication).toBe(true);
    expect((await lireProjetsPublies(db)).map((p) => p.numero)).toEqual([1750]);
    await entreprise('a1');
    await entreprise('a2', ['couvreur']);
    expect(
      (await entreprisesPourProjet(db, (await lireProjetPublie(db, 1750))!)).map(
        (e) => e.artisanId,
      ),
    ).toEqual(['a1']);

    const r1 = await proposer('a1', 1750);
    expect(r1.nouvelle).toBe(true);
    await proposer('a2', 1750, 1_100_000);
    // Remplacée tant qu'elle n'est pas présentée : le compteur ne bouge pas.
    expect((await proposer('a1', 1750, 950_000)).nouvelle).toBe(false);
    const fiche = (await lireProjetEquipe(db, id))!;
    expect(fiche.projet.nbPropositions).toBe(2);
    expect(fiche.propositions.map((p) => p.artisanId)).toEqual(['a1', 'a2']);
    expect(fiche.propositions[0]!.correspondance).toBeGreaterThan(
      fiche.propositions[1]!.correspondance,
    );

    await deciderProposition(s(), {
      acteurUid: 'admin',
      projetId: id,
      artisanId: 'a1',
      decision: 'transmise',
    });
    await expect(proposer('a1', 1750)).rejects.toThrow(/déjà été présentée/);
    expect(await lireClientPourArtisanRetenu(db, id, 'a1')).toBeNull();
    await deciderProposition(s(), {
      acteurUid: 'admin',
      projetId: id,
      artisanId: 'a1',
      decision: 'retenue',
    });
    expect(await lireClientPourArtisanRetenu(db, id, 'a1')).toMatchObject({ nom: 'Mme Durand' });
    expect(await lireClientPourArtisanRetenu(db, id, 'a2')).toBeNull();

    await suivreSignature(s(), {
      acteurUid: 'admin',
      projetId: id,
      artisanId: 'a1',
      etape: 'signee',
      montantSigneHtEuros: 10_000,
    });
    let sig = (await db.doc(chemins.proposition(id, 'a1')).get()).get('signature');
    expect(sig).toMatchObject({
      montantSigneHtCentimes: 1_000_000,
      commissionCentimes: 50_000,
      commissionStatut: 'a_venir',
    });
    await suivreSignature(s(), {
      acteurUid: 'admin',
      projetId: id,
      artisanId: 'a1',
      etape: 'premier_versement',
    });
    await suivreSignature(s(), {
      acteurUid: 'admin',
      projetId: id,
      artisanId: 'a1',
      etape: 'commission_versee',
    });
    sig = (await db.doc(chemins.proposition(id, 'a1')).get()).get('signature');
    expect(sig.commissionStatut).toBe('versee');

    await changerStatutProjet(s(), { acteurUid: 'admin', projetId: id, statut: 'cloture' });
    await expect(proposer('a2', 1750)).rejects.toThrow(/clôturé/);
    expect((await lirePropositionsArtisan(db, 'a1'))[0]).toMatchObject({
      numero: 1750,
      statut: 'retenue',
    });
  });

  it('sans réponse à J+7 : prévenu une seule fois', async () => {
    const { id } = await enregistrerProjet(s(), {
      acteurUid: 'admin',
      saisie: saisie(),
      centre: LYON,
    });
    await changerStatutProjet(s(), { acteurUid: 'admin', projetId: id, statut: 'ouvert' });
    await entreprise('a1');
    await proposer('a1', 1750);
    const envois: unknown[] = [];
    const notifier = async (n: unknown) => {
      envois.push(n);
    };
    expect(await prevenirPropositionsSansReponse({ ...s(), notifier })).toEqual({ prevenues: 0 });
    t += DELAI_SANS_REPONSE_MS + 1000;
    expect(await prevenirPropositionsSansReponse({ ...s(), notifier })).toEqual({ prevenues: 1 });
    expect(await prevenirPropositionsSansReponse({ ...s(), notifier })).toEqual({ prevenues: 0 });
    expect(envois[0]).toMatchObject({
      modele: 'projet-sans-reponse',
      destinataire: { uid: 'u-a1' },
    });
  });
});

describe('import : date de publication choisie sur les brouillons', () => {
  it('date groupée reprise à la publication ; refusée sur un projet publié', async () => {
    const a = await enregistrerProjet(s(), {
      acteurUid: 'adm',
      saisie: saisie('Isolation des combles perdus'),
      centre: LYON,
      datePrevueMs: t,
    });
    const b = await enregistrerProjet(s(), { acteurUid: 'adm', saisie: saisie(), centre: LYON });
    const hier = t - 24 * 3600 * 1000;
    expect(
      await daterProjets(s(), { acteurUid: 'adm', projetIds: [a.id, b.id], dateMs: hier }),
    ).toBe(2);
    await changerStatutProjet(s(), { acteurUid: 'adm', projetId: a.id, statut: 'ouvert' });
    const pa = (await db.doc(chemins.projet(a.id)).get()).data()!;
    expect(pa.publieLe.toMillis()).toBe(hier);
    expect(pa.datePrevue).toBeUndefined();
    await expect(
      daterProjets(s(), { acteurUid: 'adm', projetIds: [a.id, b.id], dateMs: t }),
    ).rejects.toThrow(/déjà publié/);
    // Date prévue plus tard que la publication : publié maintenant.
    await daterProjets(s(), { acteurUid: 'adm', projetIds: [b.id], dateMs: t + 3600_000 });
    await changerStatutProjet(s(), { acteurUid: 'adm', projetId: b.id, statut: 'ouvert' });
    expect((await db.doc(chemins.projet(b.id)).get()).get('publieLe').toMillis()).toBe(t);
    const audits = await db
      .collection(collections.auditLog)
      .where('action', '==', 'adminDaterProjet')
      .get();
    expect(audits.size).toBe(3);
  });
});

describe('projet confié par une entreprise (PRJ-11)', () => {
  it('relu par l’équipe, réponses filtrées, partenaire choisi par l’entreprise', async () => {
    await Promise.all(['depo', 'a1', 'a2', 'a3'].map((id) => entreprise(id)));
    const { id, numero } = await enregistrerProjet(s(), {
      acteurUid: 'u-depo',
      saisie: { ...saisie(), origine: 'partenaire' },
      centre: LYON,
      deposant: { artisanId: 'depo', nom: 'Entreprise depo' },
    });
    const brut = (await db.doc(chemins.projet(id)).get()).data()!;
    expect(brut).toMatchObject({ statut: 'brouillon', origine: 'partenaire', deposePar: 'depo' });
    await changerStatutProjet(s(), { acteurUid: 'adm', projetId: id, statut: 'ouvert' });
    // L'entreprise qui a confié le projet n'y répond pas elle-même.
    await expect(proposer('depo', numero)).rejects.toThrow(/confié ce projet/);
    await proposer('a1', numero);
    await proposer('a2', numero);
    await proposer('a3', numero);
    // Rien n'est visible avant que l'équipe présente une réponse.
    expect((await lireProjetsConfies(db, 'depo'))[0]!.reponses).toEqual([]);
    for (const a of ['a1', 'a2'])
      await deciderProposition(s(), {
        acteurUid: 'adm',
        projetId: id,
        artisanId: a,
        decision: 'transmise',
      });
    const [vu] = await lireProjetsConfies(db, 'depo');
    expect(vu!.reponses.map((r) => r.artisanId)).toEqual(['a1', 'a2']);
    expect(
      await fichierPourDeposant(db, { projetId: id, artisanId: 'a3', deposantId: 'depo' }),
    ).toBeNull();
    expect(
      await fichierPourDeposant(db, { projetId: id, artisanId: 'a1', deposantId: 'autre' }),
    ).toBeNull();
    expect(
      await fichierPourDeposant(db, { projetId: id, artisanId: 'a1', deposantId: 'depo' }),
    ).toMatchObject({ nom: 'devis.pdf' });
    // Réponse non présentée, ou autre entreprise : refusé.
    await expect(
      choisirPartenaire(s(), {
        acteurUid: 'u-depo',
        deposantId: 'depo',
        projetId: id,
        artisanId: 'a3',
      }),
    ).rejects.toThrow(/ne peut pas être choisie/);
    await expect(
      choisirPartenaire(s(), { acteurUid: 'u-x', deposantId: 'a1', projetId: id, artisanId: 'a2' }),
    ).rejects.toThrow();
    const r = await choisirPartenaire(s(), {
      acteurUid: 'u-depo',
      deposantId: 'depo',
      projetId: id,
      artisanId: 'a2',
    });
    expect(r.nonRetenues.sort()).toEqual(['a1', 'a3']);
    expect((await db.doc(chemins.projet(id)).get()).get('statut')).toBe('cloture');
    expect(await lireClientPourArtisanRetenu(db, id, 'a2')).toMatchObject({ nom: 'Mme Durand' });
    expect(await lireClientPourArtisanRetenu(db, id, 'a1')).toBeNull();
    await expect(
      choisirPartenaire(s(), {
        acteurUid: 'u-depo',
        deposantId: 'depo',
        projetId: id,
        artisanId: 'a1',
      }),
    ).rejects.toThrow(/déjà choisi/);
  });
});

describe('suppression groupée de projets', () => {
  it('brouillons et projets ouverts avec leurs réponses ; refusée si une signature est suivie', async () => {
    await entreprise('a1');
    const a = await enregistrerProjet(s(), { acteurUid: 'adm', saisie: saisie(), centre: LYON });
    const b = await enregistrerProjet(s(), { acteurUid: 'adm', saisie: saisie(), centre: LYON });
    const c = await enregistrerProjet(s(), { acteurUid: 'adm', saisie: saisie(), centre: LYON });
    for (const p of [b, c])
      await changerStatutProjet(s(), { acteurUid: 'adm', projetId: p.id, statut: 'ouvert' });
    await proposer('a1', b.numero);
    await proposer('a1', c.numero);
    await suivreSignature(s(), {
      acteurUid: 'adm',
      projetId: c.id,
      artisanId: 'a1',
      etape: 'signee',
    });
    await expect(
      supprimerProjets(s(), { acteurUid: 'adm', projetIds: [a.id, c.id] }),
    ).rejects.toThrow(/signature suivie/);
    expect((await db.doc(chemins.projet(a.id)).get()).exists).toBe(true);
    const r = await supprimerProjets(s(), { acteurUid: 'adm', projetIds: [a.id, b.id] });
    expect(r.supprimes).toBe(2);
    expect(r.fichiers).toEqual(['projets/x/propositions/a1/devis.pdf']);
    for (const id of [a.id, b.id]) {
      expect((await db.doc(chemins.projet(id)).get()).exists).toBe(false);
      expect((await db.doc(chemins.clientProjet(id)).get()).exists).toBe(false);
    }
    expect((await db.collection(chemins.propositions(b.id)).get()).size).toBe(0);
    const audits = await db
      .collection(collections.auditLog)
      .where('action', '==', 'adminSupprimerProjet')
      .get();
    expect(audits.size).toBe(2);
  });
});

describe('clôture automatique (7 jours, « Prolonger »)', () => {
  it('échéance à la publication, prolongation, clôture des échus seulement', async () => {
    const JOUR = 24 * 3600 * 1000;
    const a = await enregistrerProjet(s(), { acteurUid: 'adm', saisie: saisie(), centre: LYON });
    const b = await enregistrerProjet(s(), { acteurUid: 'adm', saisie: saisie(), centre: LYON });
    for (const p of [a, b])
      await changerStatutProjet(s(), { acteurUid: 'adm', projetId: p.id, statut: 'ouvert' });
    const fin = async (id: string) =>
      (
        (await db.doc(chemins.projet(id)).get()).get('clotureAutoLe') as { toMillis(): number }
      ).toMillis();
    expect(await fin(a.id)).toBe(t + 7 * JOUR);
    expect(await prolongerProjets(s(), { acteurUid: 'adm', projetIds: [b.id], jours: 3 })).toBe(1);
    expect(await fin(b.id)).toBe(t + 10 * JOUR);
    t += 8 * JOUR;
    expect(await cloturerProjetsEchus(s())).toBe(1);
    const pa = (await db.doc(chemins.projet(a.id)).get()).data()!;
    expect(pa.statut).toBe('cloture');
    expect(pa.clotureLe.toMillis()).toBe(t - JOUR);
    expect((await db.doc(chemins.projet(b.id)).get()).get('statut')).toBe('ouvert');
    await expect(
      prolongerProjets(s(), { acteurUid: 'adm', projetIds: [a.id], jours: 7 }),
    ).rejects.toThrow(/n’est pas ouvert/);
    // Rouvert : 7 nouveaux jours à partir de maintenant.
    await changerStatutProjet(s(), { acteurUid: 'adm', projetId: a.id, statut: 'ouvert' });
    expect(await fin(a.id)).toBe(t + 7 * JOUR);
  });
});

describe('projets publiés avant l’échéance automatique, recalcul des prix', () => {
  it('sans échéance enregistrée : publication + 7 jours ; recalcul des textes et du budget', async () => {
    const JOUR = 24 * 3600 * 1000;
    const a = await enregistrerProjet(s(), { acteurUid: 'adm', saisie: saisie(), centre: LYON });
    await changerStatutProjet(s(), { acteurUid: 'adm', projetId: a.id, statut: 'ouvert' });
    await db.doc(chemins.projet(a.id)).update({ clotureAutoLe: FieldValue.delete() });
    t += 6 * JOUR;
    expect(await cloturerProjetsEchus(s())).toBe(0);
    t += 2 * JOUR;
    expect(await cloturerProjetsEchus(s())).toBe(1);
    const r = await recalculerProjets(s(), {
      acteurUid: 'adm',
      projetIds: [a.id],
      calculer: (description, ville) =>
        description.startsWith('Douche')
          ? { description: `Refait à ${ville}`, budget: { minCentimes: 100, maxCentimes: 200 } }
          : null,
    });
    expect(r).toEqual({ maj: 1, ignores: [] });
    const p = (await db.doc(chemins.projet(a.id)).get()).data()!;
    expect(p).toMatchObject({
      description: 'Refait à Lyon',
      budgetMinCentimes: 100,
      budgetMaxCentimes: 200,
    });
  });
});

describe('clôture immédiate à la lecture', () => {
  it('les projets lus dont l’échéance est passée sont clôturés en base et dans la liste', async () => {
    const JOUR = 24 * 3600 * 1000;
    const a = await enregistrerProjet(s(), { acteurUid: 'adm', saisie: saisie(), centre: LYON });
    await changerStatutProjet(s(), { acteurUid: 'adm', projetId: a.id, statut: 'ouvert' });
    const lus = await lireProjetsPublies(db);
    expect(await cloturerSiEchus(s(), lus)).toEqual([]);
    t += 8 * JOUR;
    expect(await cloturerSiEchus(s(), lus)).toEqual([a.id]);
    expect(lus[0]!.statut).toBe('cloture');
    expect((await db.doc(chemins.projet(a.id)).get()).get('statut')).toBe('cloture');
  });
});
