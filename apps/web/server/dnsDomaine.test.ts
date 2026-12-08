import { describe, expect, it } from 'vitest';
import { verifierDnsDomaine } from './dnsDomaine';

const CLE = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxyz1234567890abcdef';

describe('vérification DNS d’un domaine d’envoi', () => {
  it('lit les trois noms et recolle les TXT coupés en morceaux', async () => {
    const lus: string[] = [];
    const r = await verifierDnsDomaine('p.exemple.fr', async (nom) => {
      lus.push(nom);
      if (nom === 'p.exemple.fr') return [['v=spf1 ip4:203.0.113.10 ', '-all']];
      if (nom === 'portail._domainkey.p.exemple.fr') return [['v=DKIM1; k=rsa; p=', CLE]];
      return [['v=DMARC1; p=reject']];
    });
    expect(r).toEqual({ spf: true, dkim: true, dmarc: true });
    expect(lus.sort()).toEqual(
      ['_dmarc.p.exemple.fr', 'p.exemple.fr', 'portail._domainkey.p.exemple.fr'].sort(),
    );
  });

  it('une panne ou un nom absent vaut « non vérifié », jamais une erreur', async () => {
    const r = await verifierDnsDomaine('p.exemple.fr', async () => {
      throw new Error('ENOTFOUND');
    });
    expect(r).toEqual({ spf: false, dkim: false, dmarc: false });
  });
});
