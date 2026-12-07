/**
 * Prospection, source 2 : répertoire Sirene (Insee, Licence Ouverte 2.0), fichiers stock mensuels.
 * Garde les établissements actifs du bâtiment (codes NAF de `METIERS_PAR_NAF`), en diffusion
 * complète, et leur donne un nom à partir de l'unité légale.
 *
 *   pnpm prospection:sirene
 *
 * Attend `.prospection/sirene/StockEtablissement.zip` et `StockUniteLegale.zip` (data.gouv.fr).
 * Produit `.prospection/entreprises-sirene.jsonl`. Aucune dépendance : le zip (un seul fichier
 * CSV compressé) est lu en flux. Fichiers locaux seulement.
 */
import {
  closeSync,
  existsSync,
  readFileSync,
  createReadStream,
  createWriteStream,
  openSync,
  readSync,
  writeFileSync,
} from 'node:fs';
import { createInterface } from 'node:readline';
import { createInflateRaw } from 'node:zlib';
import {
  METIERS_PAR_NAF,
  entrepriseDepuisSirene,
  type EntrepriseSirene,
  type EtablissementSirene,
  type UniteLegaleSirene,
} from '@ph/core/prospection';

const DOSSIER = '.prospection/sirene';
const SORTIE = '.prospection/entreprises-sirene.jsonl';
const BILAN = '.prospection/bilan-sirene.json';
/** Entreprises connues par une autre source : suivies même si leur code d'activité est hors liste. */
const SUIVIES = [
  '.prospection/entreprises-rge.jsonl',
  '.prospection/entreprises-rge-historique.jsonl',
];

/** Flux des lignes du CSV contenu dans un zip à fichier unique. */
function lignesDuZip(chemin: string): AsyncIterable<string> {
  const entete = Buffer.alloc(30);
  const f = openSync(chemin, 'r');
  readSync(f, entete, 0, 30, 0);
  closeSync(f);
  if (entete.readUInt32LE(0) !== 0x04034b50) throw new Error(`${chemin} : pas un fichier zip`);
  if (entete.readUInt16LE(8) !== 8) throw new Error(`${chemin} : compression inattendue`);
  const debut = 30 + entete.readUInt16LE(26) + entete.readUInt16LE(28);
  const flux = createReadStream(chemin, { start: debut }).pipe(createInflateRaw());
  return createInterface({ input: flux, crlfDelay: Infinity });
}

function champs(ligne: string): string[] {
  if (!ligne.includes('"')) return ligne.split(',');
  const sortie: string[] = [];
  let courant = '';
  let entreGuillemets = false;
  for (let i = 0; i < ligne.length; i += 1) {
    const c = ligne[i]!;
    if (entreGuillemets) {
      if (c !== '"') courant += c;
      else if (ligne[i + 1] === '"') {
        courant += '"';
        i += 1;
      } else entreGuillemets = false;
    } else if (c === '"') entreGuillemets = true;
    else if (c === ',') {
      sortie.push(courant);
      courant = '';
    } else courant += c;
  }
  sortie.push(courant);
  return sortie;
}

/** Lit un CSV en ne gardant que les colonnes demandées ; `garder` filtre au plus tôt. */
async function lire<T>(
  chemin: string,
  colonnes: readonly (keyof T & string)[],
  garder: (ligne: T) => boolean,
): Promise<{ gardees: T[]; lues: number }> {
  const gardees: T[] = [];
  let index: number[] | undefined;
  let lues = 0;
  for await (const ligne of lignesDuZip(chemin)) {
    const c = champs(ligne);
    if (!index) {
      index = colonnes.map((col) => {
        const i = c.indexOf(col);
        if (i < 0) throw new Error(`${chemin} : colonne « ${col} » absente`);
        return i;
      });
      continue;
    }
    lues += 1;
    if (lues % 5_000_000 === 0)
      console.log(`  ${lues / 1e6} millions de lignes, ${gardees.length} gardées`);
    const objet = {} as Record<string, string>;
    colonnes.forEach((col, k) => (objet[col] = c[index![k]!] ?? ''));
    // Recopie des chaînes : sans elle, chaque champ retient en mémoire sa ligne entière.
    if (garder(objet as T)) gardees.push(JSON.parse(JSON.stringify(objet)) as T);
  }
  return { gardees, lues };
}

async function main(): Promise<void> {
  const nafs = new Set(Object.keys(METIERS_PAR_NAF));
  const suivies = new Map<string, string[]>();
  for (const f of SUIVIES.filter((x) => existsSync(x))) {
    for (const l of readFileSync(f, 'utf8').split('\n')) {
      if (!l) continue;
      const e = JSON.parse(l) as { siret: string; metiers: string[] };
      if (!suivies.has(e.siret)) suivies.set(e.siret, e.metiers);
    }
  }
  console.log(`${suivies.size} entreprises suivies (autres sources)`);
  console.log('Établissements…');
  const etablissements = await lire<EtablissementSirene>(
    `${DOSSIER}/StockEtablissement.zip`,
    [
      'siret',
      'etatAdministratifEtablissement',
      'statutDiffusionEtablissement',
      'activitePrincipaleEtablissement',
      'activitePrincipaleNAF25Etablissement',
      'numeroVoieEtablissement',
      'typeVoieEtablissement',
      'libelleVoieEtablissement',
      'codePostalEtablissement',
      'libelleCommuneEtablissement',
      'coordonneeLambertAbscisseEtablissement',
      'coordonneeLambertOrdonneeEtablissement',
      'enseigne1Etablissement',
      'denominationUsuelleEtablissement',
    ],
    (e) =>
      e.etatAdministratifEtablissement === 'A' &&
      (nafs.has(e.activitePrincipaleEtablissement) || suivies.has(e.siret)),
  );
  console.log(`  ${etablissements.lues} lus, ${etablissements.gardees.length} actifs du bâtiment`);

  const sirens = new Set(etablissements.gardees.map((e) => e.siret.slice(0, 9)));
  console.log('Unités légales…');
  const unites = await lire<UniteLegaleSirene>(
    `${DOSSIER}/StockUniteLegale.zip`,
    [
      'siren',
      'etatAdministratifUniteLegale',
      'statutDiffusionUniteLegale',
      'denominationUniteLegale',
      'denominationUsuelle1UniteLegale',
      'categorieJuridiqueUniteLegale',
      'prenomUsuelUniteLegale',
      'nomUniteLegale',
      'nomUsageUniteLegale',
    ],
    (u) => sirens.has(u.siren),
  );
  const parSiren = new Map(unites.gardees.map((u) => [u.siren, u]));

  const bilan = {
    date: new Date().toISOString().slice(0, 10),
    etablissementsLus: etablissements.lues,
    actifsDuBatiment: etablissements.gardees.length,
    diffusionPartielle: 0,
    autresEcartees: 0,
    entreprises: 0,
    entrepreneursIndividuels: 0,
    avecPosition: 0,
    parMetierPrincipal: {} as Record<string, number>,
    parDepartement: {} as Record<string, number>,
  };
  const flux = createWriteStream(SORTIE);
  const compter = (o: Record<string, number>, k: string) => (o[k] = (o[k] ?? 0) + 1);
  for (const e of etablissements.gardees) {
    const u = parSiren.get(e.siret.slice(0, 9));
    const entreprise: EntrepriseSirene | null = entrepriseDepuisSirene(e, u, suivies.get(e.siret));
    if (!entreprise) {
      if (e.statutDiffusionEtablissement !== 'O' || (u && u.statutDiffusionUniteLegale !== 'O'))
        bilan.diffusionPartielle += 1;
      else bilan.autresEcartees += 1;
      continue;
    }
    flux.write(`${JSON.stringify(entreprise)}\n`);
    bilan.entreprises += 1;
    if (entreprise.entrepreneurIndividuel) bilan.entrepreneursIndividuels += 1;
    if (entreprise.geo) bilan.avecPosition += 1;
    compter(bilan.parMetierPrincipal, entreprise.metierPrincipal);
    compter(bilan.parDepartement, entreprise.departement);
  }
  await new Promise((fin) => flux.end(fin));
  writeFileSync(BILAN, `${JSON.stringify(bilan, null, 2)}\n`);
  console.log(JSON.stringify({ ...bilan, parDepartement: '(voir le fichier)' }, null, 2));
  console.log(`\n${bilan.entreprises} entreprises → ${SORTIE}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
