// Envoie les variables d'un fichier `NOM=valeur` vers le projet Vercel (production et preview).
// Usage : node scripts/envVersVercel.mjs C:\Users\<vous>\secrets\cles.env [cle-compte-de-service.json]
//   - les lignes sans valeur sont ignorées ;
//   - les variables NEXT_PUBLIC_* sont stockées en clair, les autres en « sensible » (illisibles ensuite) ;
//   - avec un fichier JSON de compte de service, FIREBASE_ADMIN_CLIENT_EMAIL et FIREBASE_ADMIN_PRIVATE_KEY en sont tirées.
// Les valeurs passent par l'entrée standard : jamais dans l'historique ni dans les journaux.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const [fichier, cle] = process.argv.slice(2);
if (!fichier)
  throw new Error('Usage : node scripts/envVersVercel.mjs <cles.env> [compte-de-service.json]');
const PROJET = 'portail-travaux';
const variables = {};
for (const ligne of readFileSync(fichier, 'utf8').split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(ligne.trim());
  if (m?.[2]) variables[m[1]] = m[2];
}
if (cle) {
  const j = JSON.parse(readFileSync(cle, 'utf8'));
  variables.FIREBASE_ADMIN_CLIENT_EMAIL = j.client_email;
  variables.FIREBASE_ADMIN_PRIVATE_KEY = j.private_key;
}
let ok = 0;
for (const [nom, valeur] of Object.entries(variables)) {
  const args = [
    'dlx',
    'vercel',
    'env',
    'add',
    nom,
    '--environment',
    'production,preview',
    '--force',
    '--yes',
    '-p',
    PROJET,
  ];
  args.push(nom.startsWith('NEXT_PUBLIC_') ? '--no-sensitive' : '--sensitive');
  const r = spawnSync('pnpm', args, { input: valeur, encoding: 'utf8', shell: true });
  if (r.status === 0) ok += 1;
  else console.error(`ÉCHEC ${nom} : ${(r.stderr || r.stdout || '').trim().split('\n').pop()}`);
}
console.log(`${ok}/${Object.keys(variables).length} variables envoyées à ${PROJET}.`);
