import { expect, test } from '@playwright/test';
import { audits, connecter } from './outils';

// docs/ADMIN.md §2.8 (lot 13e), sur émulateurs.
test.describe.configure({ mode: 'serial' });
test.skip(({ isMobile }) => isMobile, 'Back-office : vérifié sur ordinateur');

test('finances : indicateurs, onglets, export CSV journalisé', async ({ page }) => {
  await connecter(page, 'finance@test.local', '/admin/finances', 'admin');
  const indicateurs = page.getByRole('list', { name: 'Indicateurs' });
  await expect(indicateurs).toContainText('MRR');
  await expect(indicateurs).toContainText('Abonnés');
  await expect(indicateurs).toContainText('Tout inclus');
  await page.getByRole('link', { name: 'Codes promo' }).click();
  await expect(page.getByRole('list', { name: 'Codes promo' })).toBeVisible();
  const avant = await audits('adminExportFinances', 'finances/2026-09');
  const r = await page.request.get('/admin/finances/export?mois=2026-09');
  expect(r.status()).toBe(200);
  expect(r.headers()['content-type']).toContain('text/csv');
  expect(await r.text()).toContain('date;piece;client;ht;tva;ttc;moyen');
  expect(await audits('adminExportFinances', 'finances/2026-09')).toBe(avant + 1);
  await page.context().clearCookies();
  await connecter(page, 'moderateur@test.local', '/admin', 'admin');
  expect((await page.request.get('/admin/finances/export?mois=2026-09')).status()).toBe(403);
});

test('codes promo : formulaire réservé à « promos.gerer », sans Stripe la création est refusée', async ({
  page,
}) => {
  await connecter(page, 'finance@test.local', '/admin/finances?onglet=promos', 'admin');
  await expect(page.getByRole('list', { name: 'Codes promo' })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Nouveau code promo' })).toHaveCount(0);
  await page.context().clearCookies();
  await connecter(page, 'admin@test.local', '/admin/finances?onglet=promos', 'admin');
  const form = page.getByRole('form', { name: 'Nouveau code promo' });
  await expect(form.getByLabel('Réduction (%)')).toHaveValue('100');
  await expect(form.getByLabel('Utilisations maximum')).toHaveValue('20');
  await expect(form.getByLabel('Nombre de mois')).toHaveCount(0);
  await form.getByLabel('Durée de la réduction').selectOption('repeating');
  await expect(form.getByLabel('Nombre de mois')).toBeVisible();
  await form.getByLabel('Durée de la réduction').selectOption('forever');
  await form.getByLabel('Code').fill('test100');
  await form.getByRole('button', { name: 'Créer le code' }).click();
  // Émulateurs : pas de clé Stripe, le code n'est créé nulle part.
  await expect(form.getByRole('alert')).toContainText('Stripe n’est pas configuré');
});
