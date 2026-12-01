import { configDefaults, defineConfig } from 'vitest/config';

/** Plans (Dessin) : calculs de toits et de murs lourds, plus de 5 s en CI avec la couverture. */
const PLANS = ['src/dessin/**/*.test.ts'];

export default defineConfig({
  test: {
    // Deux groupes : seule la limite de temps change (les fichiers ne sont lancés qu'une fois).
    projects: [
      { extends: true, test: { name: 'plans', include: PLANS, testTimeout: 30_000 } },
      {
        extends: true,
        test: {
          name: 'autres',
          include: ['src/**/*.test.ts'],
          exclude: [...configDefaults.exclude, ...PLANS],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // Aides des tests (aidesTest*.ts) : du code de test, pas de l'application.
      exclude: [
        'src/**/*.test.ts',
        'src/**/index.ts',
        'src/**/__tests__/**',
        'src/**/aidesTest*.ts',
      ],
      thresholds: { lines: 95, functions: 95, branches: 95, statements: 95 },
    },
  },
});
