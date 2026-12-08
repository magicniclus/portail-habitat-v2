import { describe, expect, it } from 'vitest';
import { projetPourProspect, type ProjetProposable } from './projetPourProspect';

const p = (s: Partial<ProjetProposable> = {}): ProjetProposable => ({
  numero: 1750,
  lien: '/pro/projets/1750',
  titre: 'Rénovation d’une salle de bain',
  lieu: 'Bordeaux (33)',
  departement: '33',
  metiersIds: ['plombier', 'carreleur'],
  budget: 'De 8 000 € à 12 000 €',
  delai: 'Sous 1 mois',
  ouvert: true,
  ...s,
});
const plombier33 = { departement: '33', metiers: ['plombier', 'chauffagiste'] };

describe('vrai projet à montrer dans un email de prospection', () => {
  it('même département et un métier en commun : le projet est proposé, sans rien d’autre', () => {
    expect(projetPourProspect([p()], plombier33)).toEqual({
      numero: 1750,
      lien: '/pro/projets/1750',
      titre: 'Rénovation d’une salle de bain',
      lieu: 'Bordeaux (33)',
      budget: 'De 8 000 € à 12 000 €',
      delai: 'Sous 1 mois',
    });
  });

  it('aucun projet réel qui corresponde : rien, jamais de projet inventé ni d’un autre secteur', () => {
    expect(projetPourProspect([], plombier33)).toBeNull();
    expect(projetPourProspect([p({ departement: '75' })], plombier33)).toBeNull();
    expect(projetPourProspect([p({ metiersIds: ['couvreur'] })], plombier33)).toBeNull();
    expect(projetPourProspect([p({ ouvert: false })], plombier33)).toBeNull();
  });

  it('plusieurs projets : celui du métier principal du projet d’abord, sinon le plus récent', () => {
    const liste = [
      p({ numero: 1753, metiersIds: ['macon', 'plombier'] }),
      p({ numero: 1752, metiersIds: ['plombier'] }),
      p({ numero: 1751, metiersIds: ['plombier'] }),
    ];
    expect(projetPourProspect(liste, plombier33)?.numero).toBe(1752);
    expect(projetPourProspect(liste.slice(0, 1), plombier33)?.numero).toBe(1753);
  });

  it('un projet déjà montré à cette entreprise n’est pas remontré à la relance', () => {
    const liste = [p({ numero: 1752 }), p({ numero: 1751 })];
    expect(projetPourProspect(liste, plombier33, [1752])?.numero).toBe(1751);
    expect(projetPourProspect(liste, plombier33, [1752, 1751])).toBeNull();
  });
});
