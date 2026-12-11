import { describe, expect, it } from 'vitest';
import {
  LIMITE_FICHES_LOT,
  MESSAGE_CANDIDATURE_MAX,
  etatLots,
  lotsDuProjet,
  lotsPourArtisan,
  projetComplet,
  LIBELLES_CANDIDATURE,
  ordreCandidatures,
  repartirLots,
  verifierMessageCandidature,
} from './candidatures';

const projet = {
  metier: 'chauffagiste',
  metiersSecondaires: ['isolation', 'menuisier', 'isolation'],
};

describe('candidatures : lots', () => {
  it('un lot par métier du projet, sans doublon, le principal d’abord', () => {
    expect(lotsDuProjet(projet)).toEqual(['chauffagiste', 'isolation', 'menuisier']);
  });

  it('lots ouverts à l’artisan : ceux de ses métiers', () => {
    expect(lotsPourArtisan(projet, ['menuisier', 'plombier'])).toEqual(['menuisier']);
    expect(lotsPourArtisan(projet, ['plombier'])).toEqual([]);
  });

  it('état des lots : fiches présentées sur 5, complet à 5', () => {
    expect(LIMITE_FICHES_LOT).toBe(5);
    expect(etatLots(projet, { chauffagiste: 5, isolation: 2 })).toEqual([
      { lot: 'chauffagiste', presentees: 5, limite: 5, complet: true },
      { lot: 'isolation', presentees: 2, limite: 5, complet: false },
      { lot: 'menuisier', presentees: 0, limite: 5, complet: false },
    ]);
  });

  it('répartition d’une candidature : lots acceptés, lots complets, lots hors métier ignorés', () => {
    expect(
      repartirLots(
        projet,
        ['chauffagiste', 'isolation'],
        ['chauffagiste', 'isolation', 'plombier'],
        {
          chauffagiste: 5,
          isolation: 4,
        },
      ),
    ).toEqual({ acceptes: ['isolation'], complets: ['chauffagiste'] });
    expect(repartirLots(projet, ['menuisier'], ['plombier'], {})).toEqual({
      acceptes: [],
      complets: [],
    });
  });
});

describe('candidatures : message au client', () => {
  it('facultatif, 300 caractères au plus', () => {
    expect(MESSAGE_CANDIDATURE_MAX).toBe(300);
    expect(verifierMessageCandidature('')).toBeNull();
    expect(
      verifierMessageCandidature(
        '15 ans d’expérience en pompes à chaleur, certifié RGE, disponible pour une visite cette semaine.',
      ),
    ).toBeNull();
    expect(verifierMessageCandidature('a'.repeat(301))).toBe('300 caractères au plus.');
  });

  it('téléphone, email ou lien refusés, avec le message prévu', () => {
    const refus = 'Le client vous contactera via votre fiche, inutile d’ajouter vos coordonnées.';
    for (const m of [
      'Appelez-moi au 06 12 34 56 78',
      'Tél. 0612345678',
      'joignable au +33 6 12 34 56 78',
      'écrivez à contact@entreprise.fr',
      'voir www.monentreprise.fr',
      'https://exemple.com/realisations',
      'site : monentreprise.fr',
    ])
      expect(verifierMessageCandidature(m), m).toBe(refus);
    // Des nombres ordinaires restent permis.
    expect(verifierMessageCandidature('15 ans, 200 chantiers, RGE 2026, 3,5 kW')).toBeNull();
  });
});

describe('candidatures : ordre présenté au client', () => {
  it('par ordre d’arrivée seulement : aucune distinction entre formules (11/12/2026)', () => {
    const c = [
      { id: 'a', partenaire: false, presenteeLe: 1 },
      { id: 'b', partenaire: true, presenteeLe: 3 },
      { id: 'c', partenaire: false, presenteeLe: 0 },
      { id: 'd', partenaire: true, presenteeLe: 2 },
    ];
    expect(ordreCandidatures(c).map((x) => x.id)).toEqual(['c', 'a', 'd', 'b']);
  });
});

describe('candidatures : projet complet et libellés', () => {
  it('complet seulement quand chaque lot a ses 5 fiches', () => {
    expect(projetComplet(projet, { chauffagiste: 5, isolation: 5 })).toBe(false);
    expect(projetComplet(projet, { chauffagiste: 5, isolation: 5, menuisier: 5 })).toBe(true);
    expect(projetComplet(projet)).toBe(false);
    expect(LIBELLES_CANDIDATURE.contacte).toBe('Le client vous a contacté');
  });
});

describe('candidatures : entrée « présenter ma fiche »', async () => {
  const { entreePresenterFiche } = await import('../schemas');
  it('message facultatif ; coordonnées refusées ; au moins un lot', () => {
    expect(entreePresenterFiche.parse({ numero: 1760, lots: ['menuisier'] })).toEqual({
      numero: 1760,
      lots: ['menuisier'],
      message: '',
    });
    const r = entreePresenterFiche.safeParse({
      numero: 1760,
      lots: ['menuisier'],
      message: 'Appelez le 0612345678',
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe(
      'Le client vous contactera via votre fiche, inutile d’ajouter vos coordonnées.',
    );
    expect(entreePresenterFiche.safeParse({ numero: 1760, lots: [] }).success).toBe(false);
  });
});
