// Regroupe le serveur et le lecteur de retours, dépendances comprises, dans dist/ : sur la machine,
// seul Node 22 est nécessaire (aucune installation de paquets npm).
import * as esbuild from 'esbuild';

await esbuild.build({
  entryPoints: { serveur: 'src/serveur.ts', retours: 'src/retours.ts' },
  outdir: 'dist',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
  logLevel: 'info',
});
