import { encoderGeohash } from '@ph/core/geo';
import type { EntrepriseListe } from '@ph/core/prospection';
import { getFirestore, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { appAdmin, PROJET_EMULATEUR } from '../src/admin';
import { chemins, collections } from '../src/chemins';
import { appliquerEvenement } from '../src/serveur/notifications';
import { empreinteEmail, notifier, type Envoi } from '../src/serveur/notifications/notifier';
import {
  alerterProspects,
  autoriserEnvoiProspection,
  enregistrerModeleEmailAdmin,
  lireStatsParModele,
  importerEntreprisesProspect,
  lancerProspectionAdmin,
  lireConfigProspection,
  planifierProspection,
  prospectContactable,
  publierEntreprises,
  reserverEnvoiProspection,
  retirerFicheEntreprise,
} from '../src/serveur/prospection';

/**
 * Envois de prospection : rien n'entre en file ni ne part tant que l'interrupteur est sur arrêt ;
 * plafond du jour, séquence d'un email et deux relances, arrêt automatique sur les rebonds.
 */
let db: Firestore;
const J = 86_400_000;
// Mardi 8 décembre 2026, 10 h à Paris.
const T = Date.UTC(2026, 11, 8, 9);
const RGE = '73282932000074';
const SOCIETE = '55210055400013';
const EI = '40483304800022';
const SANS_EMAIL = '54205118000066';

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
  contact: 'a_verifier',
  email: `contact@e${siret.slice(0, 4)}.test`,
  ...s,
});

const planifiees: string[] = [];
const services = (maintenant: number) => {
  const s = {
    db,
    horloge: () => maintenant,
    planifier: async (x: { envoiId: string }) => void planifiees.push(x.envoiId),
  };
  return {
    db,
    horloge: () => maintenant,
    notifier: (n: Envoi) => notifier(s, n),
    nomMetier: () => 'Plombier',
  };
};
const fiche = async (siret: string) =>
  (await db.doc(chemins.entrepriseProspect(siret)).get()).data()!;
const envois = async () =>
  (await db.collection(collections.emails).get()).docs.map((d) => d.data());

beforeAll(() => {
  db = getFirestore(appAdmin());
});
beforeEach(async () => {
  planifiees.length = 0;
  await fetch(
    `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${PROJET_EMULATEUR}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
  const verifs = new Map([RGE, SOCIETE, EI].map((s) => [s, { verdict: 'contactable' as const }]));
  await importerEntreprisesProspect(
    db,
    [
      e(RGE, {
        sources: ['rge'],
        rge: { domaines: ['Isolation'], organismes: ['qualibat'], valideJusquau: '2027-12-31' },
      }),
      e(SOCIETE),
      e(EI, { entrepreneurIndividuel: true }),
      e(SANS_EMAIL, { contact: 'sans_email', email: undefined }),
    ],
    verifs,
    T - J,
  );
  await db.doc(chemins.configProspection()).set({
    actif: false,
    plafondJour: 200,
    monteeProgressive: false,
    publication: { actif: true, parJour: 100, departements: [], indexerJusqua: 3 },
  });
  await publierEntreprises(db, T - J);
});

describe('envois de prospection', () => {
  it('livrée éteinte : aucun email en file, ni par le passage horaire ni par notifier()', async () => {
    expect(await planifierProspection(services(T))).toEqual({
      planifies: 0,
      arretes: 0,
      raison: 'arret',
    });
    const res = await notifier(
      { db, horloge: () => T, planifier: async (x) => void planifiees.push(x.envoiId) },
      {
        modele: 'prospection-fiche',
        destinataire: { email: 'contact@e7328.test' },
        refObjet: chemins.entrepriseProspect(RGE),
        donnees: {},
      },
    );
    expect(res).toEqual({ ignores: { email: 'prospection_arretee' } });
    expect(await envois()).toHaveLength(0);
    expect(planifiees).toHaveLength(0);
    expect(await reserverEnvoiProspection(db, T)).toEqual({ autorise: false, raison: 'arret' });
  });

  it('`actif: true` écrit à la main, sans allumage par le propriétaire : toujours rien', async () => {
    await db.doc(chemins.configProspection()).set({ actif: true }, { merge: true });
    expect((await planifierProspection(services(T))).raison).toBe('arret');
    expect(await envois()).toHaveLength(0);
  });

  it('allumée : premiers contacts des entreprises contactables et en ligne, les plus complètes d’abord', async () => {
    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    const bilan = await planifierProspection(services(T));
    // Plafond 200 sur 7 passages restants : 29 places, 3 entreprises contactables.
    expect(bilan).toEqual({ planifies: 3, arretes: 0 });
    const file = await envois();
    expect(file.map((x) => x.modele)).toEqual(Array(3).fill('prospection-fiche'));
    expect(file.every((x) => x.categorie === 'prospection' && x.statut === 'en_file')).toBe(true);
    expect(file.find((x) => x.refObjet.endsWith(RGE))!.donnees).toMatchObject({
      metier: 'plombier',
      ville: 'Bordeaux',
      rge: true,
      sourceAdeme: true,
      lien: `/entreprises/entreprise-7328-bordeaux-${RGE}`,
    });
    const f = await fiche(RGE);
    expect(f.sequence.etape).toBe(1);
    expect(f.aContacterLe.toMillis()).toBe(T + 5 * J);
    expect((await fiche(SANS_EMAIL)).aContacterLe).toBeUndefined();
    const jour = await db.doc(chemins.statsProspection('2026-12-08')).get();
    expect(jour.data()).toMatchObject({ planifies: 3, contactees: 3 });
    const total = (await db.doc(chemins.statsProspection('total')).get()).data()!;
    expect(total).toMatchObject({ importees: 4, contactees: 3 });
    expect(total.parDepartement['33']).toEqual({ importees: 4, contactees: 3 });
    expect(total.parMetier.plombier).toEqual({ importees: 4, contactees: 3 });
    // Rejoué dans l'heure : personne n'est contacté deux fois.
    expect((await planifierProspection(services(T + 60_000))).planifies).toBe(0);
    expect(await envois()).toHaveLength(3);
  });

  it('demandes des 7 derniers jours du département : le vrai nombre est dans l’email, rien sous le seuil', async () => {
    const demande = (codePostal: string, il: number, statut = 'nouvelle') =>
      db.collection(collections.demandes).add({
        adresseChantier: { codePostal },
        statut,
        createdAt: new Date(T - il),
      });
    for (let i = 0; i < 6; i++) await demande('33000', i * J);
    await demande('33000', 8 * J); // plus vieille que 7 jours
    await demande('33000', J, 'spam');
    for (let i = 0; i < 9; i++) await demande('75011', J); // autre département
    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    await planifierProspection(services(T));
    const d = (await envois())[0]!.donnees;
    expect(d).toMatchObject({ demandesSemaine: 6, departement: '33' });
    // Aucune donnée du client n'entre dans l'email.
    expect(JSON.stringify(d)).not.toContain('75011');
  });

  it('vrai projet ouvert dans le département et le métier : il est dans l’email, jamais deux fois', async () => {
    const projet = (numero: number, s: Record<string, unknown> = {}) =>
      db
        .collection(collections.projets)
        .doc(`p${numero}`)
        .set({
          numero,
          statut: 'ouvert',
          origine: 'equipe',
          titre: 'Rénovation d’une salle de bain',
          description:
            'Dépose de la baignoire, pose d’une douche à l’italienne et d’un meuble vasque.',
          metier: 'plombier',
          ville: 'Bordeaux',
          codePostal: '33000',
          geo: { latitude: 44.84, longitude: -0.58 },
          budgetMinCentimes: 800_000,
          budgetMaxCentimes: 1_200_000,
          delai: 'sous_1_mois',
          publieLe: Timestamp.fromMillis(T - J),
          clotureAutoLe: Timestamp.fromMillis(T + 30 * J),
          createdAt: Timestamp.fromMillis(T - J),
          ...s,
        });
    await projet(1750);
    await projet(1751, { codePostal: '75011', ville: 'Paris' });
    await projet(1752, { metier: 'couvreur' });
    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    // Canal « projets » fermé : aucune page de projet en ligne, donc aucun projet dans l'email.
    await db.doc(chemins.configProspection()).set({ plafondJour: 7 }, { merge: true });
    await planifierProspection(services(T));
    expect((await envois())[0]!.donnees.projet).toBeUndefined();

    await db.doc(chemins.configFlags()).set({ valeurs: { projetsGratuits: true } });
    await db.doc(chemins.configProspection()).set({ plafondJour: 200 }, { merge: true });
    await planifierProspection(services(T + 3_600_000));
    const avec = (await envois()).filter((x) => x.donnees.projet);
    expect(avec.length).toBeGreaterThan(0);
    expect(avec[0]!.donnees).toMatchObject({
      projet: { titre: 'Rénovation d’une salle de bain', lieu: 'Bordeaux (33)' },
      lienProjet: '/pro/projets/1750',
    });
    // Aucune donnée du client, aucun autre champ du projet.
    expect(Object.keys(avec[0]!.donnees.projet).sort()).toEqual([
      'budget',
      'delai',
      'lieu',
      'titre',
    ]);
    const siret = (avec[0]!.refObjet as string).split('/')[1]!;
    expect((await fiche(siret)).sequence.projets).toEqual([1750]);
    // Relance : le même projet n'est pas remontré, et aucun autre ne correspond.
    await planifierProspection(services(T + 6 * J + 3_600_000));
    const relance = (await envois()).find(
      (x) => x.modele === 'prospection-relance-1' && x.refObjet.endsWith(siret),
    )!;
    expect(relance.donnees.projet).toBeUndefined();
  });

  it('alerte : un projet publié prévient les entreprises du métier à moins de 50 km, une fois', async () => {
    const BORDEAUX = { latitude: 44.8378, longitude: -0.5792 };
    await db
      .collection(collections.projets)
      .doc('p1750')
      .set({
        numero: 1750,
        statut: 'ouvert',
        origine: 'equipe',
        titre: 'Rénovation d’une salle de bain',
        description:
          'Dépose de la baignoire, pose d’une douche à l’italienne et d’un meuble vasque.',
        metier: 'plombier',
        ville: 'Bordeaux',
        codePostal: '33000',
        geo: BORDEAUX,
        delai: 'sous_1_mois',
        publieLe: Timestamp.fromMillis(T - J),
        clotureAutoLe: Timestamp.fromMillis(T + 30 * J),
        createdAt: Timestamp.fromMillis(T - J),
      });
    const placer = (siret: string, geo: { latitude: number; longitude: number }) =>
      db
        .doc(chemins.entrepriseProspect(siret))
        .update({ geo, geohash: encoderGeohash(geo.latitude, geo.longitude) });
    await placer(RGE, { latitude: 44.9153, longitude: -0.2439 }); // Libourne, 28 km
    await placer(SOCIETE, { latitude: 43.6045, longitude: 1.444 }); // Toulouse, 210 km
    await placer(EI, BORDEAUX);
    await db.doc(chemins.entrepriseProspect(EI)).update({ contact: 'opposition' });
    await db.doc(chemins.configFlags()).set({ valeurs: { projetsGratuits: true } });

    // Interrupteur sur arrêt : rien, pas même une lecture des entreprises.
    expect(await alerterProspects(services(T), 'p1750')).toEqual({ alertees: 0, raison: 'arret' });
    expect(await envois()).toHaveLength(0);

    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    expect(await alerterProspects(services(T), 'p1750')).toEqual({ alertees: 1 });
    const [alerte] = await envois();
    expect(alerte).toMatchObject({
      modele: 'prospection-demande',
      categorie: 'prospection',
      refObjet: chemins.entrepriseProspect(RGE),
    });
    expect(alerte!.donnees).toMatchObject({
      distanceKm: 28,
      lienProjet: '/pro/projets/1750',
      projet: { lieu: 'Bordeaux (33)' },
    });
    expect((await fiche(RGE)).alerte).toMatchObject({ nombre: 1, projets: [1750] });
    // La séquence d'emails n'est pas touchée par l'alerte, et ne remontrera pas ce projet.
    expect((await fiche(RGE)).sequence).toBeUndefined();
    // Déclencheur rejoué : personne n'est prévenu deux fois.
    expect(await alerterProspects(services(T + 60_000), 'p1750')).toEqual({ alertees: 0 });
    expect(await envois()).toHaveLength(1);
    // Alerte annulée au départ (arrêt) : la séquence n'est pas modifiée.
    await db.doc(chemins.configProspection()).set({ actif: false }, { merge: true });
    const enFile = (await db.collection(collections.emails).get()).docs[0]!;
    expect(
      await autoriserEnvoiProspection(
        db,
        { id: enFile.id, refObjet: chemins.entrepriseProspect(RGE), modele: 'prospection-demande' },
        T + 1000,
      ),
    ).toBe(false);
    expect((await fiche(RGE)).sequence).toBeUndefined();
    const stats = (await db.doc(chemins.statsProspection('total')).get()).data()!;
    expect(stats.alertes).toBe(1);
  });

  it('séquence : relance à J+5, dernière à J+12, puis plus rien', async () => {
    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    await planifierProspection(services(T));
    expect((await planifierProspection(services(T + 2 * J))).planifies).toBe(0);
    // J+5 tombe un dimanche : la relance part le lundi.
    expect((await planifierProspection(services(T + 5 * J))).raison).toBe('hors_creneau');
    expect((await planifierProspection(services(T + 6 * J))).planifies).toBe(3);
    expect((await planifierProspection(services(T + 13 * J))).planifies).toBe(3);
    expect((await planifierProspection(services(T + 30 * J))).planifies).toBe(0);
    const modeles = (await envois()).filter((x) => x.refObjet.endsWith(RGE)).map((x) => x.modele);
    expect(modeles.sort()).toEqual([
      'prospection-fiche',
      'prospection-relance-1',
      'prospection-relance-2',
    ]);
    expect((await fiche(RGE)).aContacterLe).toBeUndefined();
  });

  it('condition « pas cliqué » : l’étape est sautée pour ceux qui ont cliqué, les autres la reçoivent', async () => {
    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    await db.doc(chemins.configProspection()).set(
      {
        sequence: [
          { modele: 'prospection-fiche', puisJours: 5 },
          { modele: 'prospection-relance-1', puisJours: 7, condition: 'pas_clique' },
          { modele: 'prospection-relance-2' },
        ],
      },
      { merge: true },
    );
    await planifierProspection(services(T));
    // L'entreprise RGE a cliqué sur le premier email.
    const idRge = (await fiche(RGE)).sequence.dernierEmailId as string;
    await db
      .collection(collections.emails)
      .doc(idRge)
      .update({ cliqueLe: Timestamp.fromMillis(T + J) });
    expect((await planifierProspection(services(T + 6 * J))).planifies).toBe(2);
    expect((await fiche(RGE)).sequence.etape).toBe(2);
    expect((await planifierProspection(services(T + 20 * J))).planifies).toBe(3);
    const mesModeles = (await envois())
      .filter((m) => m.refObjet.endsWith(RGE))
      .map((m) => m.modele);
    expect(mesModeles.sort()).toEqual(['prospection-fiche', 'prospection-relance-2']);
  });

  it('cible : seuls les premiers contacts du bon département et du bon métier partent ; les relances continuent', async () => {
    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    const cible = (departements: string[], metiers: string[]) =>
      db
        .doc(chemins.configProspection())
        .set({ cible: { departements, metiers } }, { merge: true });
    await cible(['69'], []);
    expect((await planifierProspection(services(T))).planifies).toBe(0);
    await cible(['33'], ['peintre']);
    expect((await planifierProspection(services(T))).planifies).toBe(0);
    expect(await envois()).toHaveLength(0);
    await cible(['33'], ['plombier']);
    expect((await planifierProspection(services(T))).planifies).toBe(3);
    // La cible change : les entreprises déjà contactées reçoivent quand même leur relance.
    await cible(['69'], []);
    expect((await planifierProspection(services(T + 6 * J))).planifies).toBe(3);
  });

  it('test A/B de l’objet : variante figée sur l’email, comptée à part, seulement si un objet B existe', async () => {
    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    await enregistrerModeleEmailAdmin(
      { db, horloge: () => T },
      {
        acteurUid: 'a1',
        nom: 'prospection-fiche',
        contenu: {
          sujet: 'La fiche de {{nom}}',
          sujetB: 'Votre fiche est en ligne, {{nom}}',
          preheader: 'Reprenez-la ou faites-la supprimer',
          style: { accent: '#0a6650', bouton: '#0a6650' },
          blocs: [
            { type: 'titre', texte: 'Bonjour {{nom}}' },
            { type: 'bouton', texte: 'Voir ma fiche', url: '{{lien}}' },
          ],
        },
        motif: 'Test A/B',
      },
    );
    await planifierProspection(services(T));
    const docs = (await db.collection(collections.emails).get()).docs;
    for (const d of docs)
      await autoriserEnvoiProspection(
        db,
        { id: d.id, refObjet: d.get('refObjet'), modele: d.get('modele') },
        T,
      );
    const apres = (await db.collection(collections.emails).get()).docs;
    const b = apres.filter((d) => d.get('abSujet') === 'B').length;
    expect(apres.every((d) => ['A', 'B'].includes(d.get('abSujet')))).toBe(true);
    const stats = await lireStatsParModele(db);
    expect(stats['prospection-fiche']!.envoyes).toBe(docs.length);
    expect(stats['prospection-fiche:B']?.envoyes ?? 0).toBe(b);
  });

  it('sans objet B : aucune variante, aucun compteur B', async () => {
    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    await planifierProspection(services(T));
    const d = (await db.collection(collections.emails).get()).docs[0]!;
    await autoriserEnvoiProspection(
      db,
      { id: d.id, refObjet: d.get('refObjet'), modele: d.get('modele') },
      T,
    );
    expect(
      (await db.collection(collections.emails).doc(d.id).get()).get('abSujet'),
    ).toBeUndefined();
    expect(Object.keys(await lireStatsParModele(db))).toEqual(['prospection-fiche']);
  });

  it('en cours de séquence : fiche supprimée ou adresse désabonnée, la suite ne part pas', async () => {
    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    await planifierProspection(services(T));
    await retirerFicheEntreprise(db, RGE, T + J);
    await db
      .collection(collections.suppressions)
      .doc(empreinteEmail('contact@e5521.test'))
      .set({ motif: 'demande' });
    expect(await prospectContactable(db, chemins.entrepriseProspect(RGE))).toBe(false);
    const bilan = await planifierProspection(services(T + 6 * J));
    expect(bilan).toEqual({ planifies: 1, arretes: 1 });
    expect((await fiche(SOCIETE)).contact).toBe('desinscrit');
    expect((await envois()).filter((x) => x.modele === 'prospection-relance-1')).toHaveLength(1);
  });

  it('arrêt entre la mise en file et le départ : rien ne part, l’étape n’est pas sautée', async () => {
    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    await planifierProspection(services(T));
    expect((await fiche(RGE)).sequence.etape).toBe(1);
    await db.doc(chemins.configProspection()).set({ actif: false }, { merge: true });
    const enFile = (await db.collection(collections.emails).get()).docs.find(
      (d) => d.get('refObjet') === chemins.entrepriseProspect(RGE),
    )!;
    expect(
      await autoriserEnvoiProspection(
        db,
        { id: enFile.id, refObjet: chemins.entrepriseProspect(RGE) },
        T + 1000,
      ),
    ).toBe(false);
    const f = await fiche(RGE);
    expect(f.sequence).toBeUndefined();
    expect(f.aContacterLe.toMillis()).toBeLessThan(Date.UTC(2020, 0, 1));
    // Éteinte : le passage horaire ne touche à rien.
    expect(await planifierProspection(services(T + 3_600_000))).toMatchObject({ planifies: 0 });
    expect((await fiche(RGE)).aContacterLe).toBeDefined();
  });

  it('plafond du jour : réparti sur les heures, jamais dépassé au départ', async () => {
    await db.doc(chemins.configProspection()).set({ plafondJour: 2 }, { merge: true });
    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    expect((await planifierProspection(services(T))).planifies).toBe(1);
    expect((await planifierProspection(services(T + 3_600_000))).planifies).toBe(1);
    expect((await planifierProspection(services(T + 7_200_000))).raison).toBe('plafond');
    expect(await reserverEnvoiProspection(db, T)).toEqual({ autorise: true });
    expect(await reserverEnvoiProspection(db, T)).toEqual({ autorise: true });
    expect(await reserverEnvoiProspection(db, T)).toEqual({ autorise: false, raison: 'plafond' });
  });

  it('trop d’adresses en erreur : la machine s’éteint seule et le reste de la file ne part pas', async () => {
    await lancerProspectionAdmin(
      { db, horloge: () => T - 1000 },
      { acteurUid: 'proprio', motif: 'Lancement' },
    );
    await planifierProspection(services(T));
    const file = await db.collection(collections.emails).get();
    await file.docs[0]!.ref.update({ fournisseurId: 'f-1', statut: 'envoye' });
    await db
      .doc(chemins.statsProspection('2026-12-08'))
      .set({ envoyes: 40, rebonds: 9 }, { merge: true });
    await appliquerEvenement({ db, horloge: () => T + 1000 }, 'f-1', 'rebond', empreinteEmail);
    const config = await lireConfigProspection(db);
    expect(config.actif).toBe(false);
    expect(config.arretAuto).toMatchObject({ motif: 'rebonds' });
    const siret = (file.docs[0]!.get('refObjet') as string).split('/')[1]!;
    expect((await fiche(siret)).contact).toBe('rebond');
    expect(await reserverEnvoiProspection(db, T + 2000)).toEqual({
      autorise: false,
      raison: 'arret',
    });
    expect((await planifierProspection(services(T + 3_600_000))).raison).toBe('arret');
  });
});
