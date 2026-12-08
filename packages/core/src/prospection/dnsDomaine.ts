/**
 * Signatures DNS d'un domaine d'envoi (SPF, DKIM, DMARC) : noms et valeurs à ajouter chez le
 * registraire, et vérification de ce que le DNS répond. Logique pure : la lecture du DNS se fait
 * côté serveur web, ici on ne fait que juger les réponses.
 */
export const SELECTEUR_DKIM = 'portail';

export const nomsDns = (domaine: string) => ({
  spf: domaine,
  dkim: `${SELECTEUR_DKIM}._domainkey.${domaine}`,
  dmarc: `_dmarc.${domaine}`,
});

const norme = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Les trois signatures sont-elles en place ? Exigences volontairement strictes : un seul SPF fermé
 * par `-all` ou `~all`, une clé DKIM non vide, un DMARC `quarantine` ou `reject` (jamais `none`).
 */
export function verifierDns(txt: {
  spf: readonly string[];
  dkim: readonly string[];
  dmarc: readonly string[];
}): { spf: boolean; dkim: boolean; dmarc: boolean } {
  const spfs = txt.spf.map(norme).filter((s) => s.startsWith('v=spf1'));
  return {
    spf: spfs.length === 1 && /( -all| ~all)$/.test(spfs[0]!),
    dkim: txt.dkim.some((s) => {
      const n = norme(s);
      return /(^|;\s*)v=dkim1(;|$)/.test(n) && /(^|;\s*)p=[a-z0-9+/=]{20,}/.test(n);
    }),
    dmarc: txt.dmarc.some((s) => {
      const n = norme(s);
      return /^v=dmarc1(;|$)/.test(n) && /(^|;\s*)p=(quarantine|reject)(;|$)/.test(n);
    }),
  };
}

export interface EnregistrementDns {
  cle: 'spf' | 'dkim' | 'dmarc';
  type: 'TXT';
  nom: string;
  valeur: string;
  /** Ce qu'il manque pour que la valeur soit complète (absent = prête à copier). */
  aCompleter?: string;
}

/** Les trois enregistrements TXT à ajouter chez le registraire pour ce domaine. */
export function enregistrementsAttendus(
  domaine: string,
  o: { adresseServeur?: string; courrielRapports?: string } = {},
): EnregistrementDns[] {
  const noms = nomsDns(domaine);
  return [
    {
      cle: 'spf',
      type: 'TXT',
      nom: noms.spf,
      valeur: `v=spf1 ip4:${o.adresseServeur ?? '<adresse du serveur>'} -all`,
      ...(o.adresseServeur
        ? {}
        : { aCompleter: 'Remplacer par l’adresse IP du serveur d’envoi, une fois loué.' }),
    },
    {
      cle: 'dkim',
      type: 'TXT',
      nom: noms.dkim,
      valeur: 'v=DKIM1; k=rsa; p=<clé publique>',
      aCompleter: 'La clé publique est fournie par le serveur d’envoi, une fois installé.',
    },
    {
      cle: 'dmarc',
      type: 'TXT',
      nom: noms.dmarc,
      valeur: `v=DMARC1; p=quarantine; rua=mailto:${o.courrielRapports ?? '<boîte>'}`,
      ...(o.courrielRapports
        ? {}
        : { aCompleter: 'Remplacer par la boîte qui reçoit les rapports DMARC.' }),
    },
  ];
}
