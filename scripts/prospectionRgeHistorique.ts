/**
 * Prospection, source 1 bis : historique des entreprises RGE depuis 2014 (ADEME, Licence Ouverte).
 * 5,8 millions de lignes réduites à la volée à une ligne par SIRET (qualification la plus
 * récente, domaines cumulés), au format de la liste courante.
 *
 *   pnpm prospection:rge-historique
 *
 * Produit `.prospection/rge/rge-historique.jsonl`. Fichiers locaux seulement.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const SORTIE = '.prospection/rge/rge-historique.jsonl';
const CHAMPS =
  'siret,nom_entreprise,adresse,code_postal,commune,latitude,longitude,telephone,email,site_internet,domaine,organisme,date_fin';
const DEPART = `https://data.ademe.fr/data-fair/api/v1/datasets/historique-rge/lines?size=10000&select=${CHAMPS}`;

interface Ligne {
  siret?: string;
  domaine?: string;
  organisme?: string;
  date_fin?: string;
  [champ: string]: unknown;
}
interface Reduit {
  derniere: Ligne;
  domaines: Set<string>;
  organismes: Set<string>;
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function page(url: string): Promise<{ results: Ligne[]; next?: string }> {
  for (let essai = 1; ; essai += 1) {
    try {
      const r = await fetch(url, {
        headers: { 'User-Agent': 'import-rge/1.0' },
        signal: AbortSignal.timeout(120_000),
      });
      if (r.ok) return (await r.json()) as { results: Ligne[]; next?: string };
    } catch {
      // Coupure réseau : nouvel essai.
    }
    if (essai >= 8) throw new Error(`ADEME : abandon après 8 essais (${url})`);
    await pause(5000 * essai);
  }
}

async function main(): Promise<void> {
  mkdirSync('.prospection/rge', { recursive: true });
  const parSiret = new Map<string, Reduit>();
  let lues = 0;
  for (let url: string | undefined = DEPART; url;) {
    const { results, next } = await page(url);
    for (const l of results) {
      const siret = String(l.siret ?? '');
      let r = parSiret.get(siret);
      if (!r)
        parSiret.set(siret, (r = { derniere: l, domaines: new Set(), organismes: new Set() }));
      if ((l.date_fin ?? '') > (r.derniere.date_fin ?? '')) r.derniere = l;
      if (l.domaine) r.domaines.add(l.domaine);
      if (l.organisme) r.organismes.add(l.organisme);
    }
    lues += results.length;
    if (lues % 200_000 === 0) console.log(`  ${lues} lignes, ${parSiret.size} SIRET`);
    url = results.length > 0 ? next : undefined;
  }
  const sortie: string[] = [];
  for (const [siret, r] of parSiret) {
    const { _score, date_fin, ...reste } = r.derniere as Ligne & { _score?: unknown };
    void _score;
    sortie.push(
      JSON.stringify({
        ...reste,
        siret,
        domaine: [...r.domaines].join('; '),
        organismes: [...r.organismes],
        lien_date_fin: date_fin,
      }),
    );
  }
  writeFileSync(SORTIE, `${sortie.join('\n')}\n`);
  console.log(`Terminé : ${lues} lignes → ${parSiret.size} SIRET → ${SORTIE}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
