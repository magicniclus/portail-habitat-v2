/**
 * Prospection, source 1 : liste des entreprises RGE (ADEME, Licence Ouverte 2.0).
 *
 *   pnpm prospection:rge              télécharge la liste puis prépare les entreprises
 *   pnpm prospection:rge --sans-telechargement   repart du fichier déjà téléchargé
 *
 * N'écrit que des fichiers locaux dans `.prospection/` (hors dépôt) : aucune base, aucun envoi.
 */
import { createReadStream, createWriteStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { entreprisesDepuisRge, type LigneRge } from '@ph/core/prospection';

const DOSSIER = '.prospection/rge';
const BRUT = `${DOSSIER}/rge-lignes.jsonl`;
const SORTIE = '.prospection/entreprises-rge.jsonl';
const BILAN = '.prospection/bilan-rge.json';
const CHAMPS = [
  'siret',
  'nom_entreprise',
  'adresse',
  'code_postal',
  'commune',
  'latitude',
  'longitude',
  'telephone',
  'email',
  'site_internet',
  'domaine',
  'organisme',
  'particulier',
  'lien_date_fin',
];
const API = `https://data.ademe.fr/data-fair/api/v1/datasets/liste-des-entreprises-rge-2/lines?size=10000&select=${CHAMPS.join(',')}`;

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function page(url: string): Promise<{ results: LigneRge[]; next?: string }> {
  for (let essai = 1; ; essai += 1) {
    const reponse = await fetch(url, { headers: { 'User-Agent': 'import-rge/1.0' } });
    if (reponse.ok) return (await reponse.json()) as { results: LigneRge[]; next?: string };
    if (essai === 5) throw new Error(`ADEME : HTTP ${reponse.status}`);
    await pause(3000 * essai);
  }
}

async function telecharger(): Promise<void> {
  mkdirSync(DOSSIER, { recursive: true });
  const flux = createWriteStream(BRUT);
  let total = 0;
  for (let url: string | undefined = API; url; ) {
    const { results, next } = await page(url);
    for (const ligne of results) flux.write(`${JSON.stringify(ligne)}\n`);
    total += results.length;
    console.log(`  ${total} lignes`);
    url = results.length > 0 ? next : undefined;
  }
  await new Promise((fin) => flux.end(fin));
}

async function lire(): Promise<LigneRge[]> {
  const lignes: LigneRge[] = [];
  for await (const l of createInterface({ input: createReadStream(BRUT, 'utf8') })) {
    if (l) lignes.push(JSON.parse(l) as LigneRge);
  }
  return lignes;
}

async function main(): Promise<void> {
  if (!process.argv.includes('--sans-telechargement') || !existsSync(BRUT)) {
    console.log('Téléchargement de la liste RGE (ADEME)…');
    await telecharger();
  }
  const aujourdHui = new Date().toISOString().slice(0, 10);
  const { entreprises, bilan } = entreprisesDepuisRge(await lire(), aujourdHui);

  const flux = createWriteStream(SORTIE);
  for (const e of entreprises) flux.write(`${JSON.stringify(e)}\n`);
  await new Promise((fin) => flux.end(fin));

  const compter = (cle: (e: (typeof entreprises)[number]) => string) => {
    const n: Record<string, number> = {};
    for (const e of entreprises) n[cle(e)] = (n[cle(e)] ?? 0) + 1;
    return Object.fromEntries(Object.entries(n).sort((a, b) => b[1] - a[1]));
  };
  const resume = {
    date: aujourdHui,
    ...bilan,
    aVerifier: entreprises.filter((e) => e.contact === 'a_verifier').length,
    avecSite: entreprises.filter((e) => e.siteWeb).length,
    parMetierPrincipal: compter((e) => e.metierPrincipal),
    parDepartement: compter((e) => e.departement),
  };
  writeFileSync(BILAN, `${JSON.stringify(resume, null, 2)}\n`);
  console.log(JSON.stringify({ ...resume, parDepartement: '(voir le fichier)' }, null, 2));
  console.log(`\n${entreprises.length} entreprises → ${SORTIE}\nBilan → ${BILAN}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
