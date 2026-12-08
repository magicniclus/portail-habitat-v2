/**
 * Recherche de l'adresse professionnelle d'une entreprise sur son propre site : logique pure
 * (aucun réseau ici). Le site est deviné d'après le nom, puis prouvé par le SIREN que la loi
 * impose d'afficher dans les mentions légales : sans cette preuve, rien n'est retenu.
 */

export const NOM_ROBOT = 'verification-site';

const FORMES =
  /\b(sarl|sas|sasu|eurl|sa|sci|scop|snc|earl|selarl|ei|eirl|ets|etablissements?|societe|ste|entreprise|et|fils|freres|cie|compagnie|groupe|holding|le|la|les|l|de|du|des|d|aux?|en)\b/g;
/** Noms faits seulement de ces mots : trop banals pour deviner une adresse. */
const BANALS = new Set([
  'generale',
  'general',
  'batiment',
  'batiments',
  'travaux',
  'renovation',
  'construction',
  'constructions',
  'services',
  'service',
  'maconnerie',
  'peinture',
  'plomberie',
  'electricite',
  'menuiserie',
  'habitat',
  'france',
  'multiservices',
  'chauffage',
  'couverture',
]);

const sansAccent = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Adresses de site plausibles pour ce nom, de la plus probable à la moins probable (4 au plus). */
export function domainesCandidats(nom: string): string[] {
  const brut = sansAccent(nom.toLowerCase())
    .replace(/[’'`]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ');
  // « & fils » fait souvent partie de l'adresse : gardé s'il suit un nom propre.
  const garderFils = /\bfils\b/.test(brut) && /&/.test(nom);
  const mots = brut
    .replace(FORMES, (m) => (m === 'fils' && garderFils ? m : ' '))
    .split(' ')
    .filter(Boolean);
  if (mots.length === 0 || mots.every((m) => BANALS.has(m))) return [];
  const colle = mots.join('');
  if (colle.length < 5 || colle.length > 40) return [];
  const formes = mots.length > 1 ? [colle, mots.join('-')] : [colle];
  return ['fr', 'com'].flatMap((ext) => formes.map((f) => `${f}.${ext}`));
}

const texteDe = (html: string) =>
  html
    .replace(/&nbsp;|&#160;|&#xa0;/gi, ' ')
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCharCode(parseInt(n, 16)));

/** Le SIREN figure-t-il sur la page (collé, espacé, dans un SIRET ou un numéro de TVA) ? */
export function sirenDansPage(html: string, siren: string): boolean {
  if (!/^\d{9}$/.test(siren)) return false;
  const sep = '[\\s.]?';
  const motif = `${siren.slice(0, 3)}${sep}${siren.slice(3, 6)}${sep}${siren.slice(6)}`;
  const t = texteDe(html);
  for (const m of t.matchAll(new RegExp(motif, 'g'))) {
    const avant = t.slice(Math.max(0, m.index - 6), m.index);
    // Un chiffre juste avant : autre numéro, sauf la clé d'un numéro de TVA (FR + 2 chiffres).
    if (/\d$/.test(avant) && !/FR\s?\d{2}\s?$/i.test(avant)) continue;
    const suite = (t.slice(m.index + m[0].length).match(/^(?:[\s.]?\d)+/)?.[0] ?? '').replace(
      /\D/g,
      '',
    );
    // Rien derrière, ou les 5 chiffres du NIC (SIRET) : toute autre longueur est un autre numéro.
    if (suite.length === 0 || suite.length === 5) return true;
  }
  return false;
}

const MESSAGERIES = new Set([
  'gmail.com',
  'orange.fr',
  'wanadoo.fr',
  'hotmail.fr',
  'hotmail.com',
  'outlook.fr',
  'outlook.com',
  'yahoo.fr',
  'yahoo.com',
  'free.fr',
  'sfr.fr',
  'laposte.net',
  'live.fr',
  'neuf.fr',
  'bbox.fr',
  'icloud.com',
  'aol.com',
  'gmx.fr',
  'club-internet.fr',
  'numericable.fr',
]);
const GENERIQUES = /^(contact|info|infos|accueil|devis|bonjour|secretariat|commercial|agence)$/;
const sansWww = (d: string) => d.toLowerCase().replace(/^www\./, '');

/**
 * Adresses relevées sur une page, les meilleures d'abord : celles du domaine du site (générique
 * avant nominative), puis les messageries grand public. Tout autre domaine est écarté (agence
 * web, hébergeur, outil technique) : on ne garde que ce qui est manifestement l'entreprise.
 */
export function emailsDansPage(html: string, domaineSite: string): string[] {
  const site = sansWww(domaineSite);
  const t = texteDe(html);
  const trouves = new Set<string>();
  for (const m of t.matchAll(/[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9.-]{1,80}\.[a-z]{2,10}/gi)) {
    const email = m[0].toLowerCase().replace(/\.$/, '');
    if (/\.(png|jpe?g|gif|webp|svg|css|js)$/.test(email)) continue;
    const domaine = email.split('@')[1]!;
    if (domaine === site || MESSAGERIES.has(domaine)) trouves.add(email);
  }
  const rang = (e: string) => {
    const [local, domaine] = e.split('@') as [string, string];
    if (domaine !== site) return 2;
    return GENERIQUES.test(local) ? 0 : 1;
  };
  return [...trouves].sort((a, b) => rang(a) - rang(b));
}

/** Pages du même site à lire en plus de l'accueil : mentions légales d'abord, puis contact. */
export function liensUtiles(html: string, base: string): string[] {
  const hote = new URL(base).host;
  const mentions: string[] = [];
  const contact: string[] = [];
  for (const m of html.matchAll(/href\s*=\s*["']([^"'#]+)/gi)) {
    let url: URL;
    try {
      url = new URL(m[1]!, base);
    } catch {
      continue;
    }
    if (url.host !== hote || !/^https?:$/.test(url.protocol)) continue;
    const chemin = url.pathname.toLowerCase();
    const adresse = `${url.origin}${url.pathname}`;
    if (/mention|legal/.test(chemin)) mentions.push(adresse);
    else if (/contact/.test(chemin)) contact.push(adresse);
  }
  return [...new Set([mentions[0], contact[0]].filter((x): x is string => Boolean(x)))];
}

/** Lecture minimale de robots.txt : règles `Disallow` du groupe `*` ou du nôtre. */
export function robotsAutorise(robots: string, chemin: string): boolean {
  let concerne = false;
  let dansGroupe = false;
  for (const ligne of robots.split(/\r?\n/)) {
    const [cle, ...reste] = ligne.split('#')[0]!.split(':');
    const valeur = reste.join(':').trim();
    const k = cle!.trim().toLowerCase();
    if (k === 'user-agent') {
      if (!dansGroupe) concerne = false;
      dansGroupe = true;
      if (valeur === '*' || valeur.toLowerCase() === NOM_ROBOT.toLowerCase()) concerne = true;
    } else {
      dansGroupe = false;
      if (k === 'disallow' && concerne && valeur && chemin.startsWith(valeur)) return false;
    }
  }
  return true;
}
