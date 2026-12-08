import { describe, expect, it } from 'vitest';
import {
  CONFIG_PROSPECTION_DEFAUT,
  deciderEnvoiProspection,
  plafondDuJour,
  type ConfigProspection,
} from './interrupteur';

const J = 86_400_000;
const T = Date.UTC(2027, 0, 11, 8);
const allumee: ConfigProspection = {
  ...CONFIG_PROSPECTION_DEFAUT,
  actif: true,
  allumeLe: T,
  plafondJour: 2000,
};
const calme = { envoyesAujourdHui: 0, envoyes7j: 0, rebonds7j: 0, plaintes7j: 0 };

describe('interrupteur de la prospection', () => {
  it('livrée éteinte : la configuration par défaut refuse tout envoi', () => {
    expect(CONFIG_PROSPECTION_DEFAUT.actif).toBe(false);
    expect(deciderEnvoiProspection(CONFIG_PROSPECTION_DEFAUT, calme, T)).toEqual({
      autorise: false,
      raison: 'arret',
    });
  });

  it('configuration absente ou illisible : refus (jamais d’envoi par défaut)', () => {
    expect(deciderEnvoiProspection(undefined, calme, T)).toEqual({
      autorise: false,
      raison: 'arret',
    });
    expect(
      deciderEnvoiProspection({ ...allumee, actif: 'oui' as unknown as boolean }, calme, T),
    ).toEqual({ autorise: false, raison: 'arret' });
  });

  it('allumée sans date d’allumage : refus (allumage incomplet)', () => {
    const { allumeLe: _, ...sansDate } = allumee;
    expect(deciderEnvoiProspection(sansDate, calme, T).autorise).toBe(false);
  });

  it('allumée, sous le plafond, sans alerte : envoi autorisé', () => {
    expect(deciderEnvoiProspection(allumee, calme, T)).toEqual({ autorise: true });
  });

  it('un arrêt automatique enregistré bloque tant que le propriétaire ne rallume pas', () => {
    expect(
      deciderEnvoiProspection({ ...allumee, arretAuto: { le: T - J, motif: 'rebonds' } }, calme, T),
    ).toEqual({ autorise: false, raison: 'arret_auto' });
  });
});

describe('plafond quotidien et montée progressive', () => {
  it('monte par paliers à partir du jour d’allumage, sans dépasser le plafond réglé', () => {
    expect(plafondDuJour(allumee, T)).toBe(50);
    expect(plafondDuJour(allumee, T + J)).toBe(100);
    expect(plafondDuJour(allumee, T + 6 * J)).toBe(800);
    expect(plafondDuJour(allumee, T + 60 * J)).toBe(2000);
    expect(plafondDuJour({ ...allumee, plafondJour: 120 }, T + 6 * J)).toBe(120);
  });

  it('sans montée progressive : le plafond réglé dès le premier jour', () => {
    expect(plafondDuJour({ ...allumee, monteeProgressive: false }, T)).toBe(2000);
  });

  it('plafond atteint : refus jusqu’au lendemain', () => {
    expect(deciderEnvoiProspection(allumee, { ...calme, envoyesAujourdHui: 49 }, T).autorise).toBe(
      true,
    );
    expect(deciderEnvoiProspection(allumee, { ...calme, envoyesAujourdHui: 50 }, T)).toEqual({
      autorise: false,
      raison: 'plafond',
    });
  });

  it('plafond à zéro : aucun envoi', () => {
    expect(deciderEnvoiProspection({ ...allumee, plafondJour: 0 }, calme, T)).toEqual({
      autorise: false,
      raison: 'plafond',
    });
  });
});

describe('arrêt automatique sur rebonds ou plaintes (7 derniers jours)', () => {
  it('taux de rebond au-dessus du seuil : arrêt', () => {
    expect(
      deciderEnvoiProspection(allumee, { ...calme, envoyes7j: 1000, rebonds7j: 31 }, T),
    ).toEqual({ autorise: false, raison: 'rebonds' });
    expect(
      deciderEnvoiProspection(allumee, { ...calme, envoyes7j: 1000, rebonds7j: 30 }, T).autorise,
    ).toBe(true);
  });

  it('taux de plainte au-dessus du seuil : arrêt', () => {
    expect(
      deciderEnvoiProspection(allumee, { ...calme, envoyes7j: 10_000, plaintes7j: 6 }, T),
    ).toEqual({ autorise: false, raison: 'plaintes' });
  });

  it('trop peu d’envois pour un taux fiable : seuls des nombres absolus arrêtent', () => {
    expect(
      deciderEnvoiProspection(allumee, { ...calme, envoyes7j: 40, rebonds7j: 3 }, T).autorise,
    ).toBe(true);
    expect(deciderEnvoiProspection(allumee, { ...calme, envoyes7j: 40, rebonds7j: 10 }, T)).toEqual(
      { autorise: false, raison: 'rebonds' },
    );
    expect(deciderEnvoiProspection(allumee, { ...calme, envoyes7j: 40, plaintes7j: 2 }, T)).toEqual(
      { autorise: false, raison: 'plaintes' },
    );
  });
});
