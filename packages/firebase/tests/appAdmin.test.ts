import { deleteApp, getApps, initializeApp } from 'firebase-admin/app';
import { afterEach, describe, expect, it } from 'vitest';
import { appAdmin } from '../src/admin';

afterEach(async () => {
  await Promise.all(getApps().map((a) => deleteApp(a)));
});

describe('appAdmin', () => {
  it('une application nommée déjà créée (firebase-functions, « __admin__ ») : crée quand même l’application par défaut', () => {
    initializeApp({ projectId: 'demo-test' }, '__admin__');
    const app = appAdmin({
      FIRESTORE_EMULATOR_HOST: 'localhost:8080',
      GCLOUD_PROJECT: 'demo-test',
    });
    expect(app.name).toBe('[DEFAULT]');
  });
  it('réutilise l’application par défaut existante', () => {
    const env = { FIRESTORE_EMULATOR_HOST: 'localhost:8080', GCLOUD_PROJECT: 'demo-test' };
    expect(appAdmin(env)).toBe(appAdmin(env));
  });
});
