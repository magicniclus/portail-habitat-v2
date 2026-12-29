import type { CategorieObjet, Ligne } from './catalogue';
import { MUR } from './catalogueOptions';

const sport = (forme: string, contreMur = false) => ({
  ...(contreMur ? MUR : {}),
  style: `sport-${forme}`,
});

/** Sport et bien-être (29/12/2026) : simulateurs de golf, appareils de sport, sauna. */
export const LIGNES_SPORT: Partial<Record<CategorieObjet, Ligne[]>> = {
  sport: [
    [
      'golf-leger',
      'Simulateur de golf léger',
      'rectangle',
      3000,
      4500,
      2600,
      sport('golf-leger', true),
    ],
    [
      'golf-complet',
      'Simulateur de golf complet (cabine)',
      'rectangle',
      4000,
      5500,
      2900,
      sport('golf-complet', true),
    ],
    ['tapis-course', 'Tapis de course', 'rectangle', 800, 1900, 1400, sport('tapis-course')],
    ['velo-appartement', 'Vélo d’appartement', 'rectangle', 550, 1100, 1300, sport('velo')],
    ['rameur', 'Rameur', 'rectangle', 550, 2200, 650, sport('rameur')],
    ['banc-musculation', 'Banc de musculation', 'rectangle', 650, 1400, 450, sport('banc')],
    ['cage-musculation', 'Cage de musculation', 'rectangle', 1500, 1600, 2200, sport('cage')],
    ['rack-halteres', 'Rack d’haltères', 'rectangle', 1300, 500, 900, sport('halteres', true)],
    ['sauna', 'Sauna 2 à 3 places', 'rectangle', 2000, 1800, 2100, sport('sauna', true)],
  ],
};
