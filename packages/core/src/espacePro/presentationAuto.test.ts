import { describe, expect, it } from 'vitest';
import { presentationAutomatique } from './presentationAuto';

describe('presentationAutomatique (fiche pré-remplie à l’inscription, D105)', () => {
  const d = {
    nom: 'Dupont Rénovation',
    metiers: ['Plombier', 'Chauffagiste'],
    ville: 'Bordeaux',
    rayonKm: 30,
    anneeCreation: 2012,
  };
  it('n’utilise que les faits connus : nom, métiers, ville, rayon, année de création', () => {
    const p = presentationAutomatique(d, 2026);
    expect(p.pitch).toBe('Plombier et chauffagiste à Bordeaux et jusqu’à 30 km');
    expect(p.description).toContain('Dupont Rénovation');
    expect(p.description).toContain('plombier et chauffagiste');
    expect(p.description).toContain('depuis 2012');
    expect(p.description).toContain('30 km autour de Bordeaux');
    expect(p.description).not.toMatch(/\d+ ans d.expérience|meilleur|n°1|garanti/i);
  });
  it('entreprise de l’année ou date inconnue : pas d’ancienneté', () => {
    expect(presentationAutomatique({ ...d, anneeCreation: 2026 }, 2026).description).not.toContain(
      'depuis',
    );
    const { anneeCreation: _, ...sans } = d;
    expect(presentationAutomatique(sans, 2026).description).not.toContain('depuis');
  });
  it('trois métiers et plus : liste avec virgules ; RGE de la liste ADEME mentionné', () => {
    const p = presentationAutomatique(
      { ...d, metiers: ['Plombier', 'Chauffagiste', 'Électricien'], rge: true },
      2026,
    );
    expect(p.pitch).toBe('Plombier, chauffagiste et électricien à Bordeaux et jusqu’à 30 km');
    expect(p.description).toContain('RGE');
  });
  it('respecte les longueurs de la fiche (pitch 280, description 3000)', () => {
    const p = presentationAutomatique(
      { ...d, metiers: Array(40).fill('Menuisier aluminium') },
      2026,
    );
    expect(p.pitch.length).toBeLessThanOrEqual(280);
    expect(p.description.length).toBeLessThanOrEqual(3000);
  });
});
