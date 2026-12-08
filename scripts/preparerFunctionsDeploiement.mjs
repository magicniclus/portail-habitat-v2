// Prépare `.deploy-functions/` : le code empaqueté (lib/) et un package.json sans dépendances `workspace:*`,
// que Cloud Build ne sait pas installer. Usage :
//   pnpm --filter @ph/functions build && node scripts/preparerFunctionsDeploiement.mjs
//   firebase deploy -c .deploy-functions/firebase.json --only functions --project <projet>
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const source = JSON.parse(readFileSync('apps/functions/package.json', 'utf8'));
const config = JSON.parse(readFileSync('firebase.json', 'utf8'));
const cible = '.deploy-functions';

rmSync(cible, { recursive: true, force: true });
mkdirSync(cible, { recursive: true });
cpSync('apps/functions/lib', `${cible}/lib`, { recursive: true });
writeFileSync(
  `${cible}/package.json`,
  JSON.stringify(
    {
      name: source.name,
      version: source.version,
      private: true,
      type: source.type,
      main: source.main,
      engines: source.engines,
      dependencies: source.dependencies,
    },
    null,
    2,
  ),
);
const [fonctions] = config.functions;
writeFileSync(
  `${cible}/firebase.json`,
  JSON.stringify({ functions: [{ ...fonctions, source: '.', ignore: ['node_modules'] }] }, null, 2),
);
execSync('npm install --omit=dev --no-audit --no-fund --ignore-scripts', {
  cwd: cible,
  stdio: 'inherit',
});
console.log(`Prêt : ${cible}/ (déployer avec -c ${cible}/firebase.json)`);
