/**
 * Prospection : fermeture et opposition à la prospection des entreprises RGE, lues en liste
 * (25 par page, par département) sur l'API Recherche d'entreprises : ~2 400 requêtes au lieu
 * de 58 000. Reprend au département où il s'est arrêté.
 *
 *   pnpm prospection:oppositions           entreprises RGE (≈ 2 400 requêtes, une demi-heure)
 *   pnpm prospection:oppositions --tous    toutes les entreprises recensées, par département et
 *                                          par code d'activité (≈ 45 000 requêtes, une dizaine d'heures)
 *
 * Produit `.prospection/verification-rge.jsonl` ou `.prospection/verification-tous.jsonl` (une
 * ligne par SIRET). Fichiers locaux seulement. Une requête toutes les 700 ms : l'API bride au-delà.
 */
import {
  appendFileSync,
  createReadStream,
  createWriteStream,
  existsSync,
  readFileSync,
} from 'node:fs';
import { createInterface } from 'node:readline';
import {
  METIERS_PAR_NAF,
  verifierUniteLegale,
  type VerificationRepertoire,
} from '@ph/core/prospection';

const TOUS = process.argv.includes('--tous');
const SUFFIXE = TOUS ? 'tous' : 'rge';
const ENTREPRISES = TOUS ? '.prospection/entreprises.jsonl' : '.prospection/entreprises-rge.jsonl';
const UNITES = `.prospection/unites-${SUFFIXE}.jsonl`;
const FAITS = `.prospection/unites-${SUFFIXE}-departements.txt`;
const SORTIE = `.prospection/verification-${SUFFIXE}.jsonl`;
/** Mode « tous » : une liste par département et par code d'activité (10 000 résultats au plus). */
const FILTRES = TOUS
  ? Object.keys(METIERS_PAR_NAF).map((naf) => `activite_principale=${naf}&etat_administratif=A`)
  : ['est_rge=true'];
const INTERVALLE_MS = 700;

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const lignes = (f: string) =>
  existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean) : [];

async function page(
  filtre: string,
  departement: string,
  n: number,
): Promise<{ results: unknown[]; total_pages: number }> {
  const url = `https://recherche-entreprises.api.gouv.fr/search?${filtre}&departement=${departement}&minimal=true&include=complements&per_page=25&page=${n}`;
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

async function entreprises(): Promise<{ siret: string; siren: string; departement: string }[]> {
  const liste: { siret: string; siren: string; departement: string }[] = [];
  for await (const l of createInterface({ input: createReadStream(ENTREPRISES, 'utf8') })) {
    if (!l) continue;
    const e = JSON.parse(l) as { siret: string; siren: string; departement: string };
    liste.push({ siret: e.siret, siren: e.siren, departement: e.departement });
  }
  return liste;
}

async function main(): Promise<void> {
  const liste = await entreprises();
  const departements = [...new Set(liste.map((e) => e.departement))].sort();
  const faits = new Set(lignes(FAITS));
  for (const d of departements) {
    for (const filtre of FILTRES) {
      const etape = TOUS ? `${d} ${filtre}` : d;
      if (faits.has(etape)) continue;
      const trouvees: string[] = [];
      let total = 1;
      for (let n = 1; n <= total; n += 1) {
        const p = await page(filtre, d, n);
        total = Math.min(p.total_pages, 400);
        for (const brut of p.results) {
          const v = verifierUniteLegale(brut);
          if (v) trouvees.push(JSON.stringify(v));
        }
        await pause(INTERVALLE_MS);
      }
      if (trouvees.length > 0) appendFileSync(UNITES, `${trouvees.join('\n')}\n`);
      appendFileSync(FAITS, `${etape}\n`);
      if (!TOUS || total >= 400 || trouvees.length >= 500)
        console.log(
          `département ${etape} : ${trouvees.length} entreprises${total >= 400 ? ' (PLAFOND 10 000 ATTEINT)' : ''}`,
        );
    }
    if (TOUS) console.log(`département ${d} terminé`);
  }

  const parSiren = new Map<string, VerificationRepertoire>();
  for await (const l of createInterface({ input: createReadStream(UNITES, 'utf8') })) {
    if (!l) continue;
    const { siren, ...v } = JSON.parse(l) as { siren: string } & VerificationRepertoire;
    parSiren.set(siren, v);
  }
  const bilan: Record<string, number> = {};
  const flux = createWriteStream(SORTIE);
  for (const e of liste) {
    const v = parSiren.get(e.siren);
    bilan[v?.verdict ?? 'non_trouvee'] = (bilan[v?.verdict ?? 'non_trouvee'] ?? 0) + 1;
    if (v && !flux.write(`${JSON.stringify({ siret: e.siret, ...v })}\n`))
      await new Promise((ok) => flux.once('drain', ok));
  }
  await new Promise((fin) => flux.end(fin));
  console.log('Terminé.', JSON.stringify(bilan));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
