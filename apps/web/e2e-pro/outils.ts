import { randomUUID } from 'node:crypto';
import { chemins, collections } from '@ph/firebase/chemins';
import { expect, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import Stripe from 'stripe';

/** Mot de passe des comptes du seed (`SEED_MOT_DE_PASSE`, émulateur seulement). */
export const MOT_DE_PASSE = process.env.SEED_MOT_DE_PASSE ?? 'MotDePasse-e2e-2026';

/** Petit PDF valide pour les dépôts de documents. */
export const PDF = {
  name: 'attestation.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF'),
};

/** Image PNG valide de 1 × 1 px (logo, photos de chantier). */
export const png = (nom: string) => ({
  name: nom,
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    'base64',
  ),
});

export const COMPTES = {
  proprio: 'proprio@test.local',
  collab: 'collab@test.local',
  compta: 'compta@test.local',
} as const;

export async function connecter(
  page: Page,
  email: string,
  suite = '/pro/tableau-de-bord',
  espace: 'pro' | 'admin' = 'pro',
  /** Adresse attendue après connexion, si la page de suite redirige aussitôt ailleurs. */
  arrivee: RegExp = new RegExp(suite.replace(/[/?]/g, '\\$&')),
) {
  await page.goto(`/connexion?espace=${espace}&suite=${encodeURIComponent(suite)}`);
  await page.getByLabel(/^Email/).fill(email);
  await page.getByLabel(/^Mot de passe/).fill(MOT_DE_PASSE);
  await page.getByRole('button', { name: 'Me connecter' }).click();
  await expect(page).toHaveURL(arrivee, { timeout: 15_000 });
}

/** Admin SDK sur l'émulateur (variables héritées de `firebase emulators:exec`). */
export async function admin() {
  const [{ getApps, initializeApp }, { getAuth }, { getFirestore, Timestamp }] = await Promise.all([
    import('firebase-admin/app'),
    import('firebase-admin/auth'),
    import('firebase-admin/firestore'),
  ]);
  const app = getApps()[0] ?? initializeApp({ projectId: 'demo-portail-travaux' });
  return { auth: getAuth(app), db: getFirestore(app), Timestamp };
}

/** Entreprise active d'un compte du seed. */
export async function entrepriseDe(email: string): Promise<string> {
  const { auth, db } = await admin();
  const uid = (await auth.getUserByEmail(email)).uid;
  return (await db.doc(chemins.user(uid)).get()).get('entrepriseActive') as string;
}

/** Nouvelle demande proposée à l'entreprise (comme le ferait le matching, lot 12). */
export async function proposerDemande(
  artisanId: string,
  partenaire = false,
): Promise<{ reference: string; demandeId: string }> {
  const { db, Timestamp } = await admin();
  const code = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, 'X');
  const reference = `PT-${code}`;
  const demandeId = randomUUID().replaceAll('-', '').slice(0, 20);
  await db.doc(chemins.demande(demandeId)).set({
    reference,
    statut: 'en_attribution',
    createdAt: Timestamp.now(),
    prestationId: 'peinture',
    contact: {
      prenom: 'Hélène',
      nom: 'Marty',
      email: 'helene@test.local',
      telephone: '+33612345678',
    },
    adresseChantier: { ville: 'Floirac', codePostal: '33270' },
    precisions: 'Peinture du séjour, 30 m².',
    estimation: { minCentimes: 150_000, maxCentimes: 250_000 },
    ...(partenaire
      ? {
          source: 'partenaire',
          qualification: { niveau: 'A', score: 100, telephoneVerifie: true },
          aides: {
            eligibilite: 'eligible',
            trancheRevenus: 'jaune',
            montantEstimeCentimes: 180_000,
            dispositifs: ['MaPrimeRenov'],
            mention: 'indicatif',
          },
        }
      : {}),
  });
  await db.doc(chemins.attribution(demandeId, artisanId)).set({
    schemaVersion: 1,
    artisanId,
    demandeId,
    statut: 'proposee',
    exclusive: false,
    proposeeLe: Timestamp.now(),
    coordonneesDebloquees: false,
    scoreMatching: 80,
  });
  return { reference, demandeId };
}

/**
 * Donne `n` sièges libres à l'entreprise (donnée de test : en production seul le webhook Stripe
 * écrit `siegesMax`) ; renvoie la remise en l'état.
 */
export async function siegesLibres(artisanId: string, n: number): Promise<() => Promise<void>> {
  const { db, Timestamp } = await admin();
  const ref = db.doc(chemins.artisan(artisanId));
  const avant = (await ref.get()).get('siegesMax') as number;
  const membres = (await db.doc(chemins.membre(artisanId, '_')).parent.get()).size;
  const invitations = await db
    .doc(`invitations/_`)
    .parent.where('artisanId', '==', artisanId)
    .where('statut', '==', 'envoyee')
    .where('expireLe', '>', Timestamp.now())
    .get();
  await ref.update({ siegesMax: membres + invitations.size + n });
  return async () => {
    await ref.update({ siegesMax: avant });
  };
}

/** Liens secrets des envois capturés par l'émulateur (`capturesEmulateur`) contenant `motif`. */
export async function liensEnvoyes(motif: string): Promise<string[]> {
  const hote = process.env.FIRESTORE_EMULATOR_HOST ?? 'localhost:8080';
  const liens: string[] = [];
  let page = '';
  do {
    const r = await fetch(
      `http://${hote}/v1/projects/demo-portail-travaux/databases/(default)/documents/capturesEmulateur?pageSize=300${page ? `&pageToken=${page}` : ''}`,
      { headers: { Authorization: 'Bearer owner' } },
    );
    const d = (await r.json()) as {
      nextPageToken?: string;
      documents?: {
        fields: { secrets?: { mapValue: { fields?: Record<string, { stringValue: string }> } } };
      }[];
    };
    for (const doc of d.documents ?? [])
      liens.push(doc.fields.secrets?.mapValue.fields?.lien?.stringValue ?? '');
    page = d.nextPageToken ?? '';
  } while (page);
  return liens.filter((l) => l.includes(motif));
}

/** Email du propriétaire d'une entreprise du seed ayant cette formule (autre que les comptes fixes). */
export async function proprietaireAvecPlan(plan: 'gratuit' | 'fiche_pro' | 'tout_inclus') {
  const { auth, db } = await admin();
  const artisans = db.doc(chemins.artisan('_')).parent;
  const r = await artisans
    .where('droits.formule', '==', plan)
    .where('nbMembres', '>=', 1)
    .limit(10)
    .get();
  for (const d of r.docs) {
    const uid = d.get('proprietaireUid') as string | undefined;
    if (uid && !Object.values(COMPTES).some((e) => uid.includes(e.split('@')[0]!)))
      return (await auth.getUser(uid)).email!;
  }
  throw new Error(`Aucune entreprise ${plan} dans le seed`);
}

/** Avis publié pour l'entreprise ; renvoie le nom affiché (unique) pour le retrouver. */
export async function publierAvis(artisanId: string, statut = 'publie'): Promise<string> {
  const { db, Timestamp } = await admin();
  const nomAffiche = `Client ${Math.random().toString(36).slice(2, 7)}`;
  const id = randomUUID().replaceAll('-', '').slice(0, 20);
  if (statut === 'en_attente')
    await db.doc(`${chemins.avis(id)}/prive/auteur`).set({
      schemaVersion: 1,
      auteurEmail: `${nomAffiche.replace(' ', '.').toLowerCase()}@test.local`,
      ipHash: `ip-${id}`,
    });
  await db.doc(chemins.avis(id)).set({
    schemaVersion: 1,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    artisanId,
    nomAffiche,
    note: 5,
    criteres: {},
    pointsPositifs: [],
    texte: 'Travail soigné, équipe ponctuelle.',
    photos: [],
    typeTravaux: 'Peinture',
    finChantier: '2026-08',
    certificationAcceptee: true,
    preuve: { type: 'aucune' },
    statut,
    ...(statut === 'publie' ? { publieLe: Timestamp.now() } : {}),
  });
  return nomAffiche;
}

/** Compte pro jetable (sans entreprise) pour les réglages qui changent la connexion. */
export async function nouveauComptePro(prefixe: string): Promise<string> {
  const { auth, db, Timestamp } = await admin();
  const email = `${prefixe}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@test.local`;
  const { uid } = await auth.createUser({
    email,
    emailVerified: true,
    password: MOT_DE_PASSE,
    displayName: 'Jeanne Jetable',
  });
  await db.doc(chemins.user(uid)).set({
    schemaVersion: 1,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    roles: ['artisan'],
    email,
    emailVerifie: true,
    entreprises: [],
    fournisseurs: ['password'],
    origine: 'onboarding_pro',
    statut: 'actif',
  });
  return email;
}

/** Événement Stripe signé avec le secret de test du serveur e2e, envoyé au webhook. */
export async function webhookStripe(
  request: APIRequestContext,
  evenement: { id: string; type: string; created?: number; data: { object: unknown } },
) {
  const corps = JSON.stringify({ created: Math.floor(Date.now() / 1000), ...evenement });
  const signature = Stripe.webhooks.generateTestHeaderString({
    payload: corps,
    secret: 'whsec_e2e_local',
  });
  const r = await request.post('/api/stripe/webhook', {
    data: corps,
    headers: { 'content-type': 'application/json', 'stripe-signature': signature },
  });
  return { status: r.status(), corps: (await r.json()) as { resultat?: string } };
}

/** Active ou coupe un flag global (`config/flags`) ; renvoie la remise en l'état. */
export async function flagGlobal(nom: string, valeur: boolean): Promise<() => Promise<void>> {
  const { db } = await admin();
  const ref = db.doc(chemins.configFlags());
  // Même format que l'admin (`valeurs.<nom>`), lu par le site.
  const avant = (await ref.get()).get(`valeurs.${nom}`) as boolean | undefined;
  await ref.set({ valeurs: { [nom]: valeur } }, { merge: true });
  return async () => {
    await ref.set({ valeurs: { [nom]: avant ?? false } }, { merge: true });
  };
}

/** Solde de crédits de l'entreprise (donnée de test : en production seuls achats et débits l'écrivent). */
export async function soldeCredits(artisanId: string, solde?: number): Promise<number> {
  const { db, Timestamp } = await admin();
  const ref = db.doc(chemins.portefeuille(artisanId));
  if (solde !== undefined)
    await ref.set(
      {
        schemaVersion: 1,
        soldeCredits: solde,
        creditsInclusMois: 0,
        creditsInclusRestants: 0,
        updatedAt: Timestamp.now(),
      },
      { merge: true },
    );
  return (await ref.get()).get('soldeCredits') as number;
}

/** Appel d'offres ouvert depuis 2 h auquel l'entreprise est invitée (comme le ferait le matching). */
export async function appelOffresInvite(
  artisanId: string,
  p: { nbDeblocages?: number } = {},
): Promise<{ id: string; titre: string }> {
  const { db, Timestamp } = await admin();
  const id = `e2e-ao-${randomUUID().slice(0, 8)}`;
  const titre = `Peinture du séjour ${id.slice(-4)} à Floirac`;
  const ouvertLe = Timestamp.fromMillis(Date.now() - 2 * 3_600_000);
  await db.doc(chemins.appelOffres(id)).set({
    schemaVersion: 1,
    createdAt: ouvertLe,
    demandeId: `dem-${id}`,
    titre,
    resume: 'Séjour de 30 m², murs et plafond.',
    metier: 'peintre',
    ville: 'Floirac',
    codePostal: '33270',
    geo: { latitude: 44.8366, longitude: -0.5285 },
    budgetMinCentimes: 150_000,
    budgetMaxCentimes: 250_000,
    trancheBudget: 'S',
    urgence: 'normale',
    exigences: [],
    qualiteLead: 70,
    tarification: {
      mode: 'manuel',
      prixBaseCentimes: 1900,
      prixPremiumCentimes: 1300,
      prixCredits: 2,
      prixPlancherCentimes: 500,
      prixPlafondCentimes: 9900,
    },
    nbDeblocagesMax: 3,
    nbDeblocages: p.nbDeblocages ?? 0,
    acces: 'premium_prioritaire',
    fenetrePremiumMin: 60,
    ouvertLe,
    ouvertJusquau: Timestamp.fromMillis(Date.now() + 7 * 86_400_000),
    statut: 'ouvert',
    publiePar: 'algo',
    artisansInvites: [artisanId],
  });
  return { id, titre };
}

/** Prend la dernière place d'un appel d'offres (un concurrent plus rapide, PRO-06). */
export async function completerAppelOffres(id: string): Promise<void> {
  const { db } = await admin();
  await db.doc(chemins.appelOffres(id)).update({ nbDeblocages: 3, statut: 'complet' });
}

/** Entreprise du seed sans compte fixe (tests admin qui modifient son statut). */
export async function entrepriseSansCompteFixe(rang = 0): Promise<{ id: string; nom: string }> {
  const { db } = await admin();
  const r = await db
    .doc(chemins.artisan('_'))
    .parent.where('statut', '==', 'actif')
    .limit(40)
    .get();
  const libres = r.docs.filter((d) => {
    const uid = (d.get('proprietaireUid') as string | undefined) ?? '';
    // Entreprises du jeu de test seulement (avec numéro) : celles créées par les tests
    // d'inscription n'ont pas de téléphone depuis le formulaire court (17/11/2026).
    return (
      uid &&
      d.get('telephonePublic') &&
      !Object.values(COMPTES).some((e) => uid.includes(e.split('@')[0]!))
    );
  });
  const d = libres[rang]!;
  return { id: d.id, nom: d.get('nomCommercial') as string };
}

/** Entrées du journal d'audit pour une action et une cible. */
export async function audits(action: string, cible: string): Promise<number> {
  const { db } = await admin();
  const r = await db
    .doc(`${collections.auditLog}/_`)
    .parent.where('action', '==', action)
    .where('cible', '==', cible)
    .get();
  return r.size;
}

/** Tâche de la file de travail (comme en créent le matching, les avis, le webhook…). */
export async function creerTache(type: string, artisanId: string): Promise<void> {
  const { db, Timestamp } = await admin();
  await db.doc(`${collections.filesModeration}/${type}-${randomUUID().slice(0, 8)}`).set({
    schemaVersion: 1,
    createdAt: Timestamp.now(),
    type,
    refs: { artisanId },
    priorite: 4,
    statut: 'a_traiter',
    permissionRequise: 'avis.moderer',
  });
}

/** Document déposé en attente de vérification, avec sa tâche dans la file (comme à l'envoi). */
export async function deposerDocument(artisanId: string, type = 'decennale'): Promise<string> {
  const { db, Timestamp } = await admin();
  const id = `doc${randomUUID().slice(0, 8)}`;
  await db.doc(`${chemins.documents(artisanId)}/${id}`).set({
    schemaVersion: 1,
    type,
    storagePath: `artisans/${artisanId}/documents/${id}/attestation.pdf`,
    nomFichier: 'attestation.pdf',
    mime: 'application/pdf',
    tailleOctets: 1000,
    sha256: '0'.repeat(64),
    statut: 'en_attente',
    createdAt: Timestamp.now(),
  });
  await db.doc(`${collections.filesModeration}/document-${artisanId}-${id}`).set({
    schemaVersion: 1,
    createdAt: Timestamp.now(),
    type: 'document',
    refs: { artisanId, documentId: id },
    priorite: 4,
    statut: 'a_traiter',
    permissionRequise: 'documents.valider',
  });
  return id;
}

/** Appel d'offres débloqué hier en crédits par l'entreprise (comme après PRO-04), contestable. */
export async function appelOffresDebloque(
  artisanId: string,
): Promise<{ reference: string; appelOffresId: string; achatId: string }> {
  const { db, Timestamp } = await admin();
  const { reference, demandeId } = await proposerDemande(artisanId);
  const { id } = await appelOffresInvite(artisanId);
  const hier = Timestamp.fromMillis(Date.now() - 86_400_000);
  const achatId = `ach-${id}`;
  await db.doc(chemins.appelOffres(id)).update({ demandeId, nbDeblocages: 1 });
  await db.doc(`${collections.achatsLeads}/${achatId}`).set({
    schemaVersion: 1,
    artisanId,
    appelOffreId: id,
    demandeId,
    moyen: 'credits',
    prixHtCentimes: 0,
    tvaCentimes: 0,
    credits: 2,
    statut: 'paye',
    createdAt: hier,
  });
  await db.doc(chemins.deblocage(id, artisanId)).set({
    schemaVersion: 1,
    achatId,
    moyen: 'credits',
    montantCentimes: 0,
    credits: 2,
    debloqueLe: hier,
    statut: 'actif',
  });
  await db.doc(chemins.attribution(demandeId, artisanId)).update({
    statut: 'acceptee',
    appelOffresId: id,
    reponduLe: hier,
    coordonneesDebloquees: true,
  });
  return { reference, appelOffresId: id, achatId };
}

/** Source partenaire avec un import créé et un import rejeté (IMP-02). */
export async function sourceAvecImports(): Promise<{ id: string; nom: string }> {
  const { db, Timestamp } = await admin();
  const id = `e2e-src-${randomUUID().slice(0, 6)}`;
  const nom = `Simulateur ${id.slice(-6)}`;
  await db.doc(`${collections.sourcesDemandes}/${id}`).set({
    schemaVersion: 1,
    nom,
    actif: true,
    quotaJour: 200,
    coutUnitaireCentimes: 700,
    departementsCouverts: ['33'],
    createdAt: Timestamp.now(),
  });
  const imports = db.doc(`${collections.importsDemandes}/_`).parent;
  await imports.add({
    sourceId: id,
    idExterne: 'ext-1',
    statut: 'creee',
    recueLe: Timestamp.now(),
  });
  await imports.add({
    sourceId: id,
    idExterne: 'ext-2',
    statut: 'rejetee',
    motifRejet: 'consentement_absent',
    details: 'consentement.texteAffiche',
    recueLe: Timestamp.now(),
  });
  return { id, nom };
}

/** Litige ouvert par un particulier contre l'entreprise (ADMIN §2.7). */
export async function litigeOuvert(artisanId: string): Promise<{ id: string; texte: string }> {
  const { db, Timestamp } = await admin();
  const id = `e2e-lit-${randomUUID().slice(0, 6)}`;
  const uid = `e2e-part-${id.slice(-6)}`;
  await db.doc(chemins.user(uid)).set({ schemaVersion: 1, nomAffiche: 'Camille Martin' });
  const texte = `Chantier non terminé ${id.slice(-6)}, il reste la faïence.`;
  await db.doc(`${collections.litiges}/${id}`).set({
    schemaVersion: 1,
    particulierUid: uid,
    artisanId,
    description: texte,
    statut: 'ouvert',
    pieces: [],
    echanges: [
      { le: Timestamp.now(), par: 'particulier', texte: 'Travaux arrêtés depuis 3 semaines.' },
    ],
    createdAt: Timestamp.now(),
  });
  return { id, texte };
}

/** Abonnement actif (miroir Stripe) pour l'entreprise du compte ; renvoie son identifiant. */
export async function abonnementActif(
  email: string,
  produit: 'fiche_pro' | 'tout_inclus',
): Promise<string> {
  const { db, Timestamp } = await admin();
  const artisanId = await entrepriseDe(email);
  const id = `sub_e2e${Date.now()}`;
  await db.doc(`${collections.abonnements}/${id}`).set({
    schemaVersion: 1,
    artisanId,
    produit,
    periode: 'mensuel',
    statut: 'active',
    annulationFinPeriode: false,
    debutPeriode: Timestamp.fromMillis(Date.now() - 10 * 86_400_000),
    finPeriode: Timestamp.fromMillis(Date.now() + 20 * 86_400_000),
    sieges: 0,
    createdAt: Timestamp.now(),
  });
  return id;
}

/** Retire un abonnement créé par `abonnementActif` (les comptes du seed sont partagés). */
export async function supprimerAbonnement(id: string): Promise<void> {
  const { db } = await admin();
  await db.doc(`${collections.abonnements}/${id}`).delete();
}

/**
 * Fenêtre de confirmation de l'admin : le motif n'est demandé que pour les actions importantes
 * (31/12/2026). S'il est demandé, on le saisit et on coche la confirmation ; sinon rien.
 */
export async function motifSiDemande(zone: Locator, texte: string): Promise<void> {
  const champ = zone.getByLabel('Motif (obligatoire)');
  if (!(await champ.count())) return;
  await champ.fill(texte);
  const caseConfirmation = zone.getByText('Je confirme cette action');
  if (await caseConfirmation.count()) await caseConfirmation.click();
}
