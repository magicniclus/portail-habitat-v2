import { describe, expect, it } from 'vitest';
import { rendreEmail } from './index';

const PIED = {
  preferences: 'https://x.fr/p',
  desabonnement: 'https://x.fr/d',
  aide: 'https://x.fr/a',
  editeur: 'Éditeur SAS',
};
const DONNEES = {
  nom: 'Bertrand Rénovation',
  metier: 'plombier',
  ville: 'Bordeaux',
  lien: 'https://portailtravaux.fr/entreprises/bertrand',
  sourceAdeme: true,
};
const SURCHARGE = {
  sujet: 'La fiche de {{nom}}',
  preheader: 'Un {{metier}} à {{ville}}',
  style: { accent: '#7a1fa2', bouton: '#7a1fa2' },
  blocs: [
    { type: 'titre', texte: 'Bonjour {{nom}}' },
    { type: 'image', url: 'https://portailtravaux.fr/a.png', alt: 'Aperçu' },
    { type: 'bouton', texte: 'Voir ma fiche', url: '{{lien}}' },
  ],
} as const;

describe('email de prospection modifié dans l’admin', () => {
  it('remplit les variables, applique les couleurs et garde la mention d’origine', async () => {
    const r = await rendreEmail('prospection-fiche', DONNEES, {
      pied: PIED,
      surcharge: SURCHARGE as never,
    });
    expect(r.sujet).toBe('La fiche de Bertrand Rénovation');
    expect(r.html).toContain('Bonjour Bertrand Rénovation');
    expect(r.html).toContain('https://portailtravaux.fr/entreprises/bertrand');
    expect(r.html).toContain('#7a1fa2');
    expect(r.html).toContain('https://portailtravaux.fr/a.png');
    expect(r.html).toContain('Pourquoi ce message');
    expect(r.html).toContain('Se désabonner');
  });
  it('sans modification : le modèle du code', async () => {
    const r = await rendreEmail('prospection-fiche', DONNEES, { pied: PIED });
    expect(r.html).not.toContain('#7a1fa2');
  });
});

describe('essai envoyé à l’équipe', () => {
  it('rend le contenu édité avec ses couleurs, préfixe l’objet, garde l’origine', async () => {
    const r = await rendreEmail(
      'prospection-essai',
      { ...DONNEES, contenu: SURCHARGE },
      { pied: PIED },
    );
    expect(r.sujet).toBe('[Essai] La fiche de Bertrand Rénovation');
    expect(r.html).toContain('Bonjour Bertrand Rénovation');
    expect(r.html).toContain('#7a1fa2');
    expect(r.html).toContain('Pourquoi ce message');
  });
});
