/**
 * Prospection : charge les entreprises préparées (`.prospection/entreprises.jsonl` et leur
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
import type { EntrepriseListe, VerificationRepertoire } from '@ph/core/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import { createReadStream, existsSync } from 'node:fs';
import { createInterface } from 'node:readline';

const ENTREPRISES = '.prospection/entreprises.jsonl';
/** Le second, plus complet et plus récent, l'emporte quand il existe. */
const VERIFICATIONS = [
  '.prospection/verification-rge.jsonl',
  '.prospection/verification-emails.jsonl',
  '.prospection/verification-tous.jsonl',
];
const PAQUET = 3000;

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

  if (!existsSync(ENTREPRISES))
    throw new Error(`Rien à charger : lancez d'abord pnpm prospection:fusion.`);
  const departement = option('--departement');
  const limite = Number(option('--limite') ?? Infinity);

  const verifications = new Map<string, VerificationRepertoire>();
  for (const f of VERIFICATIONS.filter((x) => existsSync(x))) {
    for await (const l of createInterface({ input: createReadStream(f, 'utf8') })) {
      if (!l) continue;
      const { siret, ...v } = JSON.parse(l) as { siret: string } & VerificationRepertoire;
      verifications.set(siret, v);
    }
  }

  console.log(
    `Chargement → ${projet}${estEmulateur() ? ' (émulateur)' : ''}, ${verifications.size} vérifications connues`,
  );
  // Le fichier fait plus d'un million de lignes : lu en flux, chargé par paquets.
  const db = getFirestore(app);
  const bilan = {
    lues: 0,
    creees: 0,
    misesAJour: 0,
    inchangees: 0,
    parContact: {} as Record<string, number>,
  };
  const debut = Date.now();
  const charger = async (paquet: EntrepriseListe[]) => {
    const b = await importerEntreprisesProspect(db, paquet, verifications, Date.now());
    bilan.creees += b.creees;
    bilan.misesAJour += b.misesAJour;
    bilan.inchangees += b.inchangees;
    for (const [k, n] of Object.entries(b.parContact))
      bilan.parContact[k] = (bilan.parContact[k] ?? 0) + n;
    console.log(`  ${bilan.lues} entreprises, ${Math.round((Date.now() - debut) / 1000)} s`);
  };
  let paquet: EntrepriseListe[] = [];
  for await (const l of createInterface({ input: createReadStream(ENTREPRISES, 'utf8') })) {
    if (!l) continue;
    const e = JSON.parse(l) as EntrepriseListe;
    if (departement && e.departement !== departement) continue;
    if (bilan.lues >= limite) break;
    bilan.lues += 1;
    paquet.push(e);
    if (paquet.length === PAQUET) {
      await charger(paquet);
      paquet = [];
    }
  }
  if (paquet.length > 0) await charger(paquet);
  console.log(JSON.stringify(bilan, null, 2));
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
