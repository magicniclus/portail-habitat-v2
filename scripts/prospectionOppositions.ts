/**
 * Prospection : fermeture et opposition à la prospection des entreprises RGE, lues en liste
 * (25 par page, par département) sur l'API Recherche d'entreprises : ~2 400 requêtes au lieu
 * de 58 000. Reprend au département où il s'est arrêté.
 *
 *   pnpm prospection:oppositions
 *
 * Produit `.prospection/verification-rge.jsonl` (une ligne par SIRET). Fichiers locaux seulement.
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { verifierUniteLegale, type VerificationRepertoire } from '@ph/core/prospection';

const ENTREPRISES = '.prospection/entreprises-rge.jsonl';
const UNITES = '.prospection/unites-rge.jsonl';
const FAITS = '.prospection/unites-rge-departements.txt';
const SORTIE = '.prospection/verification-rge.jsonl';
const INTERVALLE_MS = 700;

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const lignes = (f: string) =>
  existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean) : [];

async function page(
  departement: string,
  n: number,
): Promise<{ results: unknown[]; total_pages: number }> {
  const url = `https://recherche-entreprises.api.gouv.fr/search?est_rge=true&departement=${departement}&minimal=true&include=complements&per_page=25&page=${n}`;
  for (let essai = 1; ; essai += 1) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': 'verification-repertoire/1.0' },
        signal: AbortSignal.timeout(30_000),
      });
      if (r.ok) return (await r.json()) as { results: unknown[]; total_pages: number };
      if (r.status === 429) await pause((Number(r.headers.get('retry-after')) || 10) * 1000);
      else if (r.status === 400) return { results: [], total_pages: 0 };
    } catch {
      // Coupure réseau : nouvel essai.
    }
    if (essai >= 8)
      throw new Error(`Département ${departement}, page ${n} : abandon après 8 essais`);
    await pause(5000 * essai);
  }
}

async function main(): Promise<void> {
  const entreprises = lignes(ENTREPRISES).map(
    (l) => JSON.parse(l) as { siret: string; siren: string; departement: string },
  );
  const departements = [...new Set(entreprises.map((e) => e.departement))].sort();
  const faits = new Set(lignes(FAITS));
  for (const d of departements) {
    if (faits.has(d)) continue;
    const trouvees: string[] = [];
    let total = 1;
    for (let n = 1; n <= total; n += 1) {
      const p = await page(d, n);
      total = Math.min(p.total_pages, 400);
      for (const brut of p.results) {
        const v = verifierUniteLegale(brut);
        if (v) trouvees.push(JSON.stringify(v));
      }
      await pause(INTERVALLE_MS);
    }
    if (trouvees.length > 0) appendFileSync(UNITES, `${trouvees.join('\n')}\n`);
    appendFileSync(FAITS, `${d}\n`);
    console.log(
      `département ${d} : ${trouvees.length} entreprises${total >= 400 ? ' (PLAFOND 10 000 ATTEINT)' : ''}`,
    );
  }

  const parSiren = new Map<string, VerificationRepertoire>();
  for (const l of lignes(UNITES)) {
    const { siren, ...v } = JSON.parse(l) as { siren: string } & VerificationRepertoire;
    parSiren.set(siren, v);
  }
  const bilan: Record<string, number> = {};
  const sortie: string[] = [];
  for (const e of entreprises) {
    const v = parSiren.get(e.siren);
    bilan[v?.verdict ?? 'non_trouvee'] = (bilan[v?.verdict ?? 'non_trouvee'] ?? 0) + 1;
    if (v) sortie.push(JSON.stringify({ siret: e.siret, ...v }));
  }
  writeFileSync(SORTIE, `${sortie.join('\n')}\n`);
  console.log('Terminé.', JSON.stringify(bilan));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
