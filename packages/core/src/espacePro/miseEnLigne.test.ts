import { describe, expect, it } from 'vitest';
import {
  DELAI_VERIFICATION_JOURS,
  derniersStatutsDocuments,
  ficheDoitEtreEnLigne,
  gesteDelaiVerification,
  peutRallumer,
  rattrapageMiseEnLigne,
} from './miseEnLigne';

const base = {
  sirenReconnu: true,
  verification: 'en_cours',
  statut: 'actif',
  horsLigneVolontaire: false,
  masqueeVerification: false,
} as const;

describe('ficheDoitEtreEnLigne (décision du 15/11/2026 : SIREN reconnu)', () => {
  it('SIREN reconnu, entreprise active : en ligne, même fiche vide et assurance non vérifiée', () => {
    expect(ficheDoitEtreEnLigne(base)).toBe(true);
    expect(ficheDoitEtreEnLigne({ ...base, verification: 'verifie' })).toBe(true);
    expect(ficheDoitEtreEnLigne({ ...base, verification: 'a_faire' })).toBe(true);
  });

  it('SIREN non contrôlé, refusé ou expiré : jamais en ligne', () => {
    expect(ficheDoitEtreEnLigne({ ...base, sirenReconnu: false })).toBe(false);
    expect(ficheDoitEtreEnLigne({ ...base, verification: 'refuse' })).toBe(false);
    expect(ficheDoitEtreEnLigne({ ...base, verification: 'expire' })).toBe(false);
  });

  it('entreprise suspendue ou fiche mise hors ligne par l’artisan : hors ligne', () => {
    expect(ficheDoitEtreEnLigne({ ...base, statut: 'suspendu' })).toBe(false);
    expect(ficheDoitEtreEnLigne({ ...base, statut: 'dereference' })).toBe(false);
    expect(ficheDoitEtreEnLigne({ ...base, horsLigneVolontaire: true })).toBe(false);
  });
});

describe('peutRallumer (interrupteur « Fiche en ligne »)', () => {
  it('ignore la mise hors ligne volontaire : seule la reconnaissance du SIREN compte', () => {
    expect(peutRallumer({ ...base, horsLigneVolontaire: true })).toBe(true);
    expect(peutRallumer({ ...base, sirenReconnu: false })).toBe(false);
    expect(peutRallumer({ ...base, statut: 'suspendu' })).toBe(false);
  });
});

describe('rattrapageMiseEnLigne (migration 002, fiches existantes)', () => {
  const fiche = {
    origine: 'onboarding',
    statut: 'actif',
    enLigne: false,
    verification: { statut: 'en_cours' },
  };
  it('inscrite par le répertoire : SIREN reconnu et remise en ligne', () => {
    expect(rattrapageMiseEnLigne(fiche)).toEqual({ sirenReconnu: 'repertoire', enLigne: true });
  });
  it('vérifiée par un modérateur (import, revendication…) : reconnue par le modérateur', () => {
    expect(
      rattrapageMiseEnLigne({ ...fiche, origine: 'import', verification: { statut: 'verifie' } }),
    ).toEqual({ sirenReconnu: 'moderateur', enLigne: true });
  });
  it('déjà en ligne : SIREN marqué seulement ; éteinte par l’artisan ou suspendue : pas en ligne', () => {
    expect(rattrapageMiseEnLigne({ ...fiche, enLigne: true })).toEqual({
      sirenReconnu: 'repertoire',
    });
    expect(rattrapageMiseEnLigne({ ...fiche, horsLigneVolontaire: true })).toEqual({
      sirenReconnu: 'repertoire',
    });
    expect(rattrapageMiseEnLigne({ ...fiche, statut: 'suspendu' })).toEqual({
      sirenReconnu: 'repertoire',
    });
  });
  it('rien à faire : SIREN déjà marqué, ou jamais contrôlé (import non vérifié), ou refusé', () => {
    expect(rattrapageMiseEnLigne({ ...fiche, sirenReconnu: { par: 'repertoire' } })).toBeNull();
    expect(rattrapageMiseEnLigne({ ...fiche, origine: 'import' })).toBeNull();
    expect(rattrapageMiseEnLigne({ ...fiche, verification: { statut: 'refuse' } })).toBeNull();
  });
});

describe('derniersStatutsDocuments', () => {
  it('le document le plus récent de chaque type fait foi', () => {
    expect(
      derniersStatutsDocuments([
        { type: 'decennale', statut: 'refuse', le: 1 },
        { type: 'decennale', statut: 'en_attente', le: 2 },
        { type: 'kbis', statut: 'valide', le: 1 },
      ]),
    ).toEqual({ decennale: 'en_attente', kbis: 'valide' });
  });
});

describe('fiche masquée faute de vérification (D105, 21/12/2026)', () => {
  it('masquée : hors ligne, et l’interrupteur ne la rallume pas', () => {
    expect(ficheDoitEtreEnLigne({ ...base, masqueeVerification: true })).toBe(false);
    expect(peutRallumer({ ...base, masqueeVerification: true })).toBe(false);
  });
  it('entreprise vérifiée : de nouveau en ligne, même si la marque est restée', () => {
    const v = { ...base, masqueeVerification: true, verification: 'verifie' } as const;
    expect(ficheDoitEtreEnLigne(v)).toBe(true);
    expect(peutRallumer(v)).toBe(true);
  });
});

describe('gesteDelaiVerification (7 jours pour vérifier, D105)', () => {
  const J = 86_400_000;
  const limite = 100 * J;
  const a = {
    limiteLe: limite,
    verification: 'en_cours',
    statut: 'actif',
    rappelEnvoye: false,
    documentsEnAttente: false,
  } as const;
  it('délai de 7 jours', () => expect(DELAI_VERIFICATION_JOURS).toBe(7));
  it('plus de 2 jours avant la limite : rien', () => {
    expect(gesteDelaiVerification(a, limite - 3 * J)).toBeNull();
  });
  it('2 jours avant : rappel, une seule fois', () => {
    expect(gesteDelaiVerification(a, limite - 2 * J)).toBe('rappel');
    expect(gesteDelaiVerification({ ...a, rappelEnvoye: true }, limite - J)).toBeNull();
  });
  it('limite passée sans vérification : masquer, même sans rappel envoyé', () => {
    expect(gesteDelaiVerification(a, limite)).toBe('masquer');
    expect(gesteDelaiVerification({ ...a, rappelEnvoye: true }, limite + J)).toBe('masquer');
  });
  it('document envoyé en attente de contrôle : on attend l’équipe, la fiche reste visible', () => {
    expect(gesteDelaiVerification({ ...a, documentsEnAttente: true }, limite + J)).toBeNull();
  });
  it('vérifiée, refusée, expirée ou entreprise suspendue : rien', () => {
    for (const verification of ['verifie', 'refuse', 'expire'] as const)
      expect(gesteDelaiVerification({ ...a, verification }, limite + J)).toBeNull();
    expect(gesteDelaiVerification({ ...a, statut: 'suspendu' }, limite + J)).toBeNull();
  });
});
