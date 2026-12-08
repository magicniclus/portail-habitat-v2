/**
 * Prospection : rapproche l'annuaire public des diagnostiqueurs immobiliers certifiés (sans
 * SIRET) des entreprises du répertoire Sirene, par nom et code postal.
 *
 *   pnpm prospection:diagnostiqueurs
 *
 * Lit `.prospection/diagnostiqueurs/annuaire.csv` (une ligne par certificat) et
 * `.prospection/entreprises-sirene.jsonl`. Ne retient que les diagnostiqueurs dont un certificat
 * est encore valable, et seulement quand une seule entreprise porte ce nom dans ce code postal.
 * Produit `.prospection/emails-diagnostiqueurs.jsonl`, repris par `prospection:fusion`.
 * Fichiers locaux seulement.
 */
import { createReadStream, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { normaliserTel } from '@ph/core/format';
import { rapprocher } from '@ph/core/prospection';

const ANNUAIRE = '.prospection/diagnostiqueurs/annuaire.csv';
const SIRENE = '.prospection/entreprises-sirene.jsonl';
const SORTIE = '.prospection/emails-diagnostiqueurs.jsonl';
const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

interface Diagnostiqueur {
  noms: string[];
  codePostal: string;
  email: string;
  telephone?: string;
}

async function main(): Promise<void> {
  const aujourdHui = new Date().toISOString().slice(0, 10);
  const diagnostiqueurs = new Map<string, Diagnostiqueur>();
  let certificats = 0;
  for (const ligne of readFileSync(ANNUAIRE, 'utf8').split(/\r?\n/).slice(1)) {
    if (!ligne) continue;
    const c = ligne.split('";"').map((x) => x.replace(/^"|"$/g, '').trim());
    const [nom, prenom, societe, , cp, , tel1, tel2, emailBrut] = c as string[];
    const fin = c[14] ?? '';
    const email = (emailBrut ?? '').toLowerCase();
    if (fin < aujourdHui || !EMAIL.test(email) || !/^\d{5}$/.test(cp ?? '')) continue;
    certificats += 1;
    if (diagnostiqueurs.has(email)) continue;
    const telephone = [tel2, tel1].map((t) => normaliserTel(t ?? '')).find(Boolean);
    diagnostiqueurs.set(email, {
      // Société d'abord ; à défaut l'entrepreneur individuel, inscrit sous son nom au répertoire.
      noms: [societe!, `${nom} ${prenom}`, `${prenom} ${nom}`],
      codePostal: cp!,
      email,
      ...(telephone ? { telephone } : {}),
    });
  }

  const etablissements: { siret: string; siren: string; nom: string; codePostal: string }[] = [];
  for await (const l of createInterface({ input: createReadStream(SIRENE, 'utf8') })) {
    if (!l) continue;
    const { siret, siren, nom, codePostal } = JSON.parse(l) as (typeof etablissements)[number];
    etablissements.push({ siret, siren, nom, codePostal });
  }
  const trouver = rapprocher(etablissements);

  const lignes: string[] = [];
  const pris = new Set<string>();
  for (const d of diagnostiqueurs.values()) {
    const siret = trouver(d.noms, d.codePostal);
    // Une entreprise, une adresse : la première rencontrée.
    if (!siret || pris.has(siret)) continue;
    pris.add(siret);
    lignes.push(
      JSON.stringify({ siret, email: d.email, ...(d.telephone ? { telephone: d.telephone } : {}) }),
    );
  }
  writeFileSync(SORTIE, lignes.length > 0 ? `${lignes.join('\n')}\n` : '');
  console.log({
    certificatsValables: certificats,
    diagnostiqueurs: diagnostiqueurs.size,
    rapproches: lignes.length,
    sortie: SORTIE,
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
