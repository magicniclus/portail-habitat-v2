import { describe, expect, it } from 'vitest';
import { fusionnerSources } from './fusion';
import type { EntrepriseRge } from './rge';
import type { EntrepriseSirene } from './sirene';

const SIRET = '73282932000074';
const sirene = (s: Partial<EntrepriseSirene> = {}): EntrepriseSirene => ({
  siret: SIRET,
  siren: SIRET.slice(0, 9),
  nom: 'DUPONT PLOMBERIE',
  adresse: '4 RUE DES LILAS',
  codePostal: '33000',
  commune: 'BORDEAUX',
  departement: '33',
  geo: { latitude: 44.84, longitude: -0.58 },
  metiers: ['plombier'],
  metierPrincipal: 'plombier',
  sources: ['sirene'],
  codeNaf: '43.22A',
  codeNaf25: '43.22G',
  entrepreneurIndividuel: false,
  contact: 'sans_email',
  ...s,
});
const rge = (s: Partial<EntrepriseRge> = {}): EntrepriseRge => ({
  siret: SIRET,
  siren: SIRET.slice(0, 9),
  nom: 'Dupont Plomberie Chauffage',
  adresse: '4 r des lilas',
  codePostal: '33000',
  commune: 'BORDEAUX',
  departement: '33',
  geo: { latitude: 44.8401, longitude: -0.5801 },
  telephone: '+33556000000',
  email: 'contact@dupont.fr',
  siteWeb: 'https://www.dupont.fr',
  metiers: ['chauffagiste', 'clim'],
  metierPrincipal: 'chauffagiste',
  sources: ['rge'],
  rge: {
    domaines: ['Pompe à chaleur : chauffage'],
    organismes: ['qualibat'],
    valideJusquau: '2027-06-30',
  },
  contact: 'a_verifier',
  ...s,
});

describe('fusion des sources par SIRET', () => {
  it('email relevé sur le site : pris seulement si aucune liste n’en donne, et à vérifier', () => {
    const site = { email: 'contact@dupont-plomberie.fr', site: 'https://dupont-plomberie.fr' };
    expect(fusionnerSources(sirene(), undefined, site)).toMatchObject({
      email: 'contact@dupont-plomberie.fr',
      siteWeb: 'https://dupont-plomberie.fr',
      sources: ['sirene', 'site'],
      contact: 'a_verifier',
    });
    expect(fusionnerSources(sirene(), rge(), site)).toMatchObject({
      email: 'contact@dupont.fr',
      sources: ['sirene', 'rge'],
    });
    expect(fusionnerSources(sirene(), undefined, { site: 'https://x.fr' })).toEqual(sirene());
    expect(
      fusionnerSources(sirene(), undefined, {
        email: 'contact@diag33.fr',
        telephone: '+33556000001',
        source: 'diagnostiqueurs',
      }),
    ).toMatchObject({
      email: 'contact@diag33.fr',
      telephone: '+33556000001',
      sources: ['sirene', 'diagnostiqueurs'],
      contact: 'a_verifier',
    });
  });

  it('Sirene seul : fiche sans contact', () => {
    expect(fusionnerSources(sirene(), undefined)).toEqual(sirene());
  });

  it('Sirene + RGE : identité officielle de Sirene, contacts et qualifications du RGE', () => {
    const e = fusionnerSources(sirene(), rge())!;
    expect(e).toMatchObject({
      nom: 'DUPONT PLOMBERIE',
      adresse: '4 RUE DES LILAS',
      geo: { latitude: 44.84, longitude: -0.58 },
      email: 'contact@dupont.fr',
      telephone: '+33556000000',
      siteWeb: 'https://www.dupont.fr',
      codeNaf: '43.22A',
      sources: ['sirene', 'rge'],
      contact: 'a_verifier',
    });
    expect(e.rge?.organismes).toEqual(['qualibat']);
  });

  it('métiers : ceux du RGE d’abord (plus précis), puis celui du code d’activité', () => {
    const e = fusionnerSources(sirene(), rge())!;
    expect(e.metierPrincipal).toBe('chauffagiste');
    expect(e.metiers).toEqual(['chauffagiste', 'clim', 'plombier']);
  });

  it('position absente de Sirene : celle du RGE', () => {
    const { geo: _, ...sansGeo } = sirene();
    expect(fusionnerSources(sansGeo, rge())!.geo).toEqual({
      latitude: 44.8401,
      longitude: -0.5801,
    });
  });

  it('RGE sans téléphone, email ni site, et sans position des deux côtés : rien d’inventé', () => {
    const { telephone: _t, email: _e, siteWeb: _s, geo: _g, ...rgeNu } = rge();
    const { geo: _g2, ...sireneSansGeo } = sirene();
    const e = fusionnerSources(sireneSansGeo, rgeNu)!;
    expect(e).not.toHaveProperty('telephone');
    expect(e).not.toHaveProperty('email');
    expect(e).not.toHaveProperty('siteWeb');
    expect(e).not.toHaveProperty('geo');
    expect(e.sources).toEqual(['sirene', 'rge']);
  });

  it('RGE sans email ou à email partagé : l’état du contact est conservé', () => {
    expect(fusionnerSources(sirene(), rge({ contact: 'email_partage' }))!.contact).toBe(
      'email_partage',
    );
  });

  it('RGE absent de Sirene (fermée, diffusion partielle, inconnue) : pas de fiche', () => {
    expect(fusionnerSources(undefined, rge())).toBeNull();
  });
});
