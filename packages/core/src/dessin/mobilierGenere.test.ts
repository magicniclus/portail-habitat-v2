import { describe, expect, it } from 'vitest';
import { CATALOGUE_OBJETS, objetDuCatalogue } from './catalogue';
import { formeObjet3D } from './formes3d';
import { formeChambre } from './formes3dChambre';
import { formeSport } from './formes3dSport';
import { estImporte, generesDabord } from './modeles3d';

/** Meubles générés (29/12/2026, demande du propriétaire) : chevets, tables basses, divans. */
const NOUVEAUX = [
  'chevet-tiroir',
  'chevet-scandinave',
  'chevet-rond',
  'chevet-niche',
  'table-basse-ovale',
  'table-basse-massive',
  'table-basse-trois-pieds',
  'table-basse-tulipe',
  'divan',
  'meridienne-metal',
] as const;

describe('meubles générés : chevets, tables basses, divans', () => {
  it('chacun existe, est généré (pas de modèle importé) et a son propre dessin', () => {
    for (const id of NOUVEAUX) {
      const o = objetDuCatalogue(id);
      expect(o, id).toBeDefined();
      expect(estImporte(id), id).toBe(false);
      const f = formeObjet3D(o!.symbole, o!.dimensions, o!.style);
      // Plusieurs volumes : jamais la boîte par défaut.
      expect(f.length, id).toBeGreaterThanOrEqual(3);
    }
  });

  it('les formes se distinguent : deux chevets ou deux divans ne se ressemblent pas', () => {
    const empreinte = (id: string) => {
      const o = objetDuCatalogue(id)!;
      return JSON.stringify(formeObjet3D(o.symbole, o.dimensions, o.style));
    };
    const chevets = NOUVEAUX.filter((x) => x.startsWith('chevet')).map(empreinte);
    expect(new Set(chevets).size).toBe(chevets.length);
    expect(empreinte('divan')).not.toBe(empreinte('canape-meridienne'));
    expect(empreinte('meridienne-metal')).not.toBe(empreinte('canape-meridienne'));
  });

  it('générés d’abord : l’ordre du reste est gardé, les modèles importés passent après', () => {
    const sejour = CATALOGUE_OBJETS.filter((o) => o.categorie === 'sejour');
    const tries = generesDabord(sejour);
    expect(tries).toHaveLength(sejour.length);
    const premierImporte = tries.findIndex((o) => estImporte(o.id));
    expect(tries.slice(premierImporte).every((o) => estImporte(o.id))).toBe(true);
    expect(tries.slice(0, premierImporte).map((o) => o.id)).toEqual(
      sejour.filter((o) => !estImporte(o.id)).map((o) => o.id),
    );
  });
});

describe('sport et bien-être : golf, sport, sauna (29/12/2026)', () => {
  const SPORT = [
    'golf-leger',
    'golf-complet',
    'tapis-course',
    'velo-appartement',
    'rameur',
    'banc-musculation',
    'cage-musculation',
    'rack-halteres',
    'sauna',
  ];
  it('une catégorie à part, des objets générés et tous différents', () => {
    const empreintes = SPORT.map((id) => {
      const o = objetDuCatalogue(id);
      expect(o, id).toBeDefined();
      expect(o!.categorie, id).toBe('sport');
      expect(estImporte(id), id).toBe(false);
      const f = formeObjet3D(o!.symbole, o!.dimensions, o!.style);
      expect(f.length, id).toBeGreaterThanOrEqual(4);
      return JSON.stringify(f);
    });
    expect(new Set(empreintes).size).toBe(SPORT.length);
  });
  it('le simulateur complet est une vraie cabine, plus grande que le léger', () => {
    const [leger, complet] = ['golf-leger', 'golf-complet'].map((id) => objetDuCatalogue(id)!);
    expect(complet!.dimensions.l).toBeGreaterThan(leger!.dimensions.l);
    const f = formeObjet3D(complet!.symbole, complet!.dimensions, complet!.style);
    expect(f.filter((x) => x.teinte === 'vegetal').length).toBeGreaterThanOrEqual(1);
    expect(f.length).toBeGreaterThan(
      formeObjet3D(leger!.symbole, leger!.dimensions, leger!.style).length,
    );
  });
});

describe('formes générées : cas hors de leur domaine', () => {
  const d = { l: 500, p: 400, h: 550 };
  it('chevet ou sport inconnu, autre symbole : rien (la forme par défaut prend le relais)', () => {
    expect(formeChambre('buffet', d, 'chevet-inconnu')).toBeNull();
    expect(formeChambre('buffet', d)).toBeNull();
    expect(formeChambre('table', d, 'chevet-tiroir')).toBeNull();
    expect(formeSport('rectangle', d, 'sport-inconnu')).toBeNull();
    expect(formeSport('rectangle', d)).toBeNull();
    expect(formeSport('table', d, 'sport-sauna')).toBeNull();
  });
});

describe('pergolas en bois avec toile (29/12/2026)', () => {
  it('ossature en bois, toile en textile, deux modèles différents', () => {
    const empreintes = ['pergola-bois-toile', 'pergola-bois-ondulee'].map((id) => {
      const o = objetDuCatalogue(id);
      expect(o, id).toBeDefined();
      expect(estImporte(id), id).toBe(false);
      const f = formeObjet3D(o!.symbole, o!.dimensions, o!.style);
      const teintes = new Set(f.map((x) => x.teinte));
      expect(teintes.has('bois'), id).toBe(true);
      expect(teintes.has('textile'), id).toBe(true);
      return JSON.stringify(f);
    });
    expect(empreintes[0]).not.toBe(empreintes[1]);
  });
});
