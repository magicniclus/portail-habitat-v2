import { describe, expect, it } from 'vitest';
import {
  creneauEnvoi,
  etapeProspection,
  tailleLot,
  validerSequence,
  conditionRemplie,
  ETAPES_PROSPECTION,
  LIBELLES_MODELE_PROSPECTION,
  SEQUENCE_PRODUITS,
} from './sequence';

const J = 86_400_000;
// Mardi 8 décembre 2026, 10 h à Paris (9 h UTC en hiver).
const MARDI_10H = Date.UTC(2026, 11, 8, 9);

describe('séquence de prospection', () => {
  it('un email puis deux relances, à 5 puis 7 jours, et plus rien', () => {
    expect(ETAPES_PROSPECTION.map((e) => e.modele)).toEqual([
      'prospection-fiche',
      'prospection-relance-1',
      'prospection-relance-2',
    ]);
    expect(etapeProspection(0, MARDI_10H)).toEqual({
      modele: 'prospection-fiche',
      suivantLe: MARDI_10H + 5 * J,
    });
    expect(etapeProspection(1, MARDI_10H)).toEqual({
      modele: 'prospection-relance-1',
      suivantLe: MARDI_10H + 7 * J,
    });
    expect(etapeProspection(2, MARDI_10H)).toEqual({ modele: 'prospection-relance-2' });
    expect(etapeProspection(3, MARDI_10H)).toBeNull();
    expect(etapeProspection(-1, MARDI_10H)).toBeNull();
  });

  it('une séquence réglée dans l’admin remplace celle du code', () => {
    const etapes = [{ modele: 'a-1', puisJours: 3 }, { modele: 'b-2' }];
    expect(etapeProspection(0, MARDI_10H, etapes)).toEqual({
      modele: 'a-1',
      suivantLe: MARDI_10H + 3 * J,
    });
    expect(etapeProspection(1, MARDI_10H, etapes)).toEqual({ modele: 'b-2' });
    expect(etapeProspection(2, MARDI_10H, etapes)).toBeNull();
  });

  describe('validation d’une séquence', () => {
    const connus = ['prospection-fiche', 'prospection-relance-1'];
    it('accepte une séquence cohérente', () => {
      expect(
        validerSequence(
          [{ modele: 'prospection-fiche', puisJours: 4 }, { modele: 'prospection-relance-1' }],
          connus,
        ),
      ).toEqual({ ok: true });
    });
    it.each([
      ['vide', []],
      [
        'trop longue',
        Array.from({ length: 7 }, () => ({ modele: 'prospection-fiche', puisJours: 2 })),
      ],
      ['modèle inconnu', [{ modele: 'fantome' }]],
      [
        'délai manquant avant une autre étape',
        [{ modele: 'prospection-fiche' }, { modele: 'prospection-relance-1' }],
      ],
      ['délai sur la dernière étape', [{ modele: 'prospection-fiche', puisJours: 4 }]],
      [
        'délai trop court',
        [{ modele: 'prospection-fiche', puisJours: 1 }, { modele: 'prospection-relance-1' }],
      ],
      [
        'délai trop long',
        [{ modele: 'prospection-fiche', puisJours: 61 }, { modele: 'prospection-relance-1' }],
      ],
    ])('refuse : %s', (_nom, etapes) => {
      expect(validerSequence(etapes, connus).ok).toBe(false);
    });
  });

  it('la séquence « un produit par mois » est valide et ne vend aucune offre payante', () => {
    expect(validerSequence(SEQUENCE_PRODUITS, Object.keys(LIBELLES_MODELE_PROSPECTION))).toEqual({
      ok: true,
    });
    expect(SEQUENCE_PRODUITS.map((e) => e.modele).join()).not.toMatch(/vis-|prem-|offre/);
  });

  describe('conditions entre étapes', () => {
    const connus = ['prospection-fiche', 'prospection-relance-1'];
    const dessus = { ouvert: true, clique: false };
    it('une condition porte sur l’email précédent', () => {
      expect(conditionRemplie(undefined, dessus)).toBe(true);
      expect(conditionRemplie('toujours', dessus)).toBe(true);
      expect(conditionRemplie('ouvert', dessus)).toBe(true);
      expect(conditionRemplie('pas_ouvert', dessus)).toBe(false);
      expect(conditionRemplie('clique', dessus)).toBe(false);
      expect(conditionRemplie('pas_clique', dessus)).toBe(true);
    });
    it('acceptée sur une étape qui a un email avant elle', () => {
      expect(
        validerSequence(
          [
            { modele: 'prospection-fiche', puisJours: 5 },
            { modele: 'prospection-relance-1', condition: 'pas_clique' },
          ],
          connus,
        ),
      ).toEqual({ ok: true });
    });
    it('refusée sur la première étape ou si elle est inconnue', () => {
      const r1 = validerSequence(
        [
          { modele: 'prospection-fiche', puisJours: 5, condition: 'pas_clique' },
          { modele: 'prospection-relance-1' },
        ],
        connus,
      );
      expect(r1.ok).toBe(false);
      const r2 = validerSequence(
        [
          { modele: 'prospection-fiche', puisJours: 5 },
          { modele: 'prospection-relance-1', condition: 'bizarre' as never },
        ],
        connus,
      );
      expect(r2.ok).toBe(false);
    });
  });

  it('créneau : du lundi au vendredi, de 9 h à 17 h, heure de Paris', () => {
    expect(creneauEnvoi(MARDI_10H)).toEqual({ ouvert: true, passagesRestants: 7 });
    expect(creneauEnvoi(Date.UTC(2026, 11, 8, 7, 59)).ouvert).toBe(false); // 8 h 59
    expect(creneauEnvoi(Date.UTC(2026, 11, 8, 15, 30))).toEqual({
      ouvert: true,
      passagesRestants: 1,
    });
    expect(creneauEnvoi(Date.UTC(2026, 11, 8, 16)).ouvert).toBe(false); // 17 h
    expect(creneauEnvoi(Date.UTC(2026, 11, 12, 9)).ouvert).toBe(false); // samedi
    expect(creneauEnvoi(Date.UTC(2026, 11, 13, 9)).ouvert).toBe(false); // dimanche
    // Été : 10 h à Paris = 8 h UTC.
    expect(creneauEnvoi(Date.UTC(2026, 6, 7, 8)).ouvert).toBe(true);
  });

  it('lot : le reste du jour réparti sur les passages restants, jamais plus que le reste', () => {
    expect(tailleLot(200, 8)).toBe(25);
    expect(tailleLot(10, 8)).toBe(2);
    expect(tailleLot(3, 1)).toBe(3);
    expect(tailleLot(0, 5)).toBe(0);
    expect(tailleLot(-4, 5)).toBe(0);
    expect(tailleLot(5000, 1)).toBe(300);
  });
});
