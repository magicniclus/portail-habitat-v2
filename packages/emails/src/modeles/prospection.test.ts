import { describe, expect, it } from 'vitest';
import { modelesProspection } from './prospection';

const base = {
  nom: 'Bertrand Rénovation',
  metier: 'plombier',
  ville: 'Bordeaux',
  lien: 'https://portailtravaux.fr/entreprises/bertrand-renovation-bordeaux-55210055400013',
};
const projet = {
  titre: 'Rénovation d’une salle de bain',
  lieu: 'Bordeaux (33)',
  budget: 'De 8 000 € à 12 000 €',
  delai: 'Sous 1 mois',
};
const avecProjet = { ...base, projet, lienProjet: 'https://portailtravaux.fr/pro/projets/1750' };
const texte = (blocs: unknown) => JSON.stringify(blocs);

describe('emails de prospection', () => {
  it.each(Object.entries(modelesProspection))('%s : objet de moins de 60 caractères', (_, m) => {
    expect(m.sujet(base).length).toBeLessThan(60);
    expect(m.sujet(avecProjet).length).toBeLessThan(60);
    expect(
      m.sujet({ ...avecProjet, projet: { ...projet, lieu: 'Saint-Rémy-lès-Chevreuse (78)' } })
        .length,
    ).toBeLessThan(60);
  });

  it('avec les demandes de la semaine : objet et texte donnent le vrai chiffre du département', () => {
    const d = { ...base, demandesSemaine: 47, departement: '33' };
    const m = modelesProspection['prospection-fiche'];
    expect(m.sujet(d)).toBe('47 demandes de travaux ces 7 derniers jours dans le 33');
    expect(texte(m.blocs(d))).toContain('47 demandes de travaux ces 7 derniers jours dans le 33');
    expect(texte(modelesProspection['prospection-relance-1'].blocs(d))).toContain('47 demandes');
    // Sans chiffre : rien d'inventé.
    expect(texte(m.blocs(base))).not.toContain('demandes de travaux ces 7');
  });

  it('avec un vrai projet : le projet passe en premier, gratuit et sans commission', () => {
    const m = modelesProspection['prospection-fiche'];
    const t = texte(m.blocs(avecProjet));
    expect(m.sujet(avecProjet)).toContain('Bordeaux (33)');
    expect(t).toContain('Rénovation d’une salle de bain');
    expect(t).toContain('De 8 000 € à 12 000 €');
    expect(t).toContain('https://portailtravaux.fr/pro/projets/1750');
    // Présenter sa fiche est gratuit, 0 % de commission (10/12/2026) : plus jamais « 5 % ».
    expect(t).toContain('Vous proposer pour ce chantier est gratuit');
    expect(t).not.toMatch(/\b5 %/);
    // La fiche et l'origine de l'adresse restent dites.
    expect(t).toContain(base.lien);
    expect(t).toContain('Pourquoi ce message');
  });

  it('sans projet : aucun projet évoqué, et aucun mot réservé à l’après-inscription', () => {
    for (const m of Object.values(modelesProspection)) {
      const t = texte(m.blocs(base));
      expect(t).not.toMatch(/projet à chiffrer|5 %/);
      expect(t).not.toMatch(/(?<!dés)abonnement/i);
    }
  });

  it('avec ou sans projet : jamais le mot « abonnement » avant l’inscription (PAIEMENTS §1)', () => {
    for (const m of Object.values(modelesProspection))
      expect(texte(m.blocs(avecProjet))).not.toMatch(/(?<!dés)abonnement/i);
  });
});
