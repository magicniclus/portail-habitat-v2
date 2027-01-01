import { estLigneChiffree, natureLigne, totalLigne, type LigneDevis, type TauxTva } from './calcul';

/**
 * Facture électronique (D62, 01/01/2027) : XML CII au profil EN16931, avec les règles françaises
 * (XP Z12-012) — SIREN (schéma 0002), adresse électronique de facturation (schéma 0225), note
 * B2C pour un particulier, cadre de facturation. C'est ce fichier qui part par la plateforme
 * agréée ; le PDF Factur-X l'embarque. Montants en centimes, convertis en euros à l'écriture.
 */

export interface DonneesFactureElectronique {
  numero: string;
  type: 'facture' | 'acompte' | 'avoir';
  emiseLe: Date;
  datePrestationLe?: Date | undefined;
  echeanceLe?: Date | undefined;
  objet: string;
  typeClient: 'particulier' | 'pro';
  client: {
    nom: string;
    adresse: string;
    complement?: string | undefined;
    codePostal?: string | undefined;
    ville?: string | undefined;
    pays?: string | undefined;
    email?: string | undefined;
  };
  sirenClient?: string | undefined;
  tvaIntraClient?: string | undefined;
  lignes: readonly LigneDevis[];
  remisePct: number;
  totaux: { htCentimes: number; ttcCentimes: number };
  acomptesDeduits?: readonly { numero: string; ttcCentimes: number }[] | undefined;
  /** Avoir : numéro et date d'émission de la facture corrigée (BT-25, BT-26). */
  factureOrigineNumero?: string | undefined;
  factureOrigineLe?: Date | undefined;
  vendeur: {
    raisonSociale: string;
    siret: string;
    adresseSiege: string;
    tvaIntra?: string | undefined;
    franchiseTva: boolean;
    tvaSurDebits: boolean;
    tauxPenalitesAnnuel: number;
    conditionsPaiement?: string | undefined;
  };
  /** IBAN en clair (déchiffré côté serveur), pour le moyen de paiement « virement ». */
  iban?: string | undefined;
}

const TYPES = { facture: '380', acompte: '386', avoir: '381' } as const;
/** Unités de la recommandation 20 de l'ONU/CEFACT. */
const UNITES: Record<string, string> = {
  u: 'C62',
  forfait: 'LS',
  h: 'HUR',
  jour: 'DAY',
  m: 'MTR',
  ml: 'MTR',
  'm²': 'MTK',
  'm³': 'MTQ',
  kg: 'KGM',
  t: 'TNE',
  l: 'LTR',
  lot: 'LO',
  'ens.': 'SET',
};
const FRANCHISE = 'TVA non applicable, art. 293 B du CGI';

const echapper = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    // Caractères de contrôle interdits en XML 1.0 (sauf tabulation et retours à la ligne).
    .split('')
    .filter((c) => {
      const n = c.charCodeAt(0);
      return n >= 32 || n === 9 || n === 10 || n === 13;
    })
    .join('');
/** Centimes → « 1234.50 » (jamais de flottant : division entière). */
export const euros = (c: number) => {
  const signe = c < 0 ? '-' : '';
  const a = Math.abs(Math.round(c));
  return `${signe}${Math.floor(a / 100)}.${String(a % 100).padStart(2, '0')}`;
};
const quantite = (q: number) => String(Math.round(q * 10_000) / 10_000);
const taux = (t: number) => String(t);
const date = (d: Date) =>
  `<udt:DateTimeString format="102">${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}</udt:DateTimeString>`;
const chiffres = (s: string | undefined) => (s ?? '').replace(/\D/g, '');
const sirenDe = (s: string | undefined) => chiffres(s).slice(0, 9);
const el = (nom: string, contenu: string | undefined, attrs = '') =>
  contenu === undefined || contenu === '' ? '' : `<ram:${nom}${attrs}>${contenu}</ram:${nom}>`;

/** « 13 chemin du Pitchou, 33360 Carignan-de-Bordeaux » → rue, code postal, ville. */
export function decouperAdresse(a: string): { ligne: string; codePostal?: string; ville?: string } {
  const m = /^(.*?)[,\s]+(\d{5})\s+([^,]+?)\s*(?:,\s*France)?$/i.exec(a.trim());
  if (!m) return { ligne: a.trim() };
  return { ligne: m[1]!.trim().replace(/,$/, ''), codePostal: m[2]!, ville: m[3]!.trim() };
}

const adresseXml = (a: {
  ligne: string;
  complement?: string | undefined;
  codePostal?: string | undefined;
  ville?: string | undefined;
}) =>
  `<ram:PostalTradeAddress>${el('PostcodeCode', a.codePostal && echapper(a.codePostal))}${el('LineOne', echapper(a.ligne))}${el('LineTwo', a.complement && echapper(a.complement))}${el('CityName', a.ville && echapper(a.ville))}<ram:CountryID>FR</ram:CountryID></ram:PostalTradeAddress>`;

interface Categorie {
  code: 'S' | 'E';
  taux: TauxTva | 0;
}
const categorie = (franchise: boolean, t: TauxTva): Categorie =>
  franchise ? { code: 'E', taux: 0 } : { code: 'S', taux: t };
const categorieXml = (c: Categorie) =>
  `<ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>${c.code}</ram:CategoryCode><ram:RateApplicablePercent>${taux(c.taux)}</ram:RateApplicablePercent>`;

/**
 * Ventilation par catégorie de TVA, identique à `calculerTotaux` : base par taux = lignes du taux
 * moins la remise globale arrondie, TVA arrondie sur la base (BR-CO-17 : base × taux).
 */
export function ventilation(
  d: Pick<DonneesFactureElectronique, 'lignes' | 'remisePct'> & {
    vendeur: Pick<DonneesFactureElectronique['vendeur'], 'franchiseTva'>;
  },
) {
  const coef = 1 - Math.min(100, Math.max(0, d.remisePct)) / 100;
  const parCle = new Map<string, { c: Categorie; lignes: number }>();
  for (const l of d.lignes) {
    if (!estLigneChiffree(l)) continue;
    const c = categorie(d.vendeur.franchiseTva, l.tva);
    const cle = `${c.code}${c.taux}`;
    const v = parCle.get(cle) ?? { c, lignes: 0 };
    v.lignes += totalLigne(l);
    parCle.set(cle, v);
  }
  return [...parCle.values()].map(({ c, lignes }) => {
    const base = Math.round(lignes * coef);
    return { c, lignes, remise: lignes - base, base, tva: Math.round((base * c.taux) / 100) };
  });
}

/**
 * Cadre de facturation (BT-23, XP Z12-012) : B1 biens, S1 services, M1 mixte. Les cadres « 2 »
 * désignent une facture déjà payée : jamais le cas ici (une facture d'acompte se paie après).
 */
function cadre(d: DonneesFactureElectronique): string {
  const natures = new Set(d.lignes.filter(estLigneChiffree).map((l) => natureLigne(l)));
  return `${natures.size > 1 ? 'M' : natures.has('fourniture') ? 'B' : 'S'}1`;
}

/** Facture → XML CII EN16931 (France). Ne lève jamais : les manques sont vérifiés avant. */
export function factureVersCii(d: DonneesFactureElectronique): string {
  const v = d.vendeur;
  const sirenVendeur = sirenDe(v.siret);
  const pro = d.typeClient === 'pro';
  const sirenClient = pro ? sirenDe(d.sirenClient) : '';
  const cats = ventilation(d);
  const lignesChiffrees = d.lignes.filter(estLigneChiffree);
  const totalLignes = lignesChiffrees.reduce((s, l) => s + totalLigne(l), 0);
  const remise = cats.reduce((s, c) => s + c.remise, 0);
  const ht = cats.reduce((s, c) => s + c.base, 0);
  const tva = cats.reduce((s, c) => s + c.tva, 0);
  const ttc = ht + tva;
  const acomptes = (d.acomptesDeduits ?? []).reduce((s, a) => s + a.ttcCentimes, 0);
  const siege = decouperAdresse(v.adresseSiege);
  const exigibilite = v.tvaSurDebits ? '5' : cadre(d).startsWith('B') ? undefined : '72';

  const notes = [
    ...(pro ? [] : [['BAR', 'B2C']]),
    ...(v.franchiseTva ? [['TXD', FRANCHISE]] : []),
    [
      'PMD',
      `En cas de retard de paiement, pénalités au taux annuel de ${v.tauxPenalitesAnnuel} %.`,
    ],
    [
      'PMT',
      pro
        ? 'Indemnité forfaitaire pour frais de recouvrement en cas de retard : 40 €.'
        : 'Indemnité forfaitaire pour frais de recouvrement : due par les seuls professionnels.',
    ],
    ['AAB', 'Pas d’escompte pour paiement anticipé.'],
    ...(d.objet.trim() ? [['AAI', d.objet.trim()]] : []),
  ] as const;

  const lignesXml = lignesChiffrees
    .map((l, i) => {
      const c = categorie(v.franchiseTva, l.tva);
      return (
        `<ram:IncludedSupplyChainTradeLineItem>` +
        `<ram:AssociatedDocumentLineDocument><ram:LineID>${i + 1}</ram:LineID></ram:AssociatedDocumentLineDocument>` +
        `<ram:SpecifiedTradeProduct><ram:Name>${echapper(l.designation.trim() || 'Prestation')}</ram:Name></ram:SpecifiedTradeProduct>` +
        `<ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>${euros(l.puHtCentimes)}</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>` +
        `<ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="${UNITES[l.unite] ?? 'C62'}">${quantite(l.quantite)}</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>` +
        `<ram:SpecifiedLineTradeSettlement><ram:ApplicableTradeTax>${categorieXml(c)}</ram:ApplicableTradeTax>` +
        `<ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>${euros(totalLigne(l))}</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation>` +
        `</ram:SpecifiedLineTradeSettlement></ram:IncludedSupplyChainTradeLineItem>`
      );
    })
    .join('');

  const vendeurXml =
    `<ram:SellerTradeParty><ram:Name>${echapper(v.raisonSociale)}</ram:Name>` +
    `<ram:SpecifiedLegalOrganization><ram:ID schemeID="0002">${sirenVendeur}</ram:ID></ram:SpecifiedLegalOrganization>` +
    adresseXml(siege) +
    `<ram:URIUniversalCommunication><ram:URIID schemeID="0225">${sirenVendeur}</ram:URIID></ram:URIUniversalCommunication>` +
    (v.tvaIntra?.trim()
      ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${echapper(v.tvaIntra.replace(/\s/g, '').toUpperCase())}</ram:ID></ram:SpecifiedTaxRegistration>`
      : '') +
    // Franchise sans numéro de TVA : identifiant fiscal (BT-32) exigé par BR-E-02, le SIREN.
    (v.franchiseTva && !v.tvaIntra?.trim()
      ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="FC">${sirenVendeur}</ram:ID></ram:SpecifiedTaxRegistration>`
      : '') +
    `</ram:SellerTradeParty>`;

  const acheteurXml =
    `<ram:BuyerTradeParty><ram:Name>${echapper(d.client.nom.trim() || 'Client')}</ram:Name>` +
    (sirenClient
      ? `<ram:SpecifiedLegalOrganization><ram:ID schemeID="0002">${sirenClient}</ram:ID></ram:SpecifiedLegalOrganization>`
      : '') +
    adresseXml({
      ligne: d.client.adresse,
      complement: d.client.complement,
      codePostal: d.client.codePostal,
      ville: d.client.ville,
    }) +
    // Adresse électronique de l'acheteur (BT-49, obligatoire en France) : SIREN d'un pro,
    // email d'un particulier.
    (sirenClient
      ? `<ram:URIUniversalCommunication><ram:URIID schemeID="0225">${sirenClient}</ram:URIID></ram:URIUniversalCommunication>`
      : d.client.email?.trim()
        ? `<ram:URIUniversalCommunication><ram:URIID schemeID="EM">${echapper(d.client.email.trim())}</ram:URIID></ram:URIUniversalCommunication>`
        : '') +
    (pro && d.tvaIntraClient?.trim()
      ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${echapper(d.tvaIntraClient.replace(/\s/g, '').toUpperCase())}</ram:ID></ram:SpecifiedTaxRegistration>`
      : '') +
    `</ram:BuyerTradeParty>`;

  const taxesXml = cats
    .map(
      ({ c, base, tva: montant }) =>
        `<ram:ApplicableTradeTax><ram:CalculatedAmount>${euros(montant)}</ram:CalculatedAmount><ram:TypeCode>VAT</ram:TypeCode>` +
        (c.code === 'E' ? `<ram:ExemptionReason>${FRANCHISE}</ram:ExemptionReason>` : '') +
        `<ram:BasisAmount>${euros(base)}</ram:BasisAmount><ram:CategoryCode>${c.code}</ram:CategoryCode>` +
        (c.code === 'E'
          ? `<ram:ExemptionReasonCode>VATEX-FR-FRANCHISE</ram:ExemptionReasonCode>`
          : '') +
        (exigibilite ? `<ram:DueDateTypeCode>${exigibilite}</ram:DueDateTypeCode>` : '') +
        `<ram:RateApplicablePercent>${taux(c.taux)}</ram:RateApplicablePercent></ram:ApplicableTradeTax>`,
    )
    .join('');

  const remisesXml = cats
    .filter((c) => c.remise > 0)
    .map(
      ({ c, remise: r }) =>
        `<ram:SpecifiedTradeAllowanceCharge><ram:ChargeIndicator><udt:Indicator>false</udt:Indicator></ram:ChargeIndicator>` +
        `<ram:ActualAmount>${euros(r)}</ram:ActualAmount><ram:Reason>Remise</ram:Reason>` +
        `<ram:CategoryTradeTax>${categorieXml(c)}</ram:CategoryTradeTax></ram:SpecifiedTradeAllowanceCharge>`,
    )
    .join('');

  const iban = chiffres(d.iban) && d.iban ? d.iban.replace(/\s/g, '').toUpperCase() : '';
  const termes =
    d.echeanceLe || v.conditionsPaiement?.trim()
      ? `<ram:SpecifiedTradePaymentTerms>${el('Description', v.conditionsPaiement?.trim() && echapper(v.conditionsPaiement.trim()))}${d.echeanceLe ? `<ram:DueDateDateTime>${date(d.echeanceLe)}</ram:DueDateDateTime>` : ''}</ram:SpecifiedTradePaymentTerms>`
      : '';

  return (
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">` +
    `<rsm:ExchangedDocumentContext>` +
    `<ram:BusinessProcessSpecifiedDocumentContextParameter><ram:ID>${cadre(d)}</ram:ID></ram:BusinessProcessSpecifiedDocumentContextParameter>` +
    `<ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>urn:cen.eu:en16931:2017</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter>` +
    `</rsm:ExchangedDocumentContext>` +
    `<rsm:ExchangedDocument><ram:ID>${echapper(d.numero)}</ram:ID><ram:TypeCode>${TYPES[d.type]}</ram:TypeCode>` +
    `<ram:IssueDateTime>${date(d.emiseLe)}</ram:IssueDateTime>` +
    notes
      .map(
        ([code, texte]) =>
          `<ram:IncludedNote><ram:Content>${echapper(texte)}</ram:Content><ram:SubjectCode>${code}</ram:SubjectCode></ram:IncludedNote>`,
      )
      .join('') +
    `</rsm:ExchangedDocument>` +
    `<rsm:SupplyChainTradeTransaction>` +
    lignesXml +
    `<ram:ApplicableHeaderTradeAgreement>${vendeurXml}${acheteurXml}</ram:ApplicableHeaderTradeAgreement>` +
    `<ram:ApplicableHeaderTradeDelivery>${d.datePrestationLe ? `<ram:ActualDeliverySupplyChainEvent><ram:OccurrenceDateTime>${date(d.datePrestationLe)}</ram:OccurrenceDateTime></ram:ActualDeliverySupplyChainEvent>` : ''}</ram:ApplicableHeaderTradeDelivery>` +
    `<ram:ApplicableHeaderTradeSettlement><ram:InvoiceCurrencyCode>EUR</ram:InvoiceCurrencyCode>` +
    (iban
      ? `<ram:SpecifiedTradeSettlementPaymentMeans><ram:TypeCode>58</ram:TypeCode><ram:PayeePartyCreditorFinancialAccount><ram:IBANID>${echapper(iban)}</ram:IBANID></ram:PayeePartyCreditorFinancialAccount></ram:SpecifiedTradeSettlementPaymentMeans>`
      : '') +
    taxesXml +
    remisesXml +
    termes +
    `<ram:SpecifiedTradeSettlementHeaderMonetarySummation>` +
    `<ram:LineTotalAmount>${euros(totalLignes)}</ram:LineTotalAmount>` +
    `<ram:ChargeTotalAmount>0.00</ram:ChargeTotalAmount>` +
    `<ram:AllowanceTotalAmount>${euros(remise)}</ram:AllowanceTotalAmount>` +
    `<ram:TaxBasisTotalAmount>${euros(ht)}</ram:TaxBasisTotalAmount>` +
    `<ram:TaxTotalAmount currencyID="EUR">${euros(tva)}</ram:TaxTotalAmount>` +
    `<ram:GrandTotalAmount>${euros(ttc)}</ram:GrandTotalAmount>` +
    `<ram:TotalPrepaidAmount>${euros(acomptes)}</ram:TotalPrepaidAmount>` +
    `<ram:DuePayableAmount>${euros(ttc - acomptes)}</ram:DuePayableAmount>` +
    `</ram:SpecifiedTradeSettlementHeaderMonetarySummation>` +
    (d.type === 'avoir' && d.factureOrigineNumero
      ? `<ram:InvoiceReferencedDocument><ram:IssuerAssignedID>${echapper(d.factureOrigineNumero)}</ram:IssuerAssignedID>${d.factureOrigineLe ? `<ram:FormattedIssueDateTime>${date(d.factureOrigineLe).replace(/udt:/g, 'qdt:')}</ram:FormattedIssueDateTime>` : ''}</ram:InvoiceReferencedDocument>`
      : '') +
    `</ram:ApplicableHeaderTradeSettlement></rsm:SupplyChainTradeTransaction></rsm:CrossIndustryInvoice>`
  );
}

/**
 * Ce qui empêche d'émettre la facture au format électronique (en plus des mentions) : SIREN du
 * vendeur, numéro de TVA si la TVA est facturée, SIREN du client pro, numéro émis.
 */
export function manquesFactureElectronique(d: DonneesFactureElectronique): string[] {
  const m: string[] = [];
  if (sirenDe(d.vendeur.siret).length !== 9) m.push('SIRET de votre entreprise');
  if (!decouperAdresse(d.vendeur.adresseSiege).codePostal)
    m.push('Code postal de votre siège (Paramètres)');
  if (!d.vendeur.franchiseTva && !d.vendeur.tvaIntra?.trim())
    m.push('Numéro de TVA intracommunautaire (Paramètres)');
  if (d.typeClient === 'pro' && sirenDe(d.sirenClient).length !== 9) m.push('SIREN du client');
  if (!d.lignes.some(estLigneChiffree)) m.push('Au moins une ligne chiffrée');
  if (d.typeClient === 'particulier' && !d.client.email?.trim()) m.push('Email du client');
  if (d.type === 'avoir' && !(d.factureOrigineNumero && d.factureOrigineLe))
    m.push('Facture d’origine de l’avoir');
  return m;
}
