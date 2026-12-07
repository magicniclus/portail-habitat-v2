import { describe, expect, it } from 'vitest';
import {
  domainesCandidats,
  emailsDansPage,
  liensUtiles,
  robotsAutorise,
  sirenDansPage,
} from './emailsSites';

describe('adresses de site à essayer, d’après le nom', () => {
  it('retire la forme juridique et les mots vides, essaie .fr puis .com', () => {
    expect(domainesCandidats('SARL BERTRAND RENOVATION')).toEqual([
      'bertrandrenovation.fr',
      'bertrand-renovation.fr',
      'bertrandrenovation.com',
      'bertrand-renovation.com',
    ]);
  });

  it('accents et ponctuation', () => {
    expect(domainesCandidats('ETS L’ÉTANCHÉITÉ & FILS')).toContain('etancheite-fils.fr');
  });

  it('nom trop court ou trop banal : rien à essayer', () => {
    expect(domainesCandidats('SAS AB')).toEqual([]);
    expect(domainesCandidats('ENTREPRISE GENERALE DU BATIMENT')).toEqual([]);
    expect(domainesCandidats('SCI')).toEqual([]);
  });

  it('un seul mot : pas de variante avec tiret', () => {
    expect(domainesCandidats('ISOLTECH')).toEqual(['isoltech.fr', 'isoltech.com']);
  });
});

describe('preuve que le site est celui de l’entreprise', () => {
  it('SIREN écrit collé, avec espaces ou dans un SIRET', () => {
    expect(sirenDansPage('SIRET : 552 100 554 00013', '552100554')).toBe(true);
    expect(sirenDansPage('RCS Bordeaux 552100554', '552100554')).toBe(true);
    expect(sirenDansPage('Siren&nbsp;552&nbsp;100&nbsp;554', '552100554')).toBe(true);
    expect(sirenDansPage('TVA FR40552100554', '552100554')).toBe(true);
  });

  it('autre numéro, ou numéro noyé dans un plus long : non', () => {
    expect(sirenDansPage('SIREN 552 100 555', '552100554')).toBe(false);
    expect(sirenDansPage('tel 0655210055400', '552100554')).toBe(false);
  });
});

describe('emails relevés sur une page', () => {
  it('lien mailto du pied de page, sans les paramètres', () => {
    const html =
      '<footer><a href="mailto:Contact@Bertrand-Reno.fr?subject=Devis">Écrire</a></footer>';
    expect(emailsDansPage(html, 'bertrand-reno.fr')).toEqual(['contact@bertrand-reno.fr']);
  });

  it('adresse en clair ou masquée par des entités', () => {
    expect(emailsDansPage('<p>devis&#64;bertrand-reno&#46;fr</p>', 'bertrand-reno.fr')).toEqual([
      'devis@bertrand-reno.fr',
    ]);
  });

  it('l’adresse du domaine du site passe avant une messagerie grand public', () => {
    const html = 'bertrand33@gmail.com — contact@bertrand-reno.fr — jean.dupont@bertrand-reno.fr';
    expect(emailsDansPage(html, 'www.bertrand-reno.fr')).toEqual([
      'contact@bertrand-reno.fr',
      'jean.dupont@bertrand-reno.fr',
      'bertrand33@gmail.com',
    ]);
  });

  it('écarte les images, les outils techniques et les adresses d’un autre site', () => {
    const html =
      'logo@2x.png abc123@sentry.io hebergeur@ovh.net webmaster@agence-web.fr contact@bertrand-reno.fr';
    expect(emailsDansPage(html, 'bertrand-reno.fr')).toEqual(['contact@bertrand-reno.fr']);
  });
});

describe('pages à lire en plus de l’accueil', () => {
  it('contact et mentions légales du même site, deux au plus', () => {
    const html = `<a href="/contact">Contact</a><a href="https://autre.fr/contact">x</a>
      <a href="mentions-legales.html">Mentions</a><a href="/contact#form">Contact</a>
      <a href="/nous-contacter">Nous contacter</a>`;
    expect(liensUtiles(html, 'https://bertrand-reno.fr/')).toEqual([
      'https://bertrand-reno.fr/mentions-legales.html',
      'https://bertrand-reno.fr/contact',
    ]);
  });
});

describe('robots.txt', () => {
  it('interdiction générale ou visant notre robot : on ne lit pas le site', () => {
    expect(robotsAutorise('User-agent: *\nDisallow: /', '/')).toBe(false);
    expect(robotsAutorise('User-agent: *\nDisallow: /admin', '/contact')).toBe(true);
    expect(robotsAutorise('User-agent: *\nDisallow: /contact', '/contact')).toBe(false);
    expect(robotsAutorise('User-agent: Googlebot\nDisallow: /', '/')).toBe(true);
    expect(robotsAutorise('User-agent: verification-site\nDisallow: /', '/')).toBe(false);
    expect(robotsAutorise('', '/')).toBe(true);
  });
});
