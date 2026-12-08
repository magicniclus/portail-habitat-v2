import { describe, expect, it } from 'vitest';
import { enregistrementsAttendus, nomsDns, SELECTEUR_DKIM, verifierDns } from './dnsDomaine';

const CLE = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxyz1234567890abcdef';
const aucun = { spf: [], dkim: [], dmarc: [] };

describe('noms DNS d’un domaine d’envoi', () => {
  it('SPF sur le domaine, DKIM sur le sélecteur, DMARC sur _dmarc', () => {
    expect(nomsDns('prospection.exemple.fr')).toEqual({
      spf: 'prospection.exemple.fr',
      dkim: `${SELECTEUR_DKIM}._domainkey.prospection.exemple.fr`,
      dmarc: '_dmarc.prospection.exemple.fr',
    });
  });
});

describe('vérification des trois signatures', () => {
  it('rien dans le DNS : rien de vérifié', () => {
    expect(verifierDns(aucun)).toEqual({ spf: false, dkim: false, dmarc: false });
  });

  it('les trois en place : tout est vérifié', () => {
    expect(
      verifierDns({
        spf: ['v=spf1 ip4:203.0.113.10 -all'],
        dkim: [`v=DKIM1; k=rsa; p=${CLE}`],
        dmarc: ['v=DMARC1; p=quarantine; rua=mailto:dmarc@exemple.fr'],
      }),
    ).toEqual({ spf: true, dkim: true, dmarc: true });
  });

  it('SPF : un seul enregistrement, fermé par -all ou ~all (jamais +all ni ?all)', () => {
    const spf = (v: string[]) => verifierDns({ ...aucun, spf: v }).spf;
    expect(spf(['v=spf1 ip4:203.0.113.10 ~all'])).toBe(true);
    expect(spf(['v=spf1 ip4:203.0.113.10 +all'])).toBe(false);
    expect(spf(['v=spf1 ip4:203.0.113.10 ?all'])).toBe(false);
    expect(spf(['v=spf1 ip4:1.2.3.4 -all', 'v=spf1 ip4:5.6.7.8 -all'])).toBe(false);
    expect(spf(['google-site-verification=abc'])).toBe(false);
  });

  it('DKIM : version et clé publique non vide', () => {
    const dkim = (v: string[]) => verifierDns({ ...aucun, dkim: v }).dkim;
    expect(dkim([`v=DKIM1; p=${CLE}`])).toBe(true);
    expect(dkim(['v=DKIM1; p='])).toBe(false);
    expect(dkim([`k=rsa; p=${CLE}`])).toBe(false);
  });

  it('DMARC : politique quarantine ou reject, pas none', () => {
    const dmarc = (v: string[]) => verifierDns({ ...aucun, dmarc: v }).dmarc;
    expect(dmarc(['v=DMARC1; p=reject'])).toBe(true);
    expect(dmarc(['v=DMARC1;p=quarantine;pct=100'])).toBe(true);
    expect(dmarc(['v=DMARC1; p=none'])).toBe(false);
    expect(dmarc(['p=quarantine'])).toBe(false);
  });
});

describe('enregistrements à ajouter chez le registraire', () => {
  it('trois enregistrements TXT, avec ce qu’il reste à compléter', () => {
    const r = enregistrementsAttendus('prospection.exemple.fr');
    expect(r.map((x) => [x.cle, x.nom])).toEqual([
      ['spf', 'prospection.exemple.fr'],
      ['dkim', `${SELECTEUR_DKIM}._domainkey.prospection.exemple.fr`],
      ['dmarc', '_dmarc.prospection.exemple.fr'],
    ]);
    expect(r.every((x) => x.type === 'TXT')).toBe(true);
    expect(r[0]!.valeur).toMatch(/^v=spf1 ip4:.* -all$/);
    expect(r[1]!.valeur).toMatch(/^v=DKIM1; k=rsa; p=/);
    expect(r[2]!.valeur).toMatch(/^v=DMARC1; p=quarantine/);
    expect(r[0]!.aCompleter).toMatch(/serveur/i);
    expect(r[1]!.aCompleter).toMatch(/serveur/i);
    expect(r[2]!.aCompleter).toMatch(/boîte/i);
  });

  it('avec l’adresse du serveur, le SPF est complet', () => {
    const [spf] = enregistrementsAttendus('a.fr', { adresseServeur: '203.0.113.10' });
    expect(spf).toMatchObject({ valeur: 'v=spf1 ip4:203.0.113.10 -all' });
    expect(spf!.aCompleter).toBeUndefined();
  });
});
