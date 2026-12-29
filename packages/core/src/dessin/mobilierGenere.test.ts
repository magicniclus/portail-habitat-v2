import { describe, expect, it } from 'vitest';
import { CATALOGUE_OBJETS, objetDuCatalogue } from './catalogue';
import { formeObjet3D } from './formes3d';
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
