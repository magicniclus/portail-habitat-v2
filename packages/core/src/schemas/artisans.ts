import { CADRAGES_BANNIERE } from '../annuaire/bannieres';
import { ROLES_MEMBRE } from '../equipe/permissions';
import { FORMULES } from '../paiements/droits';
import { z } from '../zod';
import {
  adresse,
  centimesPositifs,
  email,
  geo,
  geohash,
  horodatage,
  id,
  meta,
  moisIso,
  pourcent,
  ratio,
  schemaVersion,
  siren,
  siret,
  telephoneE164,
} from './commun';

export const LABELS = [
  'decennale',
  'rc_pro',
  'rge',
  'qualibat',
  'local',
  'rapide',
  'recommande',
  'photos',
  'devis48',
] as const;

/** `artisans/{id}.droits` (PAIEMENTS §5) : écrit uniquement par le webhook Stripe. */
export const droitsArtisan = z.object({
  formule: z.enum(FORMULES),
  ficheMiseEnAvant: z.boolean(),
  badgeRecommande: z.boolean(),
  photosIllimitees: z.boolean(),
  coordonneesVisibles: z.boolean(),
  statsDetaillees: z.boolean(),
  sitePro: z.boolean(),
  iaSite: z.enum(['essai', 'complet']),
  iaMultiplicateur: z.union([z.literal(1), z.literal(2)]),
  remiseAppelsOffres: z.union([z.literal(0), z.literal(0.15)]),
  avanceAppelsOffresH: z.union([z.literal(0), z.literal(12)]),
  supportPrioritaire: z.boolean(),
  optionBlog: z.boolean().default(false),
  statut: z.enum(['actif', 'grace', 'resilie_fin_periode']),
  finPeriode: horodatage.optional(),
  majLe: horodatage,
});

/** Landing d'origine (LANDINGS §1) : écrite à la création du compte, jamais modifiée. */
export const SOURCES_ACQUISITION = [
  'trouver-chantier',
  'site-internet-artisan',
  'logiciel-devis-facture',
  'pro',
  /** Landing des projets à chiffrer (D95). */
  'projets',
] as const;
export type SourceAcquisition = (typeof SOURCES_ACQUISITION)[number];
const utm = z
  .string()
  .trim()
  .max(100)
  .regex(/^[\w.\-+ ]*$/u, 'Paramètre de campagne invalide')
  .optional();
/** Ce que le formulaire d'une landing transmet (source + paramètres de campagne, sans donnée personnelle). */
export const entreeAcquisition = z.strictObject({
  source: z.enum(SOURCES_ACQUISITION),
  utm_source: utm,
  utm_medium: utm,
  utm_campaign: utm,
});
export const acquisitionArtisan = z.object({
  source: z.enum(SOURCES_ACQUISITION),
  utm_source: z.string().max(100).optional(),
  utm_medium: z.string().max(100).optional(),
  utm_campaign: z.string().max(100).optional(),
  landingAt: horodatage,
});

const assurance = z.object({
  assureur: z.string(),
  numeroPolice: z.string(),
  debut: horodatage,
  fin: horodatage,
  activitesCouvertes: z.array(z.string()),
  docId: id,
});

/** Rayon de transmission des demandes : 10 à 100 km (DECISIONS D31c, CGV Pro §1 bis). */
export const rayonKm = z.number().int().min(10).max(100);

/** `artisans/{artisanId}` : entreprise, privée (membres et admins). */
export const artisan = z
  .object({
    ...meta,
    raisonSociale: z.string().min(1),
    nomCommercial: z.string().min(1).max(120),
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    siren,
    siret,
    formeJuridique: z.string().optional(),
    tvaIntra: z.string().optional(),
    codeNaf: z.string().optional(),
    dateCreationEntreprise: horodatage.optional(),
    // Rue facultative : l'artisan peut n'indiquer que sa ville et son code postal (Ma fiche).
    adresseSiege: adresse.extend({ ligne1: z.string().min(1).optional() }),
    telephonePublic: telephoneE164.optional(),
    emailContact: email.optional(),
    siteWeb: z.url().optional(),
    metiers: z.array(id).min(1),
    metierPrincipal: id,
    intentions: z.array(id).default([]),
    tags: z.array(z.string().max(40)).max(30).default([]),
    pitch: z.string().max(280).default(''),
    /** Accroche et présentation écrites à l'inscription, pas encore retouchées (D105). */
    presentationAuto: z.boolean().optional(),
    description: z.string().max(3000).default(''),
    logoUrl: z.string().optional(),
    /** Bannières de la fiche (1600 × 500), URL Storage publiques : 5 avec la visibilité payante, 1 sinon. */
    bannieres: z.array(z.string()).max(5).default([]),
    /** Mise hors ligne par l'artisan (interrupteur « En ligne ») : plus de mise en ligne automatique. */
    horsLigneVolontaire: z.boolean().optional(),
    /** Partie gardée visible des bannières rognées (centre si absent). */
    cadrageBanniere: z.enum(CADRAGES_BANNIERE).optional(),
    /** Vidéo de présentation (MP4, WebM ou OGG, 50 Mo), URL Storage publique. */
    videoUrl: z.string().optional(),
    labels: z.array(z.enum(LABELS)).default([]),
    labelsVerifies: z
      .record(
        z.string(),
        z.object({ verifieLe: horodatage, expireLe: horodatage.optional(), docId: id }),
      )
      .default({}),
    zoneIntervention: z.object({
      centre: geo,
      geohash,
      rayonKm,
      communes: z.array(z.string()).default([]),
      rayonAccepteLe: horodatage,
    }),
    source: z.enum(['direct', 'facebook', 'prospect', 'admin']),
    rge: z
      .object({
        verifie: z.boolean(),
        domaines: z.array(z.string()),
        expireLe: horodatage.optional(),
      })
      .optional(),
    demandeOfferteUtilisee: z.boolean().default(false),
    budgetMin: centimesPositifs.optional(),
    budgetMax: centimesPositifs.optional(),
    budgetCle: z.enum(['petit', 'moyen', 'grand']).optional(),
    delaiDispoJours: z.number().int().nonnegative().optional(),
    droits: droitsArtisan,
    acquisition: acquisitionArtisan.optional(),
    /**
     * SIREN reconnu (décision du 15/11/2026) : trouvé au répertoire à l'inscription, ou vérifié par
     * un modérateur. Condition de la mise en ligne ; écrit uniquement par le serveur.
     */
    sirenReconnu: z
      .object({ par: z.enum(['repertoire', 'moderateur']), le: horodatage })
      .optional(),
    verification: z.object({
      statut: z.enum(['a_faire', 'en_cours', 'verifie', 'refuse', 'expire']),
      verifieLe: horodatage.optional(),
      verifiePar: id.optional(),
      motifRefus: z.string().optional(),
      /** Inscription : vérification attendue avant cette date, sinon fiche masquée (D105). */
      limiteLe: horodatage.optional(),
      /** Rappel « plus que 2 jours » envoyé (D105). */
      rappelLe: horodatage.optional(),
    }),
    /** Fiche masquée faute de vérification dans les 7 jours (D105) ; effacé à la vérification. */
    masqueeVerification: horodatage.optional(),
    assuranceDecennale: assurance.optional(),
    assuranceRcPro: assurance.optional(),
    noteMoyenne: z.number().min(0).max(5).default(0),
    nbAvis: z.number().int().nonnegative().default(0),
    notesCriteres: z
      .object({
        qualite: z.number(),
        delais: z.number(),
        proprete: z.number(),
        rapportQP: z.number(),
      })
      .partial()
      .default({}),
    tauxRecommandation: ratio.optional(),
    tempsReponseMoyenMin: z.number().nonnegative().optional(),
    tauxReponse: ratio.optional(),
    /** Scores de nuit (MATCHING [10]) lus par le moteur : charge récente et refus récents. */
    attributions7j: z.number().int().nonnegative().optional(),
    tauxRefus30j: ratio.optional(),
    quotaDemandesMois: z.number().int().nonnegative(),
    demandesRecuesMois: z.number().int().nonnegative().default(0),
    completude: pourcent.default(0),
    enLigne: z.boolean(),
    avertissements: z.number().int().nonnegative().default(0),
    statut: z.enum(['actif', 'suspendu', 'dereference', 'supprime']),
    onboarding: z.object({
      etape: z.number().int().min(1).max(3),
      termineLe: horodatage.optional(),
    }),
    /** 0 pour une fiche créée par l'admin et non revendiquée (COMPTES §3.5). */
    nbMembres: z.number().int().min(0),
    siegesMax: z.number().int().min(1),
    proprietaireUid: id.optional(),
    origine: z.enum(['onboarding', 'admin', 'import']),
    revendiquee: z.boolean().default(false),
  })
  .refine(
    (a) => a.budgetMin === undefined || a.budgetMax === undefined || a.budgetMin <= a.budgetMax,
    {
      message: 'Budget minimum supérieur au maximum',
      path: ['budgetMin'],
    },
  )
  .refine((a) => !a.revendiquee || a.proprietaireUid !== undefined, {
    message: 'Une entreprise revendiquée a un propriétaire',
    path: ['proprietaireUid'],
  });

/** `artisans/{id}/prive/facturation` : serveur uniquement. */
export const facturationPrivee = z.object({
  schemaVersion,
  stripeCustomerId: z.string().startsWith('cus_'),
  stripeSubscriptionId: z.string().optional(),
  adresseFacturation: adresse.optional(),
  emailFacturation: email.optional(),
  defaultPaymentMethodLast4: z
    .string()
    .regex(/^\d{4}$/)
    .optional(),
  defaultPaymentMethodBrand: z.string().optional(),
  updatedAt: horodatage,
});

/** `artisans/{id}/membres/{uid}` (COMPTES §1). */
export const membre = z.object({
  schemaVersion,
  role: z.enum(ROLES_MEMBRE),
  permissions: z.array(z.string()).optional(),
  statut: z.enum(['actif', 'suspendu']),
  notifs: z.object({ demandes: z.boolean(), avis: z.boolean(), factures: z.boolean() }),
  metiers: z.array(id).optional(),
  plafondCreditsMois: z.number().int().nonnegative().optional(),
  ajouteLe: horodatage,
  ajoutePar: id,
  invitationId: id.optional(),
  derniereActivite: horodatage.optional(),
});

export const etablissement = z.object({
  ...meta,
  siret,
  adresse,
  zoneIntervention: z.object({ centre: geo, geohash, rayonKm }),
  telephone: telephoneE164.optional(),
});

export const TYPES_DOCUMENT = [
  'kbis',
  'decennale',
  'rc_pro',
  'rge',
  'qualibat',
  'piece_identite',
  'urssaf_vigilance',
] as const;

export const documentArtisan = z.object({
  schemaVersion,
  type: z.enum(TYPES_DOCUMENT),
  storagePath: z.string().regex(/^artisans\/[^/]+\/documents\/[^/]+\/[^/]+$/),
  nomFichier: z.string().max(200),
  mime: z.enum(['application/pdf', 'image/jpeg', 'image/png']),
  tailleOctets: z
    .number()
    .int()
    .positive()
    .max(10 * 1024 * 1024),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  statut: z.enum(['en_attente', 'valide', 'refuse', 'expire']),
  valideDu: horodatage.optional(),
  valideAu: horodatage.optional(),
  motifRefus: z.string().optional(),
  verifiePar: id.optional(),
  verifieLe: horodatage.optional(),
  createdAt: horodatage,
});

/** Réalisation : publiable seulement avec l'autorisation du propriétaire du chantier (CGV §9). */
export const realisation = z
  .object({
    ...meta,
    titre: z.string().min(2).max(120),
    description: z.string().max(2000).default(''),
    metier: id,
    ville: z.string(),
    budget: centimesPositifs.optional(),
    photos: z
      .array(
        z.object({
          url: z.string(),
          storagePath: z.string(),
          largeur: z.number().int(),
          hauteur: z.number().int(),
        }),
      )
      .max(20),
    autorisationProprietaire: z.boolean(),
    publie: z.boolean(),
    ordre: z.number().int(),
  })
  .refine((r) => !r.publie || r.autorisationProprietaire, {
    message: 'Autorisation du propriétaire requise pour publier',
    path: ['publie'],
  });

export const statsJour = z.object({
  schemaVersion,
  vuesFiche: z.number().int().nonnegative(),
  vuesAnnuaire: z.number().int().nonnegative(),
  clicsTelephone: z.number().int().nonnegative(),
  clicsDevis: z.number().int().nonnegative(),
  demandesRecues: z.number().int().nonnegative(),
  demandesRepondues: z.number().int().nonnegative(),
  devisEnvoyes: z.number().int().nonnegative(),
  devisAcceptes: z.number().int().nonnegative(),
  sources: z.object({
    annuaire: z.number(),
    recherche: z.number(),
    direct: z.number(),
    diagnostic: z.number(),
  }),
});

/**
 * `artisansPublic/{id}` : projection PUBLIQUE. Aucune donnée personnelle (règle n° 8) :
 * le schéma est strict, un champ en trop fait échouer l'écriture.
 */
export const artisanPublic = z
  .object({
    schemaVersion,
    slug: z.string(),
    nomCommercial: z.string(),
    metiers: z.array(id),
    metierPrincipal: id,
    intentions: z.array(id).default([]),
    tags: z.array(z.string()),
    pitch: z.string(),
    description: z.string(),
    logoUrl: z.string().optional(),
    bannieres: z.array(z.string()).max(5).optional(),
    cadrageBanniere: z.enum(CADRAGES_BANNIERE).optional(),
    videoUrl: z.string().optional(),
    ville: z.string(),
    geo,
    geohash,
    rayonKm,
    labels: z.array(z.enum(LABELS)),
    noteMoyenne: z.number().min(0).max(5),
    nbAvis: z.number().int().nonnegative(),
    notesCriteres: z
      .object({
        qualite: z.number(),
        delais: z.number(),
        proprete: z.number(),
        rapportQP: z.number(),
      })
      .partial(),
    anneesActivite: z.number().int().nonnegative().optional(),
    budgetMin: centimesPositifs.optional(),
    budgetMax: centimesPositifs.optional(),
    budgetCle: z.enum(['petit', 'moyen', 'grand']).optional(),
    delaiDispoJours: z.number().int().nonnegative().optional(),
    dispoLabel: z.string().optional(),
    /** Priorité d'affichage dans le secteur et label « Premium Portail Travaux » (Fiche Pro). */
    misEnAvant: z.boolean(),
    /** Formule Tout inclus (en tête des artisans à la une) ; absent : non. */
    partenaire: z.boolean().optional(),
    badgeRecommande: z.boolean(),
    argumentPremium: z.string().max(140).optional(),
    telephone: telephoneE164.nullable(),
    scoreClassement: z.number(),
    enLigne: z.boolean(),
    updatedAt: horodatage,
  })
  .strict();

export const artisanScore = z.object({
  schemaVersion,
  qualite: pourcent,
  reactivite: pourcent,
  capacite: pourcent,
  equite: pourcent.optional(),
  nbProposees: z.number().int().nonnegative().optional(),
  tauxReponse: ratio.optional(),
  tempsReponseMoyenMin: z.number().nonnegative().optional(),
  tauxAcceptation: ratio.optional(),
  tauxRefus: ratio.optional(),
  expirations30j: z.number().int().nonnegative().optional(),
  attributions7j: z.number().int().nonnegative().optional(),
  tauxRefus30j: ratio.optional(),
  calculeLe: horodatage,
});

export const sanction = z.object({
  ...meta,
  artisanId: id,
  type: z.enum(['rappel', 'avertissement', 'suspension', 'dereferencement']),
  motif: z.string().min(3),
  refs: z.array(z.string()).default([]),
  debut: horodatage,
  fin: horodatage.optional(),
  parUid: id,
  leveeLe: horodatage.optional(),
});

export const noteInterne = z.object({
  ...meta,
  cible: z.string().regex(/^(artisans|demandes|users)\/[^/]+$/),
  texte: z.string().min(1).max(4000),
  parUid: id,
  epingle: z.boolean().default(false),
});

export const disponibilite = z.object({
  schemaVersion,
  mois: moisIso,
  joursLibres: z.array(z.number().int().min(1).max(31)),
});
