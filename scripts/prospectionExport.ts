/**
 * Prospection : met les entreprises trouvées dans des tableaux lisibles avec Excel.
 *
 *   pnpm prospection:export
 *
 * Produit dans `.prospection/export/` :
 *   - `contactables.csv` : les entreprises avec un email, vérifiées ni fermées ni opposées ;
 *   - `departements/33.csv` : toutes les entreprises d'un département (une par ligne).
 * Fichiers locaux seulement (ils contiennent des coordonnées : ne pas les diffuser).
 */
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  type WriteStream,
} from 'node:fs';
import { createInterface } from 'node:readline';
import { contactApresVerification, type EntrepriseListe } from '@ph/core/prospection';

const ENTREPRISES = '.prospection/entreprises.jsonl';
const VERIFICATIONS = [
  '.prospection/verification-rge.jsonl',
  '.prospection/verification-emails.jsonl',
  '.prospection/verification-tous.jsonl',
];
const DOSSIER = '.prospection/export';
const COLONNES = [
  'SIRET',
  'Nom',
  'Métier principal',
  'Autres métiers',
  'Adresse',
  'Code postal',
  'Commune',
  'Département',
  'Téléphone',
  'Email',
  'Site internet',
  'RGE valable jusqu’au',
  'Entrepreneur individuel',
  'État du contact',
  'Sources',
];
const cellule = (v: unknown) => {
  if (typeof v === 'object' && v !== null && 'brut' in v)
    return `"${String(v.brut).replace(/"/g, '""')}"`;
  const t = v === undefined || v === null ? '' : String(v);
  // Excel : pas de formule cachée dans une cellule, guillemets doublés.
  const sur = /^[=+\-@]/.test(t) && !/^\+\d+$/.test(t) ? `'${t}` : t;
  return /[";\n]/.test(sur) ? `"${sur.replace(/"/g, '""')}"` : sur;
};
const SIRET_TEXTE = (s: string) => ({ brut: `="${s}"` });
const ligne = (c: unknown[]) => `${c.map(cellule).join(';')}\r\n`;

async function main(): Promise<void> {
  mkdirSync(`${DOSSIER}/departements`, { recursive: true });
  const verdicts = new Map<string, string>();
  for (const f of VERIFICATIONS.filter((x) => existsSync(x))) {
    for await (const l of createInterface({ input: createReadStream(f, 'utf8') })) {
      if (!l) continue;
      const v = JSON.parse(l) as { siret: string; verdict: string };
      if (!verdicts.has(v.siret)) verdicts.set(v.siret, v.verdict);
    }
  }
  const fichiers = new Map<string, WriteStream>();
  const ouvrir = (chemin: string) => {
    let f = fichiers.get(chemin);
    if (!f) {
      f = createWriteStream(chemin);
      // Marque d'encodage : Excel lit alors les accents correctement.
      f.write(`${String.fromCharCode(0xfeff)}${ligne(COLONNES)}`);
      fichiers.set(chemin, f);
    }
    return f;
  };
  const bilan = { entreprises: 0, contactables: 0 };
  for await (const l of createInterface({ input: createReadStream(ENTREPRISES, 'utf8') })) {
    if (!l) continue;
    const e = JSON.parse(l) as EntrepriseListe;
    const contact = contactApresVerification(e.contact, verdicts.get(e.siret) as never, undefined);
    const texte = ligne([
      // Écrit comme un texte : Excel garde les 14 chiffres et les zéros du début.
      SIRET_TEXTE(e.siret),
      e.nom,
      e.metierPrincipal,
      e.metiers.filter((m) => m !== e.metierPrincipal).join(', '),
      e.adresse,
      e.codePostal,
      e.commune,
      e.departement,
      e.telephone,
      e.email,
      e.siteWeb,
      e.rge?.valideJusquau,
      e.entrepreneurIndividuel ? 'oui' : 'non',
      contact,
      e.sources.join(' + '),
    ]);
    bilan.entreprises += 1;
    const dep = ouvrir(`${DOSSIER}/departements/${e.departement}.csv`);
    if (!dep.write(texte)) await new Promise((ok) => dep.once('drain', ok));
    if (contact === 'contactable') {
      bilan.contactables += 1;
      ouvrir(`${DOSSIER}/contactables.csv`).write(texte);
    }
  }
  await Promise.all([...fichiers.values()].map((f) => new Promise((fin) => f.end(fin))));
  console.log(bilan, `→ ${DOSSIER}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
