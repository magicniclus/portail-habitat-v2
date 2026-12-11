import { describe, expect, it } from 'vitest';
import {
  contrasteBlancSur,
  controlerModeleEmail,
  MODELES_DE_DEPART,
  remplirVariables,
  varianteSujet,
  type ModeleEmailEdite,
} from './modeleEmail';

const BON: ModeleEmailEdite = {
  sujet: 'La fiche de {{nom}} est en ligne',
  preheader: 'Reprenez-la ou faites-la supprimer',
  style: { accent: '#0a6650', bouton: '#0a6650' },
  blocs: [
    { type: 'titre', texte: 'Bonjour {{nom}}' },
    { type: 'paragraphe', texte: 'Votre fiche de {{metier}} à {{ville}} est en ligne.' },
    { type: 'image', url: 'https://portailtravaux.fr/images/fiche.png', alt: 'Exemple de fiche' },
    { type: 'bouton', texte: 'Voir ma fiche', url: '{{lien}}' },
  ],
};

describe('variables', () => {
  it('remplace les variables connues, laisse le reste', () => {
    expect(
      remplirVariables('Bonjour {{nom}} ({{ville}})', { nom: 'Bertrand', ville: 'Bordeaux' }),
    ).toBe('Bonjour Bertrand (Bordeaux)');
    expect(remplirVariables('{{metier}}', {})).toBe('');
  });
});

describe('contraste', () => {
  it('blanc sur vert foncé passe, blanc sur jaune clair non', () => {
    expect(contrasteBlancSur('#0a6650')).toBeGreaterThan(4.5);
    expect(contrasteBlancSur('#ffee00')).toBeLessThan(4.5);
  });
});

describe('contrôle d’un modèle d’email de prospection', () => {
  it('accepte un modèle correct', () => {
    expect(controlerModeleEmail(BON)).toEqual({ ok: true });
  });
  const refus = (nom: string, m: ModeleEmailEdite, motif: RegExp) =>
    it(`refuse : ${nom}`, () => {
      const r = controlerModeleEmail(m);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.message).toMatch(motif);
    });
  refus('aucun lien vers la fiche', { ...BON, blocs: BON.blocs.slice(0, 3) }, /fiche/i);
  refus('variable inconnue', { ...BON, sujet: 'Bonjour {{prenom}}' }, /variable/i);
  refus(
    'mot « lead »',
    { ...BON, blocs: [...BON.blocs, { type: 'paragraphe', texte: 'Des leads pour vous' }] },
    /lead/i,
  );
  refus('mot « abonnement »', { ...BON, preheader: 'Sans abonnement' }, /abonnement/i);
  refus(
    'un prix',
    { ...BON, blocs: [...BON.blocs, { type: 'paragraphe', texte: 'Dès 29 € par mois' }] },
    /prix|€/i,
  );
  refus(
    'une commission sur les projets (plus de 5 % depuis le 10/12/2026)',
    {
      ...BON,
      blocs: [
        ...BON.blocs,
        { type: 'paragraphe', texte: 'Gratuit : 5 % seulement si le client signe.' },
      ],
    },
    /commission|0 %/i,
  );
  it('accepte « gratuit » pour présenter sa fiche sur un projet', () => {
    const m = {
      ...BON,
      blocs: [
        ...BON.blocs,
        { type: 'paragraphe', texte: 'Présenter votre fiche sur ce projet est gratuit.' } as const,
      ],
    };
    expect(controlerModeleEmail(m)).toEqual({ ok: true });
  });
  it('« gratuit » pour les devis et factures de l’outil est permis', () => {
    const m = {
      ...BON,
      blocs: [
        ...BON.blocs,
        { type: 'paragraphe', texte: 'Vos devis et factures, gratuitement' } as const,
      ],
    };
    expect(controlerModeleEmail(m)).toEqual({ ok: true });
  });
  refus(
    'bouton bbouton illisible',
    { ...BON, style: { accent: '#0a6650', bouton: '#ffee00' } },
    /contraste/i,
  );
  refus(
    'image sans texte alternatif',
    { ...BON, blocs: [...BON.blocs, { type: 'image', url: 'https://x.fr/a.png', alt: '' }] },
    /alternatif/i,
  );
  refus(
    'image non sécurisée',
    { ...BON, blocs: [...BON.blocs, { type: 'image', url: 'http://x.fr/a.png', alt: 'a' }] },
    /https/i,
  );
  refus(
    'lien de bouton inconnu',
    {
      ...BON,
      blocs: [...BON.blocs, { type: 'bouton', texte: 'Ailleurs', url: 'javascript:alert(1)' }],
    },
    /lien/i,
  );
  refus('sujet trop long', { ...BON, sujet: 'x'.repeat(71) }, /sujet/i);
  refus(
    'trop de blocs',
    { ...BON, blocs: Array.from({ length: 21 }, () => BON.blocs[1]!) },
    /blocs/i,
  );
});

describe('test A/B de l’objet', () => {
  it('la variante est stable pour une entreprise et un email, et se répartit', () => {
    const v = varianteSujet('entreprisesProspect/55210055400013', 'prospection-fiche');
    expect(['A', 'B']).toContain(v);
    expect(varianteSujet('entreprisesProspect/55210055400013', 'prospection-fiche')).toBe(v);
    const tirage = Array.from({ length: 400 }, (_, i) =>
      varianteSujet(`entreprisesProspect/${i}`, 'prospection-fiche'),
    );
    const b = tirage.filter((x) => x === 'B').length;
    expect(b).toBeGreaterThan(150);
    expect(b).toBeLessThan(250);
  });
  it('l’objet B suit les mêmes règles que l’objet A', () => {
    expect(controlerModeleEmail({ ...BON, sujetB: 'Votre fiche {{nom}}' })).toEqual({ ok: true });
    for (const sujetB of [
      'Des leads pour vous',
      'Dès 29 € par mois',
      'Bonjour {{prenom}}',
      'x'.repeat(71),
    ])
      expect(controlerModeleEmail({ ...BON, sujetB }).ok).toBe(false);
  });
});

describe('points de départ', () => {
  it.each(Object.entries(MODELES_DE_DEPART))('%s respecte les règles de contenu', (_nom, m) => {
    expect(controlerModeleEmail({ ...m, style: BON.style })).toEqual({ ok: true });
  });
});
