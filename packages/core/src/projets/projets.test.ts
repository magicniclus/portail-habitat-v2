import { describe, expect, it } from 'vitest';
import {
  CHAMPS_PUBLICS_PROJET,
  LANDING_PROJETS,
  DELAI_SANS_REPONSE_MS,
  commissionCentimes,
  conseilsFicheProjets,
  correspondanceProjet,
  etatPropositionArtisan,
  numeroSuivant,
  DUREE_PROJET_MS,
  tempsRestant,
  texteTempsRestant,
  vuePubliqueProjet,
} from './index';
import {
  entreeDepotProposition,
  entreeProposerFichier,
  entreeSaisieProjet,
} from '../schemas/entreesProjets';
import { projet, propositionProjet } from '../schemas/projets';

/** Espaces insécables des montants (Intl) : comparés comme des espaces simples. */
const esp = (t: string) => t.replace(/[\u00a0\u202f]/g, ' ');

const base = {
  numero: 1750,
  statut: 'ouvert' as const,
  origine: 'plan' as const,
  titre: 'Rénovation complète d’une salle de bains',
  description: 'Douche à l’italienne, meuble double vasque, faïence toute hauteur.',
  metier: 'plombier',
  metiersSecondaires: ['carreleur'],
  pointsCles: ['Logement occupé'],
  ville: 'Lyon',
  codePostal: '69003',
  geo: { latitude: 45.76, longitude: 4.85 },
  budgetMinCentimes: 800_000,
  budgetMaxCentimes: 1_200_000,
  delai: 'de_1_a_3_mois' as const,
  surfaceM2: 8,
  publieLe: new Date('2026-11-20T10:00:00Z'),
  nbPropositions: 2,
};

describe('numéros des projets', () => {
  it('le premier projet porte le numéro 1750, puis +1', () => {
    expect(numeroSuivant(undefined)).toBe(1750);
    expect(numeroSuivant(1750)).toBe(1751);
    expect(numeroSuivant(1800)).toBe(1801);
  });
});

describe('commission de 5 % (canal projets seulement)', () => {
  it('en centimes entiers, arrondie au centime', () => {
    expect(commissionCentimes(1_000_000)).toBe(50_000);
    expect(commissionCentimes(1_234_567)).toBe(61_728);
    expect(commissionCentimes(0)).toBe(0);
    expect(Number.isInteger(commissionCentimes(333))).toBe(true);
  });
});

describe('vue publique d’un projet', () => {
  it('ne contient que des champs autorisés, jamais de donnée du client', () => {
    const v = vuePubliqueProjet(
      { ...base, nom: 'Mme Dupont', telephone: '+33600000000' } as never,
      {
        nomMetier: () => 'Plombier',
        maintenant: new Date('2026-11-22T10:00:00Z').getTime(),
      },
    );
    const texte = JSON.stringify(v);
    expect(texte).not.toContain('Dupont');
    expect(texte).not.toContain('+336');
    expect(
      Object.keys(v).every((k) => (CHAMPS_PUBLICS_PROJET as readonly string[]).includes(k)),
    ).toBe(true);
    expect(v).toMatchObject({
      numero: 1750,
      lien: '/pro/projets/1750',
      metier: 'Plombier',
      lieu: 'Lyon (69)',
      delai: 'Dans 1 à 3 mois',
      surface: '8 m²',
      ouvert: true,
    });
    expect(esp(v.budget)).toBe('8 000 – 12 000 €');
    expect(v.origine).toMatch(/plans/);
  });

  it('budget absent ou partiel, aucun devis reçu, clôturé', () => {
    const v = vuePubliqueProjet(
      {
        ...base,
        budgetMinCentimes: undefined,
        budgetMaxCentimes: undefined,
        nbPropositions: 0,
        statut: 'cloture',
        origine: 'partenaire',
        surfaceM2: undefined,
      },
      { nomMetier: () => undefined, maintenant: Date.now() },
    );
    expect(v.budget).toBe('Budget à définir avec le client');
    // Aucun chiffre de propositions dans la vue publique.
    expect(v).not.toHaveProperty('propositions');
    expect(v.ouvert).toBe(false);
    expect(v.surface).toBeNull();
    expect(v.metier).toBe('plombier');
    expect(v.origine).toMatch(/partenaire/);
    expect(
      vuePubliqueProjet(
        { ...base, budgetMinCentimes: undefined, budgetMaxCentimes: 500_000, nbPropositions: 1 },
        { nomMetier: () => 'Plombier', maintenant: Date.now() },
      ),
    ).toMatchObject({ budget: expect.stringMatching(/^Jusqu/) });
    expect(
      esp(
        vuePubliqueProjet(
          { ...base, budgetMinCentimes: undefined, budgetMaxCentimes: 500_000 },
          { nomMetier: () => 'Plombier', maintenant: Date.now() },
        ).budget,
      ),
    ).toBe('Jusqu’à 5 000 €');
    expect(
      esp(
        vuePubliqueProjet(
          { ...base, budgetMaxCentimes: undefined, origine: 'equipe' },
          { nomMetier: () => 'Plombier', maintenant: Date.now() },
        ).budget,
      ),
    ).toBe('À partir de 8 000 €');
  });
});

describe('correspondance fiche ↔ projet (tri des propositions par l’équipe)', () => {
  const fiche = {
    metiers: ['plombier', 'chauffagiste'],
    zone: { centre: { latitude: 45.76, longitude: 4.85 }, rayonKm: 30 },
    completude: 100,
    noteMoyenne: 4.8,
    nbAvis: 12,
  };
  it('métier, secteur, fiche complète et avis : proche de 100', () => {
    expect(correspondanceProjet(base, fiche)).toBeGreaterThanOrEqual(95);
  });
  it('baisse sans le bon métier, hors secteur, fiche vide', () => {
    const faible = correspondanceProjet(base, {
      metiers: ['couvreur'],
      zone: { centre: { latitude: 48.85, longitude: 2.35 }, rayonKm: 20 },
      completude: 0,
      noteMoyenne: undefined,
      nbAvis: 0,
    });
    expect(faible).toBeLessThan(15);
    expect(correspondanceProjet(base, { ...fiche, metiers: ['carreleur'] })).toBeLessThan(
      correspondanceProjet(base, fiche),
    );
    expect(correspondanceProjet(base, { ...fiche, zone: undefined })).toBeLessThan(
      correspondanceProjet(base, fiche),
    );
  });
});

describe('état d’une proposition vu par l’artisan', () => {
  const envoyeeLe = new Date('2026-11-20T10:00:00Z');
  const t = envoyeeLe.getTime();
  it('en attente, puis « non retenue » au bout de 7 jours sans réponse', () => {
    expect(etatPropositionArtisan({ statut: 'envoyee', envoyeeLe }, t + 1000).etat).toBe(
      'en_attente',
    );
    expect(etatPropositionArtisan({ statut: 'transmise', envoyeeLe }, t + 1000).etat).toBe(
      'transmise',
    );
    const tard = etatPropositionArtisan(
      { statut: 'transmise', envoyeeLe },
      t + DELAI_SANS_REPONSE_MS,
    );
    expect(tard.etat).toBe('non_retenue');
    expect(tard.message).toMatch(/pas été retenue/);
    expect(tard.message).toMatch(/fiche/);
  });
  it('retenue, non retenue, retirée', () => {
    expect(etatPropositionArtisan({ statut: 'retenue', envoyeeLe }, t).etat).toBe('retenue');
    expect(etatPropositionArtisan({ statut: 'non_retenue', envoyeeLe }, t).etat).toBe(
      'non_retenue',
    );
    expect(etatPropositionArtisan({ statut: 'retiree', envoyeeLe }, t).etat).toBe('retiree');
  });
});

describe('conseils pour une fiche qui obtient des réponses', () => {
  it('liste ce qui manque, rien quand tout est fait', () => {
    const manque = conseilsFicheProjets({
      description: '',
      logo: false,
      banniere: false,
      nbPhotos: 0,
      nbAvis: 0,
    });
    expect(manque.map((c) => c.cle)).toEqual(['description', 'logo', 'photos', 'avis', 'banniere']);
    expect(
      conseilsFicheProjets({
        description: 'x'.repeat(300),
        logo: true,
        banniere: true,
        nbPhotos: 6,
        nbAvis: 3,
      }),
    ).toEqual([]);
  });
});

describe('schémas des projets', () => {
  it('projet : budget cohérent, numéro à partir de 1750', () => {
    const doc = {
      ...base,
      schemaVersion: 1,
      createdAt: new Date(),
      geohash: 'u05kq',
      creePar: 'admin',
    };
    expect(projet.safeParse(doc).success).toBe(true);
    expect(projet.safeParse({ ...doc, numero: 1749 }).success).toBe(false);
    expect(
      projet.safeParse({ ...doc, budgetMinCentimes: 2_000_000, budgetMaxCentimes: 1_000_000 })
        .success,
    ).toBe(false);
  });

  it('proposition : un devis ou un fichier', () => {
    const p = {
      schemaVersion: 1,
      artisanId: 'a1',
      nomEntreprise: 'Plomberie Martin',
      mode: 'devis',
      montantHtCentimes: 900_000,
      statut: 'envoyee',
      correspondance: 80,
      envoyeeLe: new Date(),
    };
    expect(propositionProjet.safeParse(p).success).toBe(false);
    expect(propositionProjet.safeParse({ ...p, devisId: 'd1' }).success).toBe(true);
    expect(
      propositionProjet.safeParse({
        ...p,
        mode: 'fichier',
        fichier: { storagePath: 'x.pdf', nom: 'devis.pdf', taille: 1000 },
      }).success,
    ).toBe(true);
  });

  it('saisie admin : budget minimum ≤ maximum, client obligatoire', () => {
    const s = {
      origine: 'equipe',
      titre: 'Peinture d’un appartement',
      description: 'Trois pièces, murs et plafonds, logement vide.',
      metier: 'peintre',
      ville: 'Lyon',
      codePostal: '69003',
      delai: 'sous_1_mois',
      client: { nom: 'Mme Durand', telephone: '06 12 34 56 78' },
    };
    expect(entreeSaisieProjet.safeParse(s).success).toBe(true);
    expect(
      entreeSaisieProjet.safeParse({ ...s, budgetMinEuros: 9000, budgetMaxEuros: 3000 }).success,
    ).toBe(false);
    expect(entreeSaisieProjet.safeParse({ ...s, client: { nom: '' } }).success).toBe(false);
    expect(entreeProposerFichier.safeParse({ numero: 1750, montantHtEuros: 0 }).success).toBe(
      false,
    );
  });
});

describe('textes de la landing des projets', () => {
  it('annoncent la gratuité, les 5 % au premier versement, le rendez-vous, jamais « lead »', () => {
    const tout = JSON.stringify(LANDING_PROJETS);
    // Fonctionnement du 10/12/2026 : plus aucune commission ni « soumettre un devis ».
    expect(tout).not.toMatch(/5 %|commission de|[Ss]oumettre/);
    expect(tout).toMatch(/0 % de commission/);
    expect(LANDING_PROJETS.rendezVous).toMatch(/visite/);
    expect(tout).not.toMatch(/lancement|nouveau service|bêta|premiers inscrits/i);
    expect(tout.toLowerCase()).not.toMatch(/\blead/);
    expect(LANDING_PROJETS.etapes).toHaveLength(4);
  });
});

describe('dépôt d’un devis PDF', () => {
  it('accepte un PDF, refuse une image ou un fichier vide', () => {
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);
    const base = { numero: 1750, montantHtEuros: 9800, nom: 'devis.pdf' };
    expect(entreeDepotProposition.safeParse({ ...base, contenu: pdf }).success).toBe(true);
    expect(
      entreeDepotProposition.safeParse({
        ...base,
        contenu: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]),
      }).success,
    ).toBe(false);
    expect(entreeDepotProposition.safeParse({ ...base, contenu: new Uint8Array() }).success).toBe(
      false,
    );
  });
});

describe('clôture automatique et compte à rebours', () => {
  const t0 = Date.UTC(2026, 10, 30, 12);
  it('temps restant découpé, textes courts, null une fois échu', () => {
    const fin = t0 + 3 * 86_400_000 + 6 * 3_600_000 + 12 * 60_000 + 5_000;
    expect(tempsRestant(fin, t0)).toEqual({ jours: 3, heures: 6, minutes: 12, secondes: 5 });
    expect(texteTempsRestant(fin, t0)).toBe('3 j 06 h');
    expect(texteTempsRestant(t0 + 5 * 3_600_000 + 9 * 60_000, t0)).toBe('5 h 09 min');
    expect(texteTempsRestant(t0 + 20_000, t0)).toBe('1 min');
    expect(tempsRestant(t0, t0)).toBeNull();
    expect(texteTempsRestant(t0 - 1, t0)).toBeNull();
    expect(DUREE_PROJET_MS).toBe(7 * 86_400_000);
  });
});

describe('vue publique et échéance', () => {
  it('ouvert avant l’échéance avec sa fin ; fermé après, sans attendre la tâche', () => {
    const p = {
      numero: 1800,
      statut: 'ouvert' as const,
      origine: 'equipe' as const,
      titre: 'Isolation · maison de 97 m²',
      description: 'Maison à Paris.',
      metier: 'isolation',
      metiersSecondaires: [],
      pointsCles: [],
      ville: 'Paris',
      codePostal: '75011',
      geo: { latitude: 48.8, longitude: 2.3 },
      delai: 'a_definir' as const,
      nbPropositions: 0,
      clotureAutoLe: new Date(Date.UTC(2026, 11, 7, 12)),
    };
    const ctx = { nomMetier: () => undefined };
    const avant = vuePubliqueProjet(p, { ...ctx, maintenant: Date.UTC(2026, 11, 1) });
    expect(avant).toMatchObject({ ouvert: true, fin: Date.UTC(2026, 11, 7, 12) });
    const apres = vuePubliqueProjet(p, { ...ctx, maintenant: Date.UTC(2026, 11, 8) });
    expect(apres).toMatchObject({ ouvert: false, fin: null });
    expect(
      vuePubliqueProjet({ ...p, clotureAutoLe: undefined }, { ...ctx, maintenant: 0 }).fin,
    ).toBeNull();
  });
});

describe('vue publique : fiches présentées par lot (candidatures, 10/12/2026)', () => {
  const ctx = {
    nomMetier: (id: string) => id.toUpperCase(),
    maintenant: Date.parse('2026-11-22T10:00:00Z'),
  };
  it('lot complet ou non, sans aucun nombre de fiches (11/12/2026) ; tout complet : fermé, mais affiché', () => {
    const v = vuePubliqueProjet({ ...base, fichesParLot: { plombier: 5, carreleur: 2 } }, ctx);
    expect(v.lots).toEqual([
      { id: 'plombier', nom: 'PLOMBIER', complet: true },
      { id: 'carreleur', nom: 'CARRELEUR', complet: false },
    ]);
    expect(JSON.stringify(v)).not.toMatch(/presentees|limite/);
    expect(v).toMatchObject({ ouvert: true, complet: false });
    const plein = vuePubliqueProjet(
      { ...base, fichesParLot: { plombier: 5, carreleur: 5 }, complet: true },
      ctx,
    );
    expect(plein).toMatchObject({ ouvert: false, complet: true, fin: null });
    expect(vuePubliqueProjet(base, ctx).lots.map((l) => l.complet)).toEqual([false, false]);
  });
});
