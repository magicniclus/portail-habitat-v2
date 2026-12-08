import { describe, expect, it } from 'vitest';
import {
  PUBLICATION_DEFAUT,
  ficheEntreprisePublique,
  prioritePublication,
  quotaPublication,
  siretDuSlug,
  slugEntreprise,
  type ConfigPublication,
} from './fichePublique';

const SIRET = '73282932000074';
const doc = {
  siret: SIRET,
  siren: SIRET.slice(0, 9),
  nom: 'DUPONT PLOMBERIE',
  adresse: '4 RUE DES LILAS',
  codePostal: '33000',
  commune: 'BORDEAUX',
  departement: '33',
  geo: { latitude: 44.837789, longitude: -0.57918 },
  telephone: '+33556000000',
  email: 'jean.dupont@gmail.com',
  siteWeb: 'https://www.dupont.fr',
  metiers: ['plombier', 'chauffagiste'],
  metierPrincipal: 'plombier',
  sources: ['sirene', 'rge'] as ('sirene' | 'rge')[],
  rge: {
    domaines: ['Pompe à chaleur : chauffage'],
    organismes: ['qualibat'],
    valideJusquau: '2027-06-30',
  },
  codeNaf: '43.22A',
  entrepreneurIndividuel: true,
  contact: 'opposition',
  publication: { etat: 'publiee' as const, priorite: 1, indexable: true },
};

describe('adresse de la fiche', () => {
  it('nom, commune et SIRET : lisible, unique, retrouvable sans index', () => {
    expect(slugEntreprise(doc)).toBe(`dupont-plomberie-bordeaux-${SIRET}`);
    expect(siretDuSlug(`dupont-plomberie-bordeaux-${SIRET}`)).toBe(SIRET);
  });
  it('adresse sans SIRET valide en fin : rien', () => {
    expect(siretDuSlug('dupont-plomberie-bordeaux')).toBeNull();
    expect(siretDuSlug('dupont-12345678901234')).toBeNull();
  });
});

describe('fiche publique d’une entreprise non inscrite', () => {
  it('ne contient ni email, ni téléphone, ni adresse, ni site, ni état du contact', () => {
    const f = ficheEntreprisePublique(doc)!;
    expect(f).toEqual({
      slug: `dupont-plomberie-bordeaux-${SIRET}`,
      nom: 'DUPONT PLOMBERIE',
      commune: 'BORDEAUX',
      codePostal: '33000',
      departement: '33',
      geo: { latitude: 44.84, longitude: -0.58 },
      metiers: ['plombier', 'chauffagiste'],
      metierPrincipal: 'plombier',
      rge: { domaines: ['Pompe à chaleur : chauffage'], organismes: ['qualibat'] },
      indexable: true,
    });
    const texte = JSON.stringify(f);
    for (const interdit of ['gmail', '+33556', 'LILAS', 'dupont.fr', 'opposition']) {
      expect(texte).not.toContain(interdit);
    }
  });
  it('pas encore publiée, retirée, ou déjà inscrite : aucune fiche', () => {
    expect(
      ficheEntreprisePublique({ ...doc, publication: { etat: 'attente', priorite: 1 } }),
    ).toBeNull();
    expect(
      ficheEntreprisePublique({ ...doc, publication: { etat: 'retiree', priorite: 1 } }),
    ).toBeNull();
    expect(ficheEntreprisePublique({ ...doc, publication: undefined })).toBeNull();
    expect(ficheEntreprisePublique({ ...doc, artisanId: 'a1' })).toBeNull();
  });
  it('qualification RGE échue : la fiche reste, la mention RGE disparaît', () => {
    const f = ficheEntreprisePublique(
      { ...doc, rge: { ...doc.rge, valideJusquau: '2026-01-01' } },
      '2026-12-07',
    )!;
    expect(f.rge).toBeUndefined();
  });
});

describe('ordre de mise en ligne', () => {
  it('les fiches les plus riches d’abord : RGE, puis sociétés, puis entrepreneurs individuels', () => {
    expect(prioritePublication({ sources: ['sirene', 'rge'], entrepreneurIndividuel: true })).toBe(
      1,
    );
    expect(prioritePublication({ sources: ['sirene'], entrepreneurIndividuel: false })).toBe(2);
    // Ancienne entreprise RGE : traitée comme une entreprise ordinaire.
    const ancienne = { sources: ['sirene', 'rge'], rge: { valideJusquau: '2021-03-31' } };
    expect(prioritePublication(ancienne, '2026-12-07')).toBe(2);
    expect(
      prioritePublication({ ...ancienne, rge: { valideJusquau: '2027-01-01' } }, '2026-12-07'),
    ).toBe(1);
    expect(prioritePublication({ sources: ['sirene'], entrepreneurIndividuel: true })).toBe(3);
  });
});

describe('entreprise fermée ou en diffusion partielle', () => {
  it('jamais de fiche publique, même marquée en ligne', () => {
    const base = {
      siret: '73282932000074',
      nom: 'X',
      commune: 'BORDEAUX',
      codePostal: '33000',
      departement: '33',
      metiers: ['plombier'],
      metierPrincipal: 'plombier',
      publication: { etat: 'publiee' as const, priorite: 2 },
    };
    expect(ficheEntreprisePublique({ ...base, contact: 'sans_email' })).not.toBeNull();
    for (const contact of ['fermee', 'diffusion_partielle', 'introuvable'])
      expect(ficheEntreprisePublique({ ...base, contact })).toBeNull();
  });
});

describe('quota de mise en ligne du jour', () => {
  const ouverte: ConfigPublication = { ...PUBLICATION_DEFAUT, actif: true, parJour: 300 };
  it('livrée fermée : rien n’est mis en ligne par défaut', () => {
    expect(PUBLICATION_DEFAUT.actif).toBe(false);
    expect(quotaPublication(PUBLICATION_DEFAUT, 0)).toBe(0);
    expect(quotaPublication(undefined, 0)).toBe(0);
  });
  it('ouverte : le reste du quota du jour, jamais négatif', () => {
    expect(quotaPublication(ouverte, 0)).toBe(300);
    expect(quotaPublication(ouverte, 250)).toBe(50);
    expect(quotaPublication(ouverte, 400)).toBe(0);
  });
  it('plafond de sécurité : jamais plus de 5 000 par jour, quel que soit le réglage', () => {
    expect(quotaPublication({ ...ouverte, parJour: 100_000 }, 0)).toBe(5000);
  });
});
