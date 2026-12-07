/**
 * Prospection : réunit toutes les sources par SIRET en un seul fichier prêt à charger.
 *
 *   pnpm prospection:fusion
 *
 * Lit `.prospection/entreprises-sirene.jsonl` (existence, identité) et les fichiers RGE
 * (contacts, qualifications). Produit `.prospection/entreprises.jsonl` et un bilan.
 */
import {
  createReadStream,
  createWriteStream,
  existsSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { createInterface } from 'node:readline';
import {
  fusionnerSources,
  type EmailDuSite,
  type EntrepriseRge,
  type EntrepriseSirene,
} from '@ph/core/prospection';

const SIRENE = '.prospection/entreprises-sirene.jsonl';
/** Du plus fiable au moins fiable : la première source qui connaît un SIRET l'emporte. */
const RGE = ['.prospection/entreprises-rge.jsonl', '.prospection/entreprises-rge-historique.jsonl'];
/** Adresses relevées sur les sites des entreprises (`pnpm prospection:emails-sites`). */
const SITES = '.prospection/emails-sites.jsonl';
/** Diagnostiqueurs certifiés rapprochés (`pnpm prospection:diagnostiqueurs`), par SIRET. */
const DIAGNOSTIQUEURS = '.prospection/emails-diagnostiqueurs.jsonl';
const SORTIE = '.prospection/entreprises.jsonl';
/** Entreprises avec un email pas encore vérifiées au répertoire (fermeture, opposition). */
const A_VERIFIER = '.prospection/entreprises-emails.jsonl';
const VERIFICATIONS = [
  '.prospection/verification-rge.jsonl',
  '.prospection/verification-emails.jsonl',
  '.prospection/verification-tous.jsonl',
];
const BILAN = '.prospection/bilan.json';

async function main(): Promise<void> {
  const rge = new Map<string, EntrepriseRge>();
  for (const f of RGE.filter((x) => existsSync(x))) {
    for (const l of readFileSync(f, 'utf8').split('\n')) {
      if (!l) continue;
      const e = JSON.parse(l) as EntrepriseRge;
      if (!rge.has(e.siret)) rge.set(e.siret, e);
    }
  }
  // Par SIREN : le site est celui de l'entreprise, donc de tous ses établissements.
  const sites = new Map<string, EmailDuSite>();
  if (existsSync(SITES)) {
    for (const l of readFileSync(SITES, 'utf8').split('\n')) {
      if (!l) continue;
      const s = JSON.parse(l) as { siret: string; issue: string; site?: string; email?: string };
      if (s.issue === 'trouve' && s.site) sites.set(s.siret.slice(0, 9), s as EmailDuSite);
    }
  }
  const diagnostiqueurs = new Map<string, EmailDuSite>();
  if (existsSync(DIAGNOSTIQUEURS)) {
    for (const l of readFileSync(DIAGNOSTIQUEURS, 'utf8').split('\n')) {
      if (!l) continue;
      const d = JSON.parse(l) as EmailDuSite & { siret: string };
      diagnostiqueurs.set(d.siret, { ...d, source: 'diagnostiqueurs' });
    }
  }
  const bilan = {
    date: new Date().toISOString().slice(0, 10),
    entreprises: 0,
    avecEmail: 0,
    emailsDuSite: 0,
    emailsNonVerifies: 0,
    emailsDiagnostiqueurs: 0,
    emailAVerifier: 0,
    avecTelephone: 0,
    avecPortable: 0,
    avecSite: 0,
    rgeConnues: rge.size,
    rgeRetrouvees: 0,
    parSource: {} as Record<string, number>,
    parMetierPrincipal: {} as Record<string, number>,
    parDepartement: {} as Record<string, number>,
  };
  const compter = (o: Record<string, number>, k: string) => (o[k] = (o[k] ?? 0) + 1);
  const verifiees = new Set<string>();
  for (const f of VERIFICATIONS.filter((x) => existsSync(x))) {
    for await (const l of createInterface({ input: createReadStream(f, 'utf8') }))
      if (l) verifiees.add((JSON.parse(l) as { siret: string }).siret);
  }
  const aVerifier = createWriteStream(A_VERIFIER);
  const flux = createWriteStream(SORTIE);
  for await (const l of createInterface({ input: createReadStream(SIRENE, 'utf8') })) {
    if (!l) continue;
    const s = JSON.parse(l) as EntrepriseSirene;
    const r = rge.get(s.siret);
    const e = fusionnerSources(s, r, diagnostiqueurs.get(s.siret) ?? sites.get(s.siren));
    if (!e) continue;
    if (!flux.write(`${JSON.stringify(e)}\n`)) await new Promise((ok) => flux.once('drain', ok));
    bilan.entreprises += 1;
    if (r) bilan.rgeRetrouvees += 1;
    if (e.email) bilan.avecEmail += 1;
    if (e.email && !verifiees.has(e.siret)) {
      bilan.emailsNonVerifies += 1;
      aVerifier.write(`${JSON.stringify({ siret: e.siret })}\n`);
    }
    if (e.sources.includes('site')) bilan.emailsDuSite += 1;
    if (e.sources.includes('diagnostiqueurs')) bilan.emailsDiagnostiqueurs += 1;
    if (e.contact === 'a_verifier') bilan.emailAVerifier += 1;
    if (e.telephone) bilan.avecTelephone += 1;
    if (/^\+33[67]/.test(e.telephone ?? '')) bilan.avecPortable += 1;
    if (e.siteWeb) bilan.avecSite += 1;
    compter(bilan.parSource, e.sources.join('+'));
    compter(bilan.parMetierPrincipal, e.metierPrincipal);
    compter(bilan.parDepartement, e.departement);
  }
  await new Promise((fin) => flux.end(fin));
  await new Promise((fin) => aVerifier.end(fin));
  writeFileSync(BILAN, `${JSON.stringify(bilan, null, 2)}\n`);
  console.log(JSON.stringify({ ...bilan, parDepartement: '(voir le fichier)' }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
