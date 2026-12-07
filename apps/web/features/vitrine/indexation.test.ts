import { describe, expect, it } from 'vitest';
import {
  pagesDuSitemap,
  reglesRobots,
  xmlIndexEntreprises,
  xmlPlanEntreprises,
} from './indexation';

describe('SEO : sitemap et robots', () => {
  const pages = pagesDuSitemap(new Date('2026-09-28'));
  const chemins = pages.map((p) => new URL(p.url).pathname);
  it('accueil, landings, annuaire, 11 communes, aide et 12 documents légaux ; adresses uniques', () => {
    expect(pages).toHaveLength(4 + 11 + 1 + 12);
    expect(new Set(chemins).size).toBe(pages.length);
    expect(chemins).toContain('/diagnostic-immobilier/cenon');
    expect(chemins).toContain('/legal/pro/securite');
  });
  it('fiches des artisans en ligne', () => {
    const avecFiches = pagesDuSitemap(new Date('2026-09-28'), [
      'bertrand-renovation',
      'atelier-lumiere',
    ]);
    expect(avecFiches.map((p) => new URL(p.url).pathname)).toContain('/artisans/atelier-lumiere');
    expect(avecFiches).toHaveLength(pages.length + 2);
  });
  it('aucune page privée dans le sitemap', () => {
    expect(chemins.filter((c) => /^\/(admin|api|mon-espace|pro\/)/.test(c))).toEqual([]);
  });
  it('landings par outil ouvertes : dans le sitemap et autorisées malgré /pro/', () => {
    const avec = pagesDuSitemap(new Date('2026-09-28'), [], ['/pro/trouver-des-chantiers']);
    expect(avec.map((p) => new URL(p.url).pathname)).toContain('/pro/trouver-des-chantiers');
    expect(reglesRobots(true).rules).toEqual([
      expect.objectContaining({
        allow: expect.arrayContaining(['/pro/trouver-des-chantiers', '/pro/site-internet-artisan']),
      }),
    ]);
  });
  it('pages locales métier ou travaux : dans le sitemap', () => {
    const avec = pagesDuSitemap(new Date('2026-09-28'), [], [], ['/metiers/plombier/bordeaux']);
    expect(avec.map((p) => new URL(p.url).pathname)).toContain('/metiers/plombier/bordeaux');
  });
  it('production : espaces privés exclus, sitemap déclaré ; sinon tout est bloqué', () => {
    const r = reglesRobots(true);
    expect(r.sitemap).toEqual([
      expect.stringMatching(/\/sitemap\.xml$/),
      expect.stringMatching(/\/sitemaps\/entreprises\.xml$/),
    ]);
    expect(r.rules).toEqual([
      expect.objectContaining({ disallow: expect.arrayContaining(['/admin', '/pro/']) }),
    ]);
    expect(reglesRobots(false).rules).toEqual([{ userAgent: '*', disallow: '/' }]);
  });

  it('fiches d’entreprises : index vide tant que rien n’est indexable, puis un plan par tranche', () => {
    expect(xmlIndexEntreprises(0)).not.toContain('<sitemap>');
    const index = xmlIndexEntreprises(2);
    expect(index.match(/<sitemap>/g)).toHaveLength(2);
    expect(index).toContain('/sitemaps/entreprises/1</loc>');
    const plan = xmlPlanEntreprises([
      { slug: 'dupont-toiture-lyon-12345678900012', jour: '2026-12-07' },
      { slug: 'a-b-paris-98765432100011', jour: '' },
    ]);
    expect(plan).toContain(
      '/entreprises/dupont-toiture-lyon-12345678900012</loc><lastmod>2026-12-07</lastmod>',
    );
    expect(plan.match(/<url>/g)).toHaveLength(2);
    expect(plan.match(/<lastmod>/g)).toHaveLength(1);
  });
});
