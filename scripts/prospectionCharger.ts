/**
 * Prospection : charge les entreprises préparées (`.prospection/entreprises-rge.jsonl` et leur
 * vérification) dans la collection `entreprisesProspect`. N'envoie aucun email.
 *
 *   pnpm prospection:charger                    émulateur (FIRESTORE_EMULATOR_HOST requis)
 *   pnpm prospection:charger <id-du-projet>     vrai projet : l'identifiant doit être ressaisi
 *   options : --limite N, --departement 33
 *
 * Rejouable : un SIRET = un document, les documents identiques ne sont pas réécrits.
 */
import './env';
import { appAdmin, estEmulateur } from '@ph/firebase/admin';
import { importerEntreprisesProspect } from '@ph/firebase/prospection';
import type { EntrepriseRge, VerificationRepertoire } from '@ph/core/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import { existsSync, readFileSync } from 'node:fs';

const ENTREPRISES = '.prospection/entreprises-rge.jsonl';
const VERIFICATIONS = '.prospection/verification-rge.jsonl';

const lignes = <T>(f: string): T[] =>
  existsSync(f)
    ? readFileSync(f, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l) as T)
    : [];
const option = (nom: string) => {
  const i = process.argv.indexOf(nom);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

async function main(): Promise<void> {
  const app = appAdmin();
  const projet = app.options.projectId ?? process.env.GCLOUD_PROJECT ?? '';
  if (!estEmulateur()) {
    const demande = process.argv.slice(2).find((a) => !a.startsWith('--') && !/^\d+$/.test(a));
    if (!demande || demande !== projet)
      throw new Error(
        `Vous allez écrire dans le VRAI projet « ${projet || 'inconnu'} ». Relancez avec : pnpm prospection:charger ${projet || '<id-du-projet>'}`,
      );
  }

  let entreprises = lignes<EntrepriseRge>(ENTREPRISES);
  if (entreprises.length === 0)
    throw new Error(`Rien à charger : lancez d'abord pnpm prospection:rge.`);
  const departement = option('--departement');
  if (departement) entreprises = entreprises.filter((e) => e.departement === departement);
  const limite = Number(option('--limite') ?? Infinity);
  entreprises = entreprises.slice(0, limite);

  const verifications = new Map<string, VerificationRepertoire>();
  for (const { siret, ...v } of lignes<{ siret: string } & VerificationRepertoire>(VERIFICATIONS)) {
    verifications.set(siret, v);
  }

  console.log(
    `${entreprises.length} entreprises → ${projet}${estEmulateur() ? ' (émulateur)' : ''}, ${verifications.size} vérifications connues`,
  );
  const bilan = await importerEntreprisesProspect(
    getFirestore(app),
    entreprises,
    verifications,
    Date.now(),
    (n) => n % 3000 === 0 && console.log(`  ${n}`),
  );
  console.log(JSON.stringify(bilan, null, 2));
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
