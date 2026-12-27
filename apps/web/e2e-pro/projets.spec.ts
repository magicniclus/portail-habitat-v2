import { chemins, collections } from '@ph/firebase/chemins';
import { expect, test } from '@playwright/test';
import { admin, COMPTES, connecter, entrepriseDe, flagGlobal } from './outils';

/** Projets (fonctionnement du 10/12/2026 : fiche présentée, 0 % de commission ; PROJETS §6). */

let remettre: (() => Promise<void>) | undefined;
test.beforeAll(async () => {
  remettre = await flagGlobal('projetsGratuits', true);
});
test.afterAll(async () => {
  await remettre?.();
});

/** Projet publié directement en base (comme l'équipe), numéro unique par test. */
async function projetPublie(
  statut: 'ouvert' | 'cloture' = 'ouvert',
  o: { secondaires?: string[]; fiches?: Record<string, number> } = {},
) {
  const { db, Timestamp } = await admin();
  const numero = 50_000 + Math.floor(Math.random() * 900_000);
  const ref = db.doc(chemins.projet('_')).parent.doc();
  const maintenant = Timestamp.now();
  await ref.set({
    schemaVersion: 1,
    createdAt: maintenant,
    numero,
    statut,
    origine: 'plan',
    titre: `Salle de bains à rénover ${numero}`,
    description: 'Douche à l’italienne, meuble double vasque, faïence toute hauteur.',
    metier: 'plombier',
    metiersSecondaires: o.secondaires ?? [],
    fichesParLot: o.fiches ?? {},
    pointsCles: ['Logement occupé'],
    ville: 'Lyon',
    codePostal: '69003',
    geo: { latitude: 45.76, longitude: 4.85 },
    geohash: 'u05kq',
    budgetMinCentimes: 800_000,
    budgetMaxCentimes: 1_200_000,
    delai: 'de_1_a_3_mois',
    nbPropositions: 0,
    publieLe: maintenant,
    creePar: 'e2e',
  });
  await db.doc(chemins.clientProjet(ref.id)).set({
    schemaVersion: 1,
    nom: 'Client Secret Durand',
    telephone: '+33612345678',
    updatedAt: maintenant,
  });
  return { id: ref.id, numero };
}

test('PRJ-01, PRJ-02, PRJ-03 : landing et page projet, sans donnée du client', async ({ page }) => {
  const ouvert = await projetPublie();
  const clos = await projetPublie('cloture');
  // Première lecture de la base d'un serveur tout juste démarré : elle peut dépasser le délai
  // borné de `lire()` (flag lu faux, 404) ; la visite suivante est la bonne.
  await expect
    .poll(
      async () => {
        await page.goto('/pro/projets');
        return page
          .locator('#projets')
          .getByRole('article', { name: `Projet n°${ouvert.numero}` })
          .count();
      },
      { timeout: 30_000 },
    )
    .toBe(1);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('près de chez vous');
  await expect(
    page.getByText('Gratuit · 0 % de commission · Le client vous contacte'),
  ).toBeVisible();
  const carte = page
    .locator('#projets')
    .getByRole('article', { name: `Projet n°${ouvert.numero}` });
  await expect(carte).toContainText('Budget estimé');
  // Jamais le nombre de fiches présentées côté public (11/12/2026) : un tag « Gratuit ».
  await expect(carte).toContainText('Gratuit');
  await expect(carte).not.toContainText(/fiches? présentées?|\/5/);
  await expect(carte).toContainText('Me proposer');
  await page.getByText(/Projets complets ou fermés/).click();
  await expect(
    page.locator('#projets').getByRole('article', { name: `Projet n°${clos.numero}` }),
  ).toContainText('Fermé');
  expect(await page.content()).not.toContain('Client Secret Durand');
  expect(await page.content()).not.toMatch(/5 %|[Ss]oumettre/);
  // Alertes du secteur sans projet choisi.
  await expect(
    page.getByRole('button', { name: 'Recevoir les nouveaux projets de mon secteur' }),
  ).toBeVisible();

  // Le bouton « Me proposer » de la carte mène bien au projet (clic réel sur le bouton).
  await carte.scrollIntoViewIfNeeded();
  const bouton = (await carte.getByText('Me proposer').boundingBox())!;
  await page.mouse.click(bouton.x + bouton.width / 2, bouton.y + bouton.height / 2);
  await expect(page).toHaveURL(new RegExp(`/pro/projets/${ouvert.numero}$`));
  await page.goto(`/pro/projets/${ouvert.numero}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Lyon');
  await expect(page.getByText('Ouvert aux candidatures').first()).toBeVisible();
  await expect(page.getByText(/Fin des candidatures dans/).first()).toBeVisible();
  await expect(page.locator('[data-compteur-lot]').first()).toHaveText('Gratuit');
  expect(await page.content()).not.toMatch(/fiches? présentées? sur|presentees/);
  await expect(page.getByText(/visite est toujours faite avec le client/).first()).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Me proposer pour ce chantier' }).first(),
  ).toBeVisible();
  expect(await page.content()).not.toMatch(/Client Secret Durand|33612345678|5 %|[Ss]oumettre/);
  expect((await page.goto('/pro/projets/1749'))?.status()).toBe(404);
  // Projet fermé : la page reste en ligne, avec les projets ouverts du département.
  await page.goto(`/pro/projets/${clos.numero}`);
  await expect(
    page.getByText('Les candidatures sont fermées pour ce projet').first(),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Voir les projets ouverts en Rhône' }).first(),
  ).toHaveAttribute('href', '/pro/projets/departement/69');
});

test('liste à 390 × 844 : premier projet visible sans défiler ; filtres lus dans l’URL', async ({
  page,
}) => {
  const p = await projetPublie();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/pro/projets?dept=69&metier=plombier');
  await expect(page.getByLabel('Métier', { exact: true })).toHaveValue('plombier');
  await expect(page.getByLabel('Département')).toHaveValue('69');
  const premiere = page.locator('#projets').getByRole('article').first();
  const b = (await premiere.boundingBox())!;
  expect(b.y + b.height).toBeLessThanOrEqual(844);
  await page.getByLabel('Département').selectOption('');
  await expect(page).not.toHaveURL(/dept=/);
  await expect(page).toHaveURL(/metier=plombier/);
  // Page du département (référencement).
  await page.goto('/pro/projets/departement/69');
  await expect(page).toHaveTitle('Projets de travaux en Rhône · artisans | Portail Travaux');
  await expect(
    page.locator('#projets').getByRole('article', { name: `Projet n°${p.numero}` }),
  ).toBeVisible();
});

test('liste : outil 3D et outils gratuits, carte à droite sur ordinateur, « Qui sommes-nous ? » sur téléphone', async ({
  page,
  isMobile,
}) => {
  // Plusieurs prestations demandées : chaque métier a son étiquette sur la carte.
  const multi = await projetPublie('ouvert', { secondaires: ['carreleur'] });
  await page.goto('/pro/projets');
  await expect(
    page
      .locator('#projets')
      .getByRole('article', { name: `Projet n°${multi.numero}` })
      .locator('[data-metier]'),
  ).toHaveCount(2);
  if (!isMobile) {
    await expect(page.locator('[data-carte-outils]')).toBeVisible();
    await expect(page.locator('[data-qui-sommes-nous]')).toBeHidden();
    await expect(page.locator('[data-carte-outils]')).toContainText('Devis et factures');
    // « Aucun chantier pour vous ? » sous la carte : ouvre le formulaire des alertes.
    await expect(page.locator('[data-alertes-bouton]')).toBeHidden();
    await page.locator('[data-alertes-carte]').click();
    const fenetre = page.getByRole('dialog', { name: 'Aucun chantier pour vous ?' });
    await expect(fenetre.getByLabel('Code postal')).toBeVisible();
    await expect(
      fenetre.getByRole('button', { name: 'Recevoir les nouveaux projets de mon secteur' }),
    ).toBeVisible();
    return;
  }
  await expect(page.locator('[data-carte-outils]')).toBeHidden();
  // Petit bouton au-dessus de « Qui sommes-nous ? » : le formulaire des alertes dans une feuille.
  await page.locator('[data-alertes-bouton]').click();
  const alertes = page.getByRole('dialog', { name: 'Aucun chantier pour vous ?' });
  await expect(alertes.getByLabel('Code postal')).toBeVisible();
  await alertes.getByRole('button', { name: 'Fermer' }).click();
  await expect(alertes).toBeHidden();
  await page.locator('[data-qui-sommes-nous]').click();
  const feuille = page.getByRole('dialog', { name: 'Qui sommes-nous ?' });
  await expect(feuille).toBeVisible();
  await expect(feuille).toContainText('Les chantiers, comment ça marche');
  await expect(feuille.locator('ol li')).toHaveCount(4);
  await expect(feuille.locator('video')).toBeVisible();
  await expect(feuille).toContainText('Site internet');
  await feuille.getByRole('button', { name: 'Voir les chantiers' }).click();
  await expect(feuille).toBeHidden();
  await expect(page.locator('#projets').getByRole('article').first()).toBeVisible();
});

test('page projet à 390 × 844 : le bouton fixe apparaît hors du formulaire et y ramène', async ({
  page,
}) => {
  const p = await projetPublie();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/pro/projets/${p.numero}`);
  const barre = page.getByRole('link', { name: 'Me proposer · gratuit' });
  await page
    .locator('#comment-ca-marche, h2:has-text("De votre fiche")')
    .first()
    .scrollIntoViewIfNeeded();
  await expect(barre).toBeVisible();
  await barre.click();
  await expect(page.locator('[data-formulaire-inscription]').first()).toBeInViewport();
  await expect(barre).toBeHidden();
});

test('PRJ-04 : l’inscription depuis un projet le rappelle à l’étape suivante', async ({ page }) => {
  const p = await projetPublie();
  await page.goto(`/pro/projets/${p.numero}`);
  const f = page.locator('[data-formulaire-inscription]').first();
  await f.getByLabel('Métier principal').selectOption('plombier');
  await f.getByLabel(/Code postal/).fill('69003');
  await f.getByLabel(/Email/).fill(`projet-${p.numero}@test.local`);
  await f.getByRole('button', { name: 'Me proposer pour ce chantier' }).click();
  await expect(page).toHaveURL(/\/pro\/inscription\/zone/, { timeout: 15_000 });
  await expect(page.locator('[data-rappel-projet]')).toContainText('Vous vous proposez pour');
});

/** L'entreprise du compte « proprio » fait de la plomberie (lots des projets de test). */
async function proprioPlombier() {
  const { db } = await admin();
  const artisanId = await entrepriseDe(COMPTES.proprio);
  await db.doc(chemins.artisan(artisanId)).update({ metiers: ['plombier'] });
  return { db, artisanId };
}

test('D105 : après l’inscription, Ma fiche avec le projet en bandeau, puis soumettre ma candidature', async ({
  page,
}) => {
  const p = await projetPublie();
  const { db, artisanId, Timestamp } = { ...(await proprioPlombier()), ...(await admin()) };
  const limite = Date.now() + 5 * 86_400_000;
  await db.doc(chemins.artisan(artisanId)).update({
    'verification.limiteLe': Timestamp.fromMillis(limite),
  });
  try {
    // Arrivée de l'inscription : Ma fiche, consigne et progression dans le bandeau du projet.
    await connecter(page, COMPTES.proprio, `/pro/fiche?projet=${p.numero}`);
    const bandeau = page.locator('[data-bandeau-projet]');
    await expect(bandeau).toContainText(`Salle de bains à rénover ${p.numero}`);
    await expect(bandeau).toContainText('Les clients choisissent d’abord les fiches complètes');
    await expect(bandeau).toContainText(/Fiche remplie à \d+ %/);
    // En faisant défiler : pile « À faire » en bas à droite (réduite d'office sur téléphone).
    const pile = page.locator('[data-pile-actions]');
    const bascule = pile.getByRole('button', { name: /À faire/ });
    await expect(pile).toHaveCount(0);
    await page.evaluate(() => window.scrollTo(0, 900));
    await expect(pile).toBeVisible();
    if ((await bascule.getAttribute('aria-expanded')) === 'false') await bascule.click();
    await expect(pile.locator('[data-carte-action="candidature"]')).toBeVisible();
    await expect(pile.getByRole('link', { name: 'Soumettre ma candidature' })).toBeVisible();
    await expect(pile.locator('[data-carte-action="verification"]')).toContainText('Kbis');
    // Bloc Documents à l'écran : la carte de vérification s'efface, la candidature reste.
    await page.locator('#documents').scrollIntoViewIfNeeded();
    await expect(pile.locator('[data-carte-action="verification"]')).toHaveCount(0);
    await expect(pile.locator('[data-carte-action="candidature"]')).toBeVisible();
    await bascule.click();
    await expect(pile.getByRole('link', { name: 'Soumettre ma candidature' })).toHaveCount(0);
    await bascule.click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(pile).toHaveCount(0);
    await expect(page.locator('[data-bandeau-verification]')).toContainText(
      'Faites vérifier votre entreprise',
    );
    // « Envoyer mes documents » descend jusqu'au bloc des documents, sur la même page.
    await page
      .locator('[data-bandeau-verification]')
      .getByRole('link', { name: 'Envoyer mes documents' })
      .click();
    await expect(page.locator('#documents')).toBeInViewport();
    await expect(page.locator('[data-piece="kbis"]')).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await bandeau.getByRole('link', { name: 'Soumettre ma candidature' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Soumettre ma candidature' }),
    ).toBeVisible();
    await expect(page.locator('[data-fiche-apercu]')).toBeVisible();
    await expect(page.locator('[data-limite-verification]')).toContainText('attestation décennale');
    await expect(page.getByRole('link', { name: 'Compléter encore ma fiche' })).toHaveAttribute(
      'href',
      `/pro/fiche?projet=${p.numero}`,
    );
    await page.getByRole('button', { name: 'Soumettre ma candidature' }).click();
    await expect(page.getByText('C’est fait : vous êtes proposé au client.')).toBeVisible({
      timeout: 15_000,
    });
    expect((await db.doc(chemins.candidature(p.id, artisanId)).get()).data()).toMatchObject({
      statut: 'presentee',
      lots: ['plombier'],
    });
    // De retour sur Ma fiche : la candidature est notée dans le bandeau.
    await page.goto(`/pro/fiche?projet=${p.numero}`);
    await expect(bandeau).toContainText('Candidature envoyée');
  } finally {
    await db.doc(chemins.artisan(artisanId)).update({
      'verification.limiteLe': (await import('firebase-admin/firestore')).FieldValue.delete(),
    });
  }
});

test('D105 : métier différent de ceux du projet, ajouté à la fiche en soumettant', async ({
  page,
}) => {
  const p = await projetPublie();
  const { db, artisanId } = await proprioPlombier();
  await db.doc(chemins.artisan(artisanId)).update({ metiers: ['ebeniste'] });
  await connecter(page, COMPTES.proprio, `/pro/projets-a-chiffrer/${p.numero}`);
  await expect(page.getByText('Votre métier ne correspond à aucun lot')).toHaveCount(0);
  await page.getByRole('button', { name: /^Ajouter « .+ » et soumettre$/ }).click();
  await expect(page.getByText('C’est fait : vous êtes proposé au client.')).toBeVisible({
    timeout: 15_000,
  });
  expect((await db.doc(chemins.artisan(artisanId)).get()).get('metiers')).toEqual([
    'ebeniste',
    'plombier',
  ]);
});

test('candidature : message contrôlé, fiche présentée, message modifié, retrait qui libère la place', async ({
  page,
}) => {
  const p = await projetPublie();
  const { db, artisanId } = await proprioPlombier();
  await connecter(page, COMPTES.proprio, `/pro/projets-a-chiffrer/${p.numero}`);
  await expect(page.getByRole('heading', { name: 'Proposez-vous pour ce chantier' })).toBeVisible();
  const champ = page.getByLabel('Un mot pour le client (facultatif)');
  await champ.fill('Appelez-moi au 06 12 34 56 78');
  await expect(
    page.getByText('Le client vous contactera via votre fiche, inutile d’ajouter vos coordonnées.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Me proposer pour ce chantier' })).toBeDisabled();
  await champ.fill('15 ans d’expérience, disponible cette semaine.');
  await expect(page.getByText(/\/300 caractères/)).toBeVisible();
  await page.getByRole('button', { name: 'Me proposer pour ce chantier' }).click();
  await expect(page.getByText('C’est fait : vous êtes proposé au client.')).toBeVisible({
    timeout: 15_000,
  });
  const ref = db.doc(chemins.candidature(p.id, artisanId));
  expect((await ref.get()).data()).toMatchObject({
    statut: 'presentee',
    lots: ['plombier'],
    message: '15 ans d’expérience, disponible cette semaine.',
  });

  await page.goto('/pro/projets-a-chiffrer');
  const ligne = page.locator('#candidatures li', {
    hasText: `Salle de bains à rénover ${p.numero}`,
  });
  await expect(ligne).toContainText('Proposé au client');
  await ligne.getByRole('button', { name: 'Modifier mon message' }).click();
  await ligne.getByLabel('Un mot pour le client (facultatif)').fill('Disponible lundi.');
  await ligne.getByRole('button', { name: 'Enregistrer' }).click();
  await expect.poll(async () => (await ref.get()).get('message')).toBe('Disponible lundi.');
  page.once('dialog', (d) => void d.accept());
  await ligne.getByRole('button', { name: 'Retirer ma candidature' }).click();
  await expect.poll(async () => (await ref.get()).get('statut')).toBe('retiree');
  expect((await db.doc(chemins.projet(p.id)).get()).get('fichesParLot')).toEqual({ plombier: 0 });

  // Page publique, connecté : le bloc de candidature remplace le formulaire, mot pré-rempli.
  await page.goto(`/pro/projets/${p.numero}`);
  await expect(page.getByLabel('Un mot pour le client (facultatif)').first()).toHaveValue(
    'Disponible lundi.',
  );
});

test('candidature : lot complet (5 fiches), refus propre avec les autres projets', async ({
  page,
}) => {
  const plein = await projetPublie('ouvert', {
    secondaires: ['carreleur'],
    fiches: { plombier: 5 },
  });
  await projetPublie();
  await proprioPlombier();
  await connecter(page, COMPTES.proprio, `/pro/projets-a-chiffrer/${plein.numero}`);
  await expect(page.getByText('Ce projet est complet pour votre métier.')).toBeVisible();
  await expect(page.getByText('Les autres projets ouverts de votre secteur')).toBeVisible();
});

test('admin : candidatures par lot, validation, envoi au client, relance et contact', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Back-office : vérifié sur ordinateur');
  const p = await projetPublie('ouvert', { fiches: { plombier: 1 } });
  const { db, artisanId } = await proprioPlombier();
  const { Timestamp } = await admin();
  const ref = db.doc(chemins.candidature(p.id, artisanId));
  await ref.set({
    schemaVersion: 1,
    artisanId,
    nomEntreprise: 'Plomberie e2e',
    lots: ['plombier'],
    message: 'Disponible cette semaine.',
    statut: 'presentee',
    partenaire: false,
    presenteeLe: Timestamp.now(),
  });
  await connecter(page, 'admin@test.local', `/admin/projets?f=tous&id=${p.id}`, 'admin');
  await expect(page.getByText('Part des projets où le client a contacté').first()).toBeVisible();
  const cand = page.locator(`[data-candidature="${artisanId}"]`);
  await expect(page.locator('[data-lot-admin="plombier"]')).toContainText('1/5 fiches');
  await expect(cand).toContainText('« Disponible cette semaine. »');
  await expect(page.getByText(/1 fiche à valider/)).toBeVisible();
  await cand.getByRole('button', { name: 'Valider' }).click();
  await expect.poll(async () => Boolean((await ref.get()).get('valideeLe'))).toBe(true);
  await page.getByRole('button', { name: 'Fiches envoyées au client' }).click();
  await expect.poll(async () => Boolean((await ref.get()).get('envoyeeLe'))).toBe(true);
  await page.getByRole('button', { name: 'Client relancé' }).click();
  await expect
    .poll(async () =>
      Boolean((await db.doc(chemins.projet(p.id)).get()).get('envoiClient.relanceLe')),
    )
    .toBe(true);
  await cand.getByRole('button', { name: 'Le client a contacté' }).click();
  await expect.poll(async () => (await ref.get()).get('statut')).toBe('contacte');
  await expect(page.getByText('Le client a contacté au moins une entreprise.')).toBeVisible();
  // Plus aucune commission (le tableau de suivi peut afficher « 5 % » de projets contactés).
  expect(await page.content()).not.toMatch(
    /5 % (à la signature|du montant|seulement)|commission de 5/,
  );
});

test('PRJ-06 : l’équipe crée un projet en brouillon puis le publie', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Back-office : vérifié sur ordinateur');
  await connecter(page, 'admin@test.local', '/admin/projets/nouveau', 'admin');
  const titre = `Peinture d’un trois-pièces ${Date.now()}`;
  await page.getByLabel('Titre du projet').fill(titre);
  await page.getByLabel('Description').fill('Murs et plafonds de trois pièces, logement vide.');
  await page.getByLabel('Type de travaux').selectOption('plombier');
  await page.getByLabel('Code postal').fill('69003');
  await page.getByLabel('Ville').fill('Lyon');
  await page.getByLabel('Nom').fill('Mme Test');
  await page.getByRole('button', { name: 'Créer le projet (brouillon)' }).click();
  await expect(page.getByRole('heading', { level: 2, name: titre })).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByText('Brouillon').first()).toBeVisible();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Publier le projet' }).click();
  await expect(page.getByRole('button', { name: 'Clôturer le projet' })).toBeVisible();
  const { db } = await admin();
  for (const action of ['adminCreerProjet', 'adminPublierProjet'])
    expect(
      (await db.doc(`${collections.auditLog}/_`).parent.where('action', '==', action).get()).size,
    ).toBeGreaterThan(0);
});

test('PRJ-10 : import de lignes collées, date groupée puis publication', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Back-office : vérifié sur ordinateur');
  // Données fictives uniquement.
  const id = Date.now();
  const lignes = [
    [
      'Test Import',
      `import-${id}@test.local`,
      '612345678',
      '69003',
      'maison',
      '70',
      'electrique',
      'Propriétaire',
      'pac, renovation-ampleur',
    ],
    ['Autre Import', '', '', '6700', 'appartement', '42', 'gaz', 'Propriétaire', ''],
    ['', 'faux', '', 'ABC', '', '', '', '', ''],
  ].map((c) => c.join('\t'));
  await connecter(page, 'admin@test.local', '/admin/projets/importer', 'admin');
  await page.getByLabel('Lignes à importer').fill(lignes.join('\n'));
  await expect(
    page.getByRole('heading', { name: /Aperçu : 2 projets sur 3 lignes/ }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Créer 2 projets (brouillons)' }).click();
  await expect(page).toHaveURL(/f=brouillon&importes=2/, { timeout: 30_000 });
  const carte = page
    .getByRole('link', {
      name: /Électricité, placo, peinture, sols, couverture, charpente et maçonnerie · maison de 70 m²/,
    })
    .first();
  await expect(carte).toContainText('Lyon');

  const { db } = await admin();
  const brouillons = (
    await db.doc(chemins.projet('_')).parent.where('statut', '==', 'brouillon').get()
  ).docs.filter((d) =>
    (d.get('titre') as string).startsWith(
      'Électricité, placo, peinture, sols, couverture, charpente et maçonnerie · maison de 70',
    ),
  );
  const cree = brouillons.find((d) => d.get('codePostal') === '69003')!;
  expect(cree.get('description')).not.toContain('Test Import');
  expect((await db.doc(chemins.clientProjet(cree.id)).get()).get('telephone')).toBe('+33612345678');

  // Sélection d'un seul brouillon, date d'hier, puis publication.
  await page.getByLabel('Sélectionner', { exact: false }).first().waitFor();
  await page
    .locator('label', { hasText: /Tout sélectionner/ })
    .locator('input')
    .uncheck();
  await page.getByLabel(`Sélectionner le projet n°${cree.get('numero') as number}`).check();
  const hier = new Date(Date.now() - 24 * 3600 * 1000).toISOString().slice(0, 10);
  await page.getByLabel('Date de publication').fill(hier);
  await page.getByRole('button', { name: 'Appliquer la date' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Date appliquée' })).toContainText(
    'Date appliquée à 1 projet',
  );
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Publier la sélection' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Publiés' })).toBeVisible();
  // L'autre brouillon importé : sélectionné puis supprimé.
  const autre = (
    await db.doc(chemins.projet('_')).parent.where('codePostal', '==', '06700').get()
  ).docs
    .filter((d) => d.get('statut') === 'brouillon')
    .sort((x, y) => (y.get('numero') as number) - (x.get('numero') as number))[0]!;
  await page.goto('/admin/projets?f=brouillon');
  await page
    .locator('label', { hasText: /Tout sélectionner/ })
    .locator('input')
    .uncheck();
  await page.getByLabel(`Sélectionner le projet n°${autre.get('numero') as number}`).check();
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Supprimer la sélection' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Supprimés' })).toContainText('1 projet');
  expect((await autre.ref.get()).exists).toBe(false);
  const publie = (await db.doc(chemins.projet(cree.id)).get()).data()!;
  expect(publie.statut).toBe('ouvert');
  expect(publie.publieLe.toDate().toISOString().slice(0, 10)).toBe(hier);
});
