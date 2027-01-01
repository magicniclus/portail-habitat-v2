import { describe, expect, it } from 'vitest';
import {
  decouperAdresse,
  euros,
  factureVersCii,
  manquesFactureElectronique,
  type DonneesFactureElectronique,
} from './factureElectronique';

// Cas validés le 01/01/2027 par le validateur officiel (EN16931 + règles françaises BR-FR, via
// l'API publique de Super PDP) : B2B, B2C, franchise, mixte, acompte, solde, avoir, débits.
const base: DonneesFactureElectronique = {
  numero: 'F-2026-0007',
  type: 'facture',
  emiseLe: new Date('2026-12-20'),
  datePrestationLe: new Date('2026-12-15'),
  echeanceLe: new Date('2027-01-19'),
  objet: 'Rénovation salle de bain',
  typeClient: 'pro',
  client: {
    nom: 'SCI Les Tilleuls & Co',
    adresse: '4 rue des Lilas',
    codePostal: '33000',
    ville: 'Bordeaux',
  },
  sirenClient: '853 322 915',
  tvaIntraClient: 'fr32853322915',
  lignes: [
    { designation: 'Dépose carrelage', quantite: 12.5, unite: 'm²', puHtCentimes: 2450, tva: 10 },
    { designation: 'Pose faïence', quantite: 1, unite: 'forfait', puHtCentimes: 85000, tva: 10 },
    { type: 'texte', designation: 'Détail', quantite: 0, unite: '', puHtCentimes: 0, tva: 20 },
  ],
  remisePct: 5,
  totaux: { htCentimes: 0, ttcCentimes: 0 },
  vendeur: {
    raisonSociale: 'DUPONT RENOVATION',
    siret: '832 414 650 00032',
    adresseSiege: '13 chemin du Pitchou, 33360 Carignan-de-Bordeaux',
    tvaIntra: 'FR12832414650',
    franchiseTva: false,
    tvaSurDebits: false,
    tauxPenalitesAnnuel: 10.5,
    conditionsPaiement: 'Paiement à 30 jours',
  },
  iban: 'FR76 3000 6000 0112 3456 7890 189',
};
const xml = (d: Partial<DonneesFactureElectronique> = {}) => factureVersCii({ ...base, ...d });
const balise = (x: string, nom: string) =>
  [...x.matchAll(new RegExp(`<ram:${nom}[^>]*>([^<]*)</ram:${nom}>`, 'g'))].map((m) => m[1]);

describe('facture électronique CII (EN16931, France)', () => {
  it('montants en euros depuis les centimes, sans flottant', () => {
    expect(euros(0)).toBe('0.00');
    expect(euros(123456)).toBe('1234.56');
    expect(euros(-5)).toBe('-0.05');
  });

  it('B2B : SIREN et adresses électroniques, totaux cohérents avec la remise par taux', () => {
    const x = xml();
    expect(balise(x, 'TypeCode')[0]).toBe('380');
    expect(x).toContain('<ram:ID schemeID="0002">832414650</ram:ID>');
    expect(x).toContain('<ram:URIID schemeID="0225">853322915</ram:URIID>');
    expect(x).toContain('<ram:ID schemeID="VA">FR32853322915</ram:ID>');
    // 12,5 × 24,50 = 306,25 ; + 850 = 1 156,25 ; remise 5 % = 57,81 ; base 1 098,44 ; TVA 10 % 109,84.
    expect(balise(x, 'LineTotalAmount')).toEqual(['306.25', '850.00', '1156.25']);
    expect(balise(x, 'AllowanceTotalAmount')).toEqual(['57.81']);
    expect(balise(x, 'TaxBasisTotalAmount')).toEqual(['1098.44']);
    expect(x).toContain('<ram:TaxTotalAmount currencyID="EUR">109.84</ram:TaxTotalAmount>');
    expect(balise(x, 'GrandTotalAmount')).toEqual(['1208.28']);
    expect(balise(x, 'DuePayableAmount')).toEqual(['1208.28']);
    expect(x).toContain('unitCode="MTK">12.5<');
    expect(x).toContain('unitCode="LS">1<');
    expect(x).toContain('<ram:IBANID>FR7630006000011234567890189</ram:IBANID>');
    expect(x).toContain('SCI Les Tilleuls &amp; Co');
    expect(balise(x, 'ID')).toContain('S1');
    expect(x).toContain('<ram:DueDateTypeCode>72</ram:DueDateTypeCode>');
    expect(x).not.toContain('Détail');
  });

  it('B2C : note BAR, email du client comme adresse, pas de SIREN client', () => {
    const x = xml({
      typeClient: 'particulier',
      client: { ...base.client, email: 'marie@example.com' },
    });
    expect(x).toContain('<ram:Content>B2C</ram:Content><ram:SubjectCode>BAR</ram:SubjectCode>');
    expect(x).toContain('<ram:URIID schemeID="EM">marie@example.com</ram:URIID>');
    expect(x).not.toContain('schemeID="0225">853322915');
    expect(x).toContain('<ram:SubjectCode>PMT</ram:SubjectCode>');
  });

  it('franchise : catégorie E, motif et SIREN comme identifiant fiscal ; débits : exigibilité 5', () => {
    const x = xml({ vendeur: { ...base.vendeur, franchiseTva: true, tvaIntra: undefined } });
    expect(x).toContain('<ram:CategoryCode>E</ram:CategoryCode>');
    expect(x).toContain('VATEX-FR-FRANCHISE');
    expect(x).toContain('<ram:ID schemeID="FC">832414650</ram:ID>');
    expect(x).toContain('<ram:TaxTotalAmount currencyID="EUR">0.00</ram:TaxTotalAmount>');
    expect(xml({ vendeur: { ...base.vendeur, tvaSurDebits: true } })).toContain(
      '<ram:DueDateTypeCode>5</ram:DueDateTypeCode>',
    );
  });

  it('acompte 386 en cadre 1, solde avec acomptes déduits, avoir 381 avec la facture d’origine', () => {
    expect(balise(xml({ type: 'acompte' }), 'TypeCode')[0]).toBe('386');
    expect(balise(xml({ type: 'acompte' }), 'ID')).toContain('S1');
    const solde = xml({ acomptesDeduits: [{ numero: 'F-2026-0008', ttcCentimes: 33000 }] });
    expect(balise(solde, 'TotalPrepaidAmount')).toEqual(['330.00']);
    expect(balise(solde, 'DuePayableAmount')).toEqual(['878.28']);
    const avoir = xml({
      type: 'avoir',
      factureOrigineNumero: 'F-2026-0007',
      factureOrigineLe: new Date('2026-12-20'),
    });
    expect(balise(avoir, 'TypeCode')[0]).toBe('381');
    expect(avoir).toContain('<ram:IssuerAssignedID>F-2026-0007</ram:IssuerAssignedID>');
    expect(avoir).toContain('<qdt:DateTimeString format="102">20261220</qdt:DateTimeString>');
  });

  it('mixte (prestation + fourniture) : cadre M1 et deux taux ; fourniture seule : B1 sans exigibilité', () => {
    const mixte = xml({
      remisePct: 0,
      lignes: [
        ...base.lignes,
        {
          designation: 'Vasque',
          quantite: 1,
          unite: 'u',
          puHtCentimes: 45990,
          tva: 20,
          nature: 'fourniture',
        },
      ],
    });
    expect(balise(mixte, 'ID')).toContain('M1');
    expect(balise(mixte, 'RateApplicablePercent')).toEqual(expect.arrayContaining(['10', '20']));
    const biens = xml({
      lignes: [
        {
          designation: 'Vasque',
          quantite: 1,
          unite: 'xyz',
          puHtCentimes: 100,
          tva: 20,
          nature: 'fourniture',
        },
      ],
    });
    expect(balise(biens, 'ID')).toContain('B1');
    expect(biens).not.toContain('DueDateTypeCode');
    expect(biens).toContain('unitCode="C62"');
  });

  it('champs facultatifs absents : ni IBAN, ni échéance, ni date de prestation, ni objet', () => {
    const x = xml({
      iban: undefined,
      echeanceLe: undefined,
      datePrestationLe: undefined,
      objet: ' ',
      vendeur: { ...base.vendeur, conditionsPaiement: undefined },
    });
    expect(x).not.toContain('PaymentMeans');
    expect(x).not.toContain('PaymentTerms');
    expect(x).not.toContain('ActualDeliverySupplyChainEvent');
    expect(x).not.toContain('AAI');
  });

  it('adresse du siège découpée ; manques listés avant l’envoi', () => {
    expect(decouperAdresse('13 chemin du Pitchou, 33360 Carignan-de-Bordeaux')).toEqual({
      ligne: '13 chemin du Pitchou',
      codePostal: '33360',
      ville: 'Carignan-de-Bordeaux',
    });
    expect(decouperAdresse('Lieu-dit sans code')).toEqual({ ligne: 'Lieu-dit sans code' });
    expect(manquesFactureElectronique(base)).toEqual([]);
    expect(
      manquesFactureElectronique({
        ...base,
        type: 'avoir',
        typeClient: 'particulier',
        lignes: [],
        vendeur: { ...base.vendeur, siret: '12', adresseSiege: 'Bordeaux', tvaIntra: '' },
      }),
    ).toEqual([
      'SIRET de votre entreprise',
      'Code postal de votre siège (Paramètres)',
      'Numéro de TVA intracommunautaire (Paramètres)',
      'Au moins une ligne chiffrée',
      'Email du client',
      'Facture d’origine de l’avoir',
    ]);
    expect(manquesFactureElectronique({ ...base, sirenClient: undefined })).toEqual([
      'SIREN du client',
    ]);
  });
  it('cas limites : texte vide, tabulation conservée, remise bornée, pays dans l’adresse, IBAN illisible', () => {
    const x = xml({
      remisePct: 150,
      iban: 'IBAN',
      typeClient: 'particulier',
      client: { nom: ' ', adresse: '1 rue\tA\nB' },
      lignes: [{ designation: '  ', quantite: 1, unite: 'h', puHtCentimes: 1000, tva: 20 }],
      vendeur: { ...base.vendeur, adresseSiege: '2 rue X, 75001 Paris, France' },
    });
    expect(x).toContain('<ram:Name>Prestation</ram:Name>');
    expect(x).toContain('<ram:Name>Client</ram:Name>');
    expect(x).toContain('1 rue\tA\nB');
    expect(x).not.toContain('PaymentMeans');
    expect(x).not.toContain('schemeID="EM"');
    expect(balise(x, 'TaxBasisTotalAmount')).toEqual(['0.00']);
    expect(x).toContain('<ram:CityName>Paris</ram:CityName>');
    expect(xml({ remisePct: -5 })).not.toContain('SpecifiedTradeAllowanceCharge');
    expect(xml({ type: 'avoir' })).not.toContain('InvoiceReferencedDocument');
    expect(xml({ type: 'avoir', factureOrigineNumero: 'F-1' })).not.toContain(
      'FormattedIssueDateTime',
    );
    expect(xml({ tvaIntraClient: undefined })).not.toContain('schemeID="VA">FR32');
  });
});
