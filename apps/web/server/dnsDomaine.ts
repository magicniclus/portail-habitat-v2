import { nomsDns, verifierDns } from '@ph/core/prospection';
import { resolveTxt } from 'node:dns/promises';

type Resolveur = (nom: string) => Promise<string[][]>;

/** Enregistrements TXT d'un nom ; toute panne ou absence vaut « rien » (jamais un faux « vérifié »). */
async function lireTxt(nom: string, resoudre: Resolveur): Promise<string[]> {
  let minuteur: ReturnType<typeof setTimeout> | undefined;
  try {
    const attente = new Promise<never>((_, rejeter) => {
      minuteur = setTimeout(() => rejeter(new Error('délai dépassé')), 5000);
    });
    const morceaux = await Promise.race([resoudre(nom), attente]);
    // Un TXT long est coupé en morceaux par le DNS : on les recolle.
    return morceaux.map((m) => m.join(''));
  } catch {
    return [];
  } finally {
    clearTimeout(minuteur);
  }
}

/** Lit le DNS public de ce domaine d'envoi et juge SPF, DKIM et DMARC. Aucun envoi, aucune écriture. */
export async function verifierDnsDomaine(domaine: string, resoudre: Resolveur = resolveTxt) {
  const noms = nomsDns(domaine);
  const [spf, dkim, dmarc] = await Promise.all([
    lireTxt(noms.spf, resoudre),
    lireTxt(noms.dkim, resoudre),
    lireTxt(noms.dmarc, resoudre),
  ]);
  return verifierDns({ spf, dkim, dmarc });
}
