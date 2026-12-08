import { describe, expect, it } from 'vitest';
import { verifierAuRepertoire, verifierUniteLegale } from './repertoire';

const SIRET = '48774909500021';

function resultat(
  surcharge: Record<string, unknown> = {},
  etablissement: Record<string, unknown> = {},
) {
  return {
    siren: '487749095',
    nom_complet: 'ENZO ROSSO',
    activite_principale: '43.22B',
    activite_principale_naf25: '43.22H',
    date_creation: '2005-06-01',
    etat_administratif: 'A',
    statut_diffusion: 'O',
    opposition_diffusion_commerciale: false,
    complements: { est_entrepreneur_individuel: false },
    matching_etablissements: [
      {
        siret: SIRET,
        etat_administratif: 'A',
        statut_diffusion_etablissement: 'O',
        ...etablissement,
      },
    ],
    ...surcharge,
  };
}

describe('vérification d’une entreprise au répertoire public (fermeture, opposition)', () => {
  it('entreprise ouverte, sans opposition : contactable, avec ses codes d’activité', () => {
    expect(verifierAuRepertoire({ results: [resultat()] }, SIRET)).toEqual({
      verdict: 'contactable',
      codeNaf: '43.22B',
      codeNaf25: '43.22H',
      entrepreneurIndividuel: false,
      dateCreation: '2005-06-01',
    });
  });

  it('opposition à la prospection commerciale : jamais contactée', () => {
    const r = verifierAuRepertoire(
      { results: [resultat({ opposition_diffusion_commerciale: true })] },
      SIRET,
    );
    expect(r.verdict).toBe('opposition');
  });

  it('entreprise cessée, ou établissement fermé : écartée', () => {
    expect(
      verifierAuRepertoire({ results: [resultat({ etat_administratif: 'C' })] }, SIRET).verdict,
    ).toBe('fermee');
    expect(
      verifierAuRepertoire({ results: [resultat({}, { etat_administratif: 'F' })] }, SIRET).verdict,
    ).toBe('fermee');
  });

  it('diffusion partielle (entreprise ou établissement) : écartée', () => {
    expect(
      verifierAuRepertoire({ results: [resultat({ statut_diffusion: 'P' })] }, SIRET).verdict,
    ).toBe('diffusion_partielle');
    expect(
      verifierAuRepertoire(
        { results: [resultat({}, { statut_diffusion_etablissement: 'P' })] },
        SIRET,
      ).verdict,
    ).toBe('diffusion_partielle');
  });

  it('la fermeture prime sur l’opposition, l’opposition sur la diffusion partielle', () => {
    expect(
      verifierAuRepertoire(
        {
          results: [resultat({ etat_administratif: 'C', opposition_diffusion_commerciale: true })],
        },
        SIRET,
      ).verdict,
    ).toBe('fermee');
    expect(
      verifierAuRepertoire(
        { results: [resultat({ statut_diffusion: 'P', opposition_diffusion_commerciale: true })] },
        SIRET,
      ).verdict,
    ).toBe('opposition');
  });

  it('opposition inconnue (entreprise absente du registre national) : à valider, pas contactable', () => {
    expect(
      verifierAuRepertoire(
        { results: [resultat({ opposition_diffusion_commerciale: null })] },
        SIRET,
      ).verdict,
    ).toBe('opposition_inconnue');
  });

  it('SIRET absent de la réponse, autre entreprise ou réponse illisible : introuvable', () => {
    expect(verifierAuRepertoire({ results: [] }, SIRET).verdict).toBe('introuvable');
    expect(
      verifierAuRepertoire({ results: [resultat({ siren: '552100554' })] }, SIRET).verdict,
    ).toBe('introuvable');
    expect(verifierAuRepertoire('erreur', SIRET).verdict).toBe('introuvable');
    expect(
      verifierAuRepertoire({ results: [resultat({ matching_etablissements: [] })] }, SIRET).verdict,
    ).toBe('introuvable');
  });

  it('entrepreneur individuel signalé', () => {
    const r = verifierAuRepertoire(
      { results: [resultat({ complements: { est_entrepreneur_individuel: true } })] },
      SIRET,
    );
    expect(r.entrepreneurIndividuel).toBe(true);
  });
});

describe('lecture d’un résultat de recherche en liste', () => {
  it('même verdict à la maille de l’entreprise, sans liste d’établissements', () => {
    const { matching_etablissements: _, ...sansEtablissements } = resultat({
      opposition_diffusion_commerciale: true,
    });
    expect(verifierUniteLegale(sansEtablissements)).toMatchObject({
      siren: '487749095',
      verdict: 'opposition',
      codeNaf: '43.22B',
    });
    expect(verifierUniteLegale(resultat())?.verdict).toBe('contactable');
    expect(verifierUniteLegale(resultat({ etat_administratif: 'C' }))?.verdict).toBe('fermee');
    expect(verifierUniteLegale({ nom: 'sans siren' })).toBeNull();
  });
});
