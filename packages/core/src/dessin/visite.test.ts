import { describe, expect, it } from 'vitest';
import type { Niveau } from '../schemas/dessinScene';
import { contexteTest, niveauMaquette, ok } from './aidesTest';
import { ajouterMur } from './commandes';
import { poserEscalier } from './escaliers';
import { nouvelleScene } from './migrations';
import { pointDansPolygone } from './geometrie';
import { ajouterNiveau } from './niveaux';
import { poserObjet } from './objets';
import { poserOuverture } from './ouvertures';
import {
  departVisite,
  deplacerVisiteur,
  regardVisite,
  niveauALaHauteur,
  obstaclesVisite,
  RAYON_VISITEUR,
  solSousLesPieds,
} from './visite';
// Pièce de la maquette : intérieur de 300 à 10 300 (x) et de 300 à 8 300 (y), mur du haut à y = 150.
const ctx = contexteTest();
const n = niveauMaquette(ctx);

describe('visite (DES-34)', () => {
  it('départ au centre de la pièce ; on avance librement, on glisse le long d’un mur', () => {
    const depart = departVisite(n);
    expect(depart).toEqual({ x: 5300, y: 4300 });
    const obs = obstaclesVisite(n);
    expect(deplacerVisiteur(depart, { x: 100, y: 0 }, obs)).toEqual({ x: 5400, y: 4300 });
    // Contre le mur du haut, en biais : on glisse le long en x.
    const pres = { x: 5000, y: 300 + RAYON_VISITEUR + 10 };
    expect(deplacerVisiteur(pres, { x: 100, y: -100 }, obs)).toEqual({ x: 5100, y: pres.y });
    // Dans un angle : bloqué.
    const coin = { x: 300 + RAYON_VISITEUR + 10, y: 300 + RAYON_VISITEUR + 10 };
    expect(deplacerVisiteur(coin, { x: -100, y: -100 }, obs)).toEqual(coin);
  });

  it('on passe une porte, pas une fenêtre ; un lit bloque, un tapis non', () => {
    const m = n.murs[0]!;
    let avec = ok(poserOuverture(n, { murId: m.id, type: 'porte', centre: 3000 }, ctx));
    avec = ok(poserOuverture(avec, { murId: m.id, type: 'fenetre', centre: 7000 }, ctx));
    const obs = obstaclesVisite(avec);
    const porte = avec.ouvertures[0]!;
    const x = m.a.x + porte.position + porte.largeur / 2;
    // Traverser le mur du haut (axe y = 150) dans l'axe de la porte.
    expect(deplacerVisiteur({ x, y: 600 }, { x: 0, y: -900 }, obs).y).toBe(-300);
    expect(deplacerVisiteur({ x: 7000, y: 600 }, { x: 0, y: -900 }, obs).y).toBe(600);
    // À travers les murs : la fenêtre ne retient plus.
    const libre = obstaclesVisite(avec, true);
    expect(deplacerVisiteur({ x: 7000, y: 600 }, { x: 0, y: -900 }, libre).y).toBe(-300);
    const meuble = (id: string) =>
      obstaclesVisite(ok(poserObjet(n, { catalogueId: id, position: { x: 5000, y: 4000 } }, ctx)));
    expect(meuble('lit-160').length).toBe(obstaclesVisite(n).length + 1);
    expect(meuble('tapis').length).toBe(obstaclesVisite(n).length);
  });

  it('escalier praticable : on monte marche à marche jusqu’à l’étage', () => {
    let scene = { ...nouvelleScene(ctx.nouvelId), niveaux: [{ ...n, id: 'n_rdc0' }] as Niveau[] };
    const rdc = ok(
      poserEscalier(
        scene.niveaux[0]!,
        { type: 'droit', position: { x: 1000, y: 1000 }, hauteurAMonter: 2_700 },
        ctx,
      ),
    );
    scene = { ...scene, niveaux: [rdc] };
    scene = ok(ajouterNiveau(scene, { type: 'etage', copierMurs: true }, ctx));
    const e = rdc.escaliers[0]!;
    let z = 0;
    // On monte dans l'axe de l'escalier (y croissant depuis le bas de la volée).
    for (let y = e.position.y + 50; y < e.position.y + 4_500; y += 100)
      z = solSousLesPieds(scene, { x: e.position.x + e.largeur / 2, y }, z);
    expect(z).toBe(2_700);
    expect(niveauALaHauteur(scene, z).altitude).toBe(2_700);
    // Sans escalier, impossible de « sauter » à l'étage : on reste au sol.
    expect(solSousLesPieds(scene, { x: 5000, y: 4000 }, 0)).toBe(0);
    expect(niveauALaHauteur(scene, -50).altitude).toBe(0);
    // Hors de toute pièce et de toute marche : on garde son altitude.
    expect(solSousLesPieds(scene, { x: -5000, y: -5000 }, 0)).toBe(0);
    // À l'étage, dans l'épaisseur d'un mur (seuil de porte) : on ne tombe pas au rez-de-chaussée.
    const etage = scene.niveaux.find((x) => x.altitude === 2_700)!;
    const cloisonne = ok(
      ajouterMur(etage, { a: { x: 5000, y: 150 }, b: { x: 5000, y: 8450 }, type: 'cloison' }, ctx),
    );
    const s2 = { ...scene, niveaux: scene.niveaux.map((x) => (x.id === etage.id ? cloisonne : x)) };
    expect(solSousLesPieds(s2, { x: 5000, y: 4000 }, 2_700)).toBe(2_700);
  });

  it('arrivé dans un meuble (changement de niveau) : on peut en sortir', () => {
    const meuble = [
      { x: 0, y: 0 },
      { x: 1000, y: 0 },
      { x: 1000, y: 1000 },
      { x: 0, y: 1000 },
    ];
    expect(deplacerVisiteur({ x: 500, y: 500 }, { x: 900, y: 0 }, [meuble])).toEqual({
      x: 1400,
      y: 500,
    });
  });

  it('départ décalé si un meuble occupe le centre de la pièce', () => {
    const avec = ok(poserObjet(n, { catalogueId: 'lit-160', position: { x: 5300, y: 4300 } }, ctx));
    const d = departVisite(avec);
    expect(d).not.toEqual({ x: 5300, y: 4300 });
    expect(obstaclesVisite(avec).every((o) => !pointDansPolygone(d, o))).toBe(true);
    // Libre : on peut faire un pas dans au moins une direction.
    const pas = [
      { x: 100, y: 0 },
      { x: -100, y: 0 },
      { x: 0, y: 100 },
      { x: 0, y: -100 },
    ];
    expect(pas.some((v) => deplacerVisiteur(d, v, obstaclesVisite(avec)) !== d)).toBe(true);
  });

  it('départ sans pièce : au milieu des murs, ou à l’origine', () => {
    expect(departVisite({ ...n, pieces: [] })).toEqual({ x: 5300, y: 4300 });
    expect(departVisite({ ...n, pieces: [], murs: [] })).toEqual({ x: 0, y: 0 });
  });

  it('premier regard : vers le plus long dégagement, pas contre un mur', () => {
    // Près du mur du haut (axe y = 150), le regard part vers le bas de la maison.
    const a = regardVisite(n, { x: 5_000, y: 700 });
    expect(Math.sin(a)).toBeGreaterThan(0.5);
  });
});

describe('visite : on passe sous une pergola (29/12/2026)', () => {
  it('le centre d’une pergola est libre, ses poteaux bloquent ; un lit bloque toujours', () => {
    const centre = { x: 5300, y: 4300 };
    const avec = ok(poserObjet(n, { catalogueId: 'pergola', position: centre }, ctx));
    const pergola = avec.objets.at(-1)!;
    const obs = obstaclesVisite(avec, true);
    // On arrive de l'extérieur et on entre sous la pergola, par le milieu d'un côté.
    const dehors = { x: centre.x, y: centre.y - pergola.dimensions.p / 2 - 400 };
    expect(deplacerVisiteur(dehors, { x: 0, y: 800 }, obs)).toEqual({
      x: dehors.x,
      y: dehors.y + 800,
    });
    // Un lit, lui, arrête toujours le visiteur.
    const lit = ok(poserObjet(n, { catalogueId: 'lit-160', position: centre }, ctx)).objets.at(-1)!;
    const avant = { x: centre.x, y: centre.y - lit.dimensions.p / 2 - 400 };
    const obsLit = obstaclesVisite(
      ok(poserObjet(n, { catalogueId: 'lit-160', position: centre }, ctx)),
      true,
    );
    expect(deplacerVisiteur(avant, { x: 0, y: 800 }, obsLit).y).toBeLessThan(avant.y + 800);
    // Un poteau (coin de la pergola) bloque : obstacle étroit, bien plus petit que la pergola.
    const petits = obs.filter((poly) => {
      const xs = poly.map((q) => q.x);
      return Math.max(...xs) - Math.min(...xs) < 400;
    });
    expect(petits.length).toBeGreaterThanOrEqual(4);
    const coin = {
      x: centre.x - pergola.dimensions.l / 2 + 80,
      y: centre.y - pergola.dimensions.p / 2 + 80,
    };
    expect(petits.some((poly) => pointDansPolygone(coin, poly))).toBe(true);
  });
});
