import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';

/** Plans (Dessin) : calculs 3D lourds (toits, murs), plus de 5 s en CI avec les autres fichiers. */
const PLANS = ['features/dessin/**/*.test.ts'];

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./', import.meta.url)) } },
  test: {
    // Deux groupes : seule la limite de temps change (les fichiers ne sont lancés qu'une fois).
    projects: [
      { extends: true, test: { name: 'plans', include: PLANS, testTimeout: 30_000 } },
      {
        extends: true,
        test: {
          name: 'autres',
          include: ['features/**/*.test.ts', 'lib/**/*.test.ts', 'server/**/*.test.ts'],
          exclude: [...configDefaults.exclude, ...PLANS],
        },
      },
    ],
  },
});
