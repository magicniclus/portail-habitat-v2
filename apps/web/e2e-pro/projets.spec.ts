import { chemins, collections } from '@ph/firebase/chemins';
import { expect, test } from '@playwright/test';
import { pdfMinimal } from './dessinOutils';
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
async function projetPublie(statut: 'ouvert' | 'cloture' = 'ouvert') {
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
    metiersSecondaires: [],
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
  await expect(carte).toContainText('0/5 fiches présentées');
  await expect(carte).toContainText('Présenter ma fiche');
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

  await page.goto(`/pro/projets/${ouvert.numero}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Lyon');
  await expect(page.getByText('Ouvert aux candidatures').first()).toBeVisible();
  await expect(page.getByText(/Fin des candidatures dans/).first()).toBeVisible();
  await expect(page.getByText('0 fiche présentée sur 5').first()).toBeVisible();
  await expect(page.getByText(/visite est toujours faite avec le client/).first()).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Présenter ma fiche au client' }).first(),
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

test('page projet à 390 × 844 : le bouton fixe apparaît hors du formulaire et y ramène', async ({
  page,
}) => {
  const p = await projetPublie();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/pro/projets/${p.numero}`);
  const barre = page.getByRole('link', { name: 'Présenter ma fiche · gratuit' });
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
  await f.getByRole('button', { name: 'Présenter ma fiche au client' }).click();
  await expect(page).toHaveURL(/\/pro\/inscription\/zone/, { timeout: 15_000 });
  await expect(page.locator('[data-rappel-projet]')).toContainText(`Projet n°${p.numero}`);
});

test('PRJ-05, PRJ-07, PRJ-08 : proposer un PDF, non retenue à J+7, client donné au retenu', async ({
  page,
}) => {
  const p = await projetPublie();
  await connecter(page, COMPTES.proprio, `/pro/projets-a-chiffrer/${p.numero}`);
  await expect(page.getByText(/votre devis n’est pas définitif/)).toBeVisible();
  await page.getByRole('tab', { name: 'Mon devis en PDF' }).click();
  await page.getByLabel(/Votre devis \(PDF/).setInputFiles({
    name: 'devis.pdf',
    mimeType: 'application/pdf',
    buffer: pdfMinimal(),
  });
  await page.getByLabel(/Montant HT du devis/).fill('9800');
  await page.getByRole('button', { name: 'Envoyer ma proposition' }).click();
  await expect(page).toHaveURL(new RegExp(`envoye=${p.numero}`), { timeout: 20_000 });
  const ligne = page.locator('li', { hasText: `Projet n°${p.numero}` });
  await expect(ligne).toContainText('Envoyée');

  const { db, Timestamp } = await admin();
  const artisanId = await entrepriseDe(COMPTES.proprio);
  const ref = db.doc(chemins.proposition(p.id, artisanId));
  expect((await ref.get()).get('montantHtCentimes')).toBe(980_000);
  await ref.update({ envoyeeLe: Timestamp.fromMillis(Date.now() - 8 * 24 * 3600 * 1000) });
  // Rouvert à la même adresse (et non `reload()` : dans le WebKit de Playwright, recharger puis
  // changer de page fait planter l'onglet sur une assertion interne du moteur).
  await page.goto(page.url());
  await expect(ligne).toContainText('Non retenue');
  await expect(ligne).toContainText('n’a pas été retenue');

  await ref.update({ statut: 'retenue', envoyeeLe: Timestamp.now() });
  await page.goto(`/pro/projets-a-chiffrer/${p.numero}`);
  await expect(page.getByText('Client Secret Durand')).toBeVisible();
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

test('PRJ-11 : une entreprise confie un projet, l’équipe filtre, elle choisit son partenaire', async ({
  page,
}) => {
  await connecter(page, COMPTES.proprio, '/pro/projets-a-chiffrer/confier');
  const titre = `Tableau électrique à refaire ${Date.now()}`;
  await page.getByLabel('Titre du projet').fill(titre);
  await page
    .getByLabel('Description des travaux')
    .fill('Remplacement du tableau et mise aux normes, maison de 90 m² habitée.');
  await page.getByLabel('Métier recherché').selectOption('electricien');
  await page.getByLabel('Code postal du chantier').fill('69003');
  await page.getByLabel('Ville').fill('Lyon');
  await page.getByLabel('Nom du client').fill('Client Confié Martin');
  await page.getByRole('button', { name: 'Confier ce projet' }).click();
  await expect(page).toHaveURL(/confies\?confie=\d+/, { timeout: 20_000 });
  const carte = page.locator('li', { hasText: titre });
  await expect(carte).toContainText('En relecture par notre équipe');

  // L'équipe publie, deux entreprises répondent, une seule est présentée.
  const { db, Timestamp } = await admin();
  const deposant = await entrepriseDe(COMPTES.proprio);
  const doc = (
    await db.doc(chemins.projet('_')).parent.where('deposePar', '==', deposant).get()
  ).docs.find((d) => d.get('titre') === titre)!;
  expect(doc.get('origine')).toBe('partenaire');
  const maintenant = Timestamp.now();
  await doc.ref.update({ statut: 'ouvert', publieLe: maintenant });
  const reponse = (id: string, nom: string, presentee: boolean) =>
    db.doc(chemins.proposition(doc.id, id)).set({
      schemaVersion: 1,
      artisanId: id,
      nomEntreprise: nom,
      mode: 'fichier',
      fichier: { storagePath: `x/${id}.pdf`, nom: 'devis.pdf', taille: 10 },
      montantHtCentimes: 640_000,
      message: 'Disponible le mois prochain.',
      statut: presentee ? 'transmise' : 'envoyee',
      correspondance: 80,
      envoyeeLe: maintenant,
      ...(presentee ? { transmiseLe: maintenant } : {}),
    });
  await reponse(`e2e-elec-${Date.now()}`, 'Élec Présentée', true);
  await reponse(`e2e-cache-${Date.now()}`, 'Élec Cachée', false);
  await page.goto('/pro/projets-a-chiffrer/confies');
  await expect(carte).toContainText('Élec Présentée');
  await expect(carte).not.toContainText('Élec Cachée');
  page.once('dialog', (d) => void d.accept());
  await carte.getByRole('button', { name: 'Choisir ce partenaire' }).click();
  await expect(carte).toContainText('Votre partenaire', { timeout: 15_000 });
  await expect(carte).toContainText('Partenaire choisi');
  expect((await doc.ref.get()).get('statut')).toBe('cloture');
});
