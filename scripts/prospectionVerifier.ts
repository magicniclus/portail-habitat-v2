/**
 * Prospection : vérifie chaque entreprise au répertoire public (API Recherche d'entreprises,
 * gratuite, sans clé) : fermeture, opposition à la prospection, diffusion partielle, code NAF.
 *
 *   pnpm prospection:verifier [fichier d'entreprises] [--limite N]
 *
 * Reprend où il s'est arrêté (une ligne par SIRET déjà vérifié). 5 requêtes par seconde
 * (limite de l'API : 7). N'écrit que des fichiers locaux dans `.prospection/`.
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { verifierAuRepertoire, type VerificationRepertoire } from '@ph/core/prospection';

const args = process.argv.slice(2);
const ENTREE = args.find((a) => a.endsWith('.jsonl')) ?? '.prospection/entreprises-rge.jsonl';
const SORTIE = ENTREE.replace(/entreprises-/, 'verification-');
const iLimite = args.indexOf('--limite');
const LIMITE = iLimite >= 0 ? Number(args[iLimite + 1]) : Infinity;
const INTERVALLE_MS = 200;
const EN_VOL_MAX = 8;

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const lignes = (f: string) => readFileSync(f, 'utf8').split('\n').filter(Boolean);

let frein = 0;

async function verifier(siret: string): Promise<VerificationRepertoire | null> {
  const url = `https://recherche-entreprises.api.gouv.fr/search?q=${siret}&per_page=3`;
  for (let essai = 1; essai <= 6; essai += 1) {
    if (frein > Date.now()) await pause(frein - Date.now());
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': 'verification-repertoire/1.0' },
        signal: AbortSignal.timeout(20_000),
      });
      if (r.ok) return verifierAuRepertoire(await r.json(), siret);
      if (r.status === 429) frein = Date.now() + (Number(r.headers.get('retry-after')) || 5) * 1000;
      else if (r.status < 500) return { verdict: 'introuvable' };
    } catch {
      // Coupure réseau ou délai dépassé : nouvel essai.
    }
    await pause(1500 * essai);
  }
  return null;
}

async function main(): Promise<void> {
  const faits = new Set(
    existsSync(SORTIE) ? lignes(SORTIE).map((l) => (JSON.parse(l) as { siret: string }).siret) : [],
  );
  const aFaire = lignes(ENTREE)
    .map((l) => (JSON.parse(l) as { siret: string }).siret)
    .filter((s) => !faits.has(s))
    .slice(0, LIMITE);
  console.log(`${faits.size} déjà vérifiées, ${aFaire.length} à vérifier → ${SORTIE}`);

  const bilan: Record<string, number> = {};
  let enVol = 0;
  let finies = 0;
  let echecs = 0;
  for (const siret of aFaire) {
    while (enVol >= EN_VOL_MAX) await pause(20);
    enVol += 1;
    void verifier(siret).then((v) => {
      enVol -= 1;
      finies += 1;
      if (v) {
        appendFileSync(SORTIE, `${JSON.stringify({ siret, ...v })}\n`);
        bilan[v.verdict] = (bilan[v.verdict] ?? 0) + 1;
      } else echecs += 1;
      if (finies % 1000 === 0) console.log(finies, JSON.stringify(bilan), `échecs ${echecs}`);
    });
    await pause(INTERVALLE_MS);
  }
  while (enVol > 0) await pause(50);
  console.log('Terminé.', JSON.stringify(bilan), `échecs ${echecs} (relancer pour les reprendre)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
