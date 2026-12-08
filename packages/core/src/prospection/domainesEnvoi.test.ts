import { describe, expect, it } from 'vitest';
import {
  choisirDomaine,
  domaineVerifie,
  motifPauseDomaine,
  plafondDomaine,
  validerNouveauDomaine,
  type DomaineEnvoi,
} from './domainesEnvoi';

const J = 86_400_000;
const T = Date.UTC(2027, 0, 11, 8);

const domaine = (id: string, o: Partial<DomaineEnvoi> = {}): DomaineEnvoi => ({
  id,
  domaine: `${id}.exemple.fr`,
  de: `Portail Travaux <bonjour@${id}.exemple.fr>`,
  statut: 'actif',
  demarreLe: T,
  plafondJour: 2000,
  verifie: { spf: true, dkim: true, dmarc: true },
  ...o,
});

describe('plafond d’un domaine d’envoi (mise en réputation)', () => {
  it('un domaine neuf commence petit et monte jour après jour', () => {
    const d = domaine('a');
    expect(plafondDomaine(d, T)).toBe(50);
    expect(plafondDomaine(d, T + 3 * J)).toBe(250);
    expect(plafondDomaine(d, T + 9 * J)).toBe(2000);
  });

  it('jamais au-dessus du plafond réglé pour ce domaine', () => {
    expect(plafondDomaine(domaine('a', { plafondJour: 120 }), T + 5 * J)).toBe(120);
  });

  it('zéro tant que les signatures ne sont pas vérifiées, en pause, ou jamais démarré', () => {
    const sansDkim = domaine('a', { verifie: { spf: true, dkim: false, dmarc: true } });
    expect(domaineVerifie(sansDkim)).toBe(false);
    expect(plafondDomaine(sansDkim, T)).toBe(0);
    expect(plafondDomaine(domaine('b', { statut: 'pause' }), T)).toBe(0);
    expect(plafondDomaine(domaine('c', { demarreLe: undefined }), T)).toBe(0);
    expect(plafondDomaine(domaine('d', { pauseAuto: { le: T, motif: 'plaintes' } }), T + J)).toBe(
      0,
    );
  });
});

describe('choix du domaine pour le prochain email', () => {
  it('prend celui qui a le plus de marge aujourd’hui, à égalité par identifiant', () => {
    const a = domaine('a');
    const b = domaine('b', { demarreLe: T - 5 * J });
    expect(choisirDomaine([a, b], {}, T)?.id).toBe('b');
    expect(choisirDomaine([b, a], { b: 590 }, T)?.id).toBe('a');
    expect(choisirDomaine([domaine('z'), domaine('m')], {}, T)?.id).toBe('m');
  });

  it('aucun domaine tant que tous sont pleins, en pause ou non vérifiés', () => {
    const a = domaine('a');
    expect(choisirDomaine([a], { a: 50 }, T)).toBeUndefined();
    expect(choisirDomaine([domaine('b', { statut: 'pause' })], {}, T)).toBeUndefined();
    expect(choisirDomaine([], {}, T)).toBeUndefined();
  });
});

describe('santé d’un domaine : pause automatique', () => {
  const seuils = { seuilRebondPct: 3, seuilPlaintePct: 0.05 };

  it('sur un gros volume, compte en pourcentage', () => {
    expect(motifPauseDomaine({ envoyes7j: 1000, rebonds7j: 31, plaintes7j: 0 }, seuils)).toBe(
      'rebonds',
    );
    expect(motifPauseDomaine({ envoyes7j: 1000, rebonds7j: 10, plaintes7j: 1 }, seuils)).toBe(
      'plaintes',
    );
    expect(motifPauseDomaine({ envoyes7j: 1000, rebonds7j: 10, plaintes7j: 0 }, seuils)).toBeNull();
  });

  it('sur un petit volume, compte en absolu', () => {
    expect(motifPauseDomaine({ envoyes7j: 50, rebonds7j: 10, plaintes7j: 0 }, seuils)).toBe(
      'rebonds',
    );
    expect(motifPauseDomaine({ envoyes7j: 50, rebonds7j: 2, plaintes7j: 2 }, seuils)).toBe(
      'plaintes',
    );
    expect(motifPauseDomaine({ envoyes7j: 50, rebonds7j: 2, plaintes7j: 1 }, seuils)).toBeNull();
  });
});

describe('ajout d’un domaine par le propriétaire', () => {
  it('accepte un nom de domaine et une adresse d’expédition de ce domaine', () => {
    expect(
      validerNouveauDomaine({
        domaine: 'Prospection.Exemple.FR',
        nomExpediteur: 'Portail Travaux',
      }),
    ).toEqual({
      ok: true,
      id: 'prospection-exemple-fr',
      domaine: 'prospection.exemple.fr',
      de: 'Portail Travaux <bonjour@prospection.exemple.fr>',
    });
  });

  it('refuse ce qui n’est pas un nom de domaine, ou un nom déjà utilisé par les emails du site', () => {
    expect(validerNouveauDomaine({ domaine: 'pas un domaine', nomExpediteur: 'X' }).ok).toBe(false);
    expect(validerNouveauDomaine({ domaine: 'localhost', nomExpediteur: 'X' }).ok).toBe(false);
    expect(
      validerNouveauDomaine({
        domaine: 'notifications.portailtravaux.fr',
        nomExpediteur: 'X',
        reserves: ['notifications.portailtravaux.fr'],
      }).ok,
    ).toBe(false);
    expect(validerNouveauDomaine({ domaine: 'a.fr', nomExpediteur: '' }).ok).toBe(false);
  });
});
