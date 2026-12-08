import { z } from '../zod';
import { motifAdmin } from './entreesPro';
import {
  codePostal,
  email,
  geo,
  geohash,
  horodatage,
  id,
  jourIso,
  meta,
  schemaVersion,
  siren,
  siret,
  telephoneE164,
} from './commun';

/**
 * `site` : adresse email relevée sur le site internet de l'entreprise (SIREN vérifié).
 * `diagnostiqueurs` : adresse de l'annuaire public des diagnostiqueurs immobiliers certifiés.
 */
export const SOURCES_PROSPECTION = ['rge', 'sirene', 'site', 'diagnostiqueurs'] as const;

/** État du contact par email. Seul `contactable` autorise un envoi de prospection. */
export const CONTACTS_PROSPECTION = [
  'a_verifier',
  'contactable',
  'sans_email',
  'email_partage',
  'fermee',
  'opposition',
  'opposition_inconnue',
  'diffusion_partielle',
  'introuvable',
  'desinscrit',
  'rebond',
] as const;

/**
 * `entreprisesProspect/{siret}` : entreprises trouvées dans les listes publiques (RGE de l'ADEME,
 * répertoire Sirene), avant toute inscription. Collection privée : lue par l'admin seulement,
 * écrite par le serveur. La fiche `artisans/{id}` n'est créée qu'à la validation par l'artisan.
 */
export const entrepriseProspect = z.object({
  ...meta,
  siret,
  siren,
  nom: z.string().min(1).max(200),
  adresse: z.string().max(200).optional(),
  codePostal,
  commune: z.string().min(1).max(100),
  departement: z.string().regex(/^(\d{2,3}|2[AB])$/),
  geo: geo.optional(),
  geohash: geohash.optional(),
  telephone: telephoneE164.optional(),
  email: email.optional(),
  siteWeb: z.url().optional(),
  metiers: z.array(id).min(1),
  metierPrincipal: id,
  sources: z.array(z.enum(SOURCES_PROSPECTION)).min(1),
  rge: z
    .object({
      domaines: z.array(z.string()),
      organismes: z.array(z.string()),
      valideJusquau: jourIso,
    })
    .optional(),
  codeNaf: z.string().optional(),
  /** Nomenclature NAF 2025, seule en vigueur à partir de janvier 2027. */
  codeNaf25: z.string().optional(),
  entrepreneurIndividuel: z.boolean().optional(),
  contact: z.enum(CONTACTS_PROSPECTION),
  /** Dernière vérification au répertoire public (fermeture, opposition). */
  verifieLe: horodatage.optional(),
  /** Fiche validée par l'artisan : l'entreprise compte parmi les « actifs ». */
  artisanId: id.optional(),
  valideLe: horodatage.optional(),
  /** Fiche supprimée à la demande : quand, et par quel chemin (formulaire public ou admin). */
  retrait: z.object({ le: horodatage, origine: z.enum(['formulaire', 'admin']) }).optional(),
  /**
   * File d'envoi : présent seulement si un email est dû. Avant 2020 = rang d'attente du premier
   * contact ; ensuite = échéance d'une relance. Absent = plus rien à envoyer.
   */
  aContacterLe: horodatage.optional(),
  /** Avancement de la séquence (1 email + 2 relances). */
  sequence: z
    .object({
      etape: z.number().int().min(0).max(9),
      dernierLe: horodatage,
      premierLe: horodatage,
      /** Numéros des projets à chiffrer déjà montrés dans les emails (jamais deux fois le même). */
      projets: z.array(z.number().int()).max(9).optional(),
    })
    .optional(),
  /** Alertes « une demande près de chez vous » déjà envoyées (une par jour au plus, jamais deux fois le même projet). */
  alerte: z
    .object({
      dernierLe: horodatage,
      nombre: z.number().int().nonnegative(),
      projets: z.array(z.number().int()).max(500),
    })
    .optional(),
  /** Mise en ligne progressive de la fiche publique (jamais avant sa vague). */
  publication: z.object({
    etat: z.enum(['attente', 'publiee', 'retiree']),
    /** 1 = d'abord (RGE), 2 = sociétés, 3 = entrepreneurs individuels. */
    priorite: z.number().int().min(1).max(9),
    le: horodatage.optional(),
    indexable: z.boolean().optional(),
    /** Numéro du plan de site qui la liste (pour l'en retirer). */
    sitemap: z.number().int().nonnegative().optional(),
  }),
});

/** `config/prospection` : interrupteur unique, plafond et seuils (écrit par l'admin seulement). */
export const configProspection = z.object({
  schemaVersion,
  actif: z.boolean(),
  allumeLe: horodatage.optional(),
  plafondJour: z.number().int().min(0).max(20_000),
  monteeProgressive: z.boolean(),
  seuilRebondPct: z.number().min(0).max(100),
  seuilPlaintePct: z.number().min(0).max(100),
  arretAuto: z.object({ le: horodatage, motif: z.enum(['rebonds', 'plaintes']) }).optional(),
  /** Séquence d'emails réglée dans l'admin (1 à 6 étapes) ; absente = séquence du code. */
  sequence: z
    .array(
      z.strictObject({
        modele: z.string().min(3).max(60),
        puisJours: z.number().int().optional(),
        condition: z.enum(['toujours', 'ouvert', 'pas_ouvert', 'clique', 'pas_clique']).optional(),
      }),
    )
    .max(6)
    .optional(),
  /** Cible des premiers contacts : départements et métiers ; absente ou vide = toute la France. */
  cible: z
    .strictObject({
      departements: z.array(z.string().regex(/^(\d{2,3}|2[AB])$/)).max(101),
      metiers: z.array(z.string().min(2).max(60)).max(120),
    })
    .optional(),
  /** Mise en ligne progressive des fiches publiques : fermée par défaut. */
  publication: z
    .object({
      actif: z.boolean(),
      parJour: z.number().int().min(0).max(5000),
      departements: z.array(z.string()),
      indexerJusqua: z.number().int().min(0).max(9),
    })
    .optional(),
  updatedAt: horodatage,
});

/**
 * `prospectionStats/{jour}` et `prospectionStats/total` : compteurs lus par le tableau de bord
 * et par les plafonds (aucune donnée personnelle).
 */
export const statsProspection = z.object({
  schemaVersion,
  publiees: z.number().int().nonnegative().optional(),
  indexables: z.number().int().nonnegative().optional(),
  retirees: z.number().int().nonnegative().optional(),
  /** Alertes « une demande près de chez vous » mises en file. */
  alertes: z.number().int().nonnegative().optional(),
  /** Entreprises de la liste dont l'artisan a repris la fiche (une par SIREN). */
  validees: z.number().int().nonnegative().optional(),
  importees: z.number().int().nonnegative().optional(),
  valideesApresEmail: z.number().int().nonnegative().optional(),
  /** Sur `total` : mêmes compteurs par département et par métier principal (tableau de bord). */
  parDepartement: z.record(z.string(), z.record(z.string(), z.number().int())).optional(),
  parMetier: z.record(z.string(), z.record(z.string(), z.number().int())).optional(),
  /** Emails : mis en file, partis, puis retours du fournisseur. */
  planifies: z.number().int().nonnegative().optional(),
  contactees: z.number().int().nonnegative().optional(),
  envoyes: z.number().int().nonnegative().optional(),
  delivres: z.number().int().nonnegative().optional(),
  ouverts: z.number().int().nonnegative().optional(),
  clics: z.number().int().nonnegative().optional(),
  rebonds: z.number().int().nonnegative().optional(),
  plaintes: z.number().int().nonnegative().optional(),
  /** Sur `secteur-{département}` : fiches en ligne par métier (plan de site des grandes villes). */
  enLigne: z.record(z.string(), z.number().int()).optional(),
  /** Sur `total` : compteurs cumulés par email de la séquence (partis, délivrés, ouverts, clics, erreurs, spam). */
  parModele: z.record(z.string(), z.record(z.string(), z.number().int())).optional(),
  /** Sur `total` : dernier plan de site entamé et nombre d'adresses qu'il contient. */
  sitemapCourant: z.number().int().nonnegative().optional(),
  sitemapPlaces: z.number().int().nonnegative().optional(),
  updatedAt: horodatage,
});

/**
 * `sitemapsEntreprises/{n}` : adresses des fiches indexables, 5 000 au plus par document, pour
 * servir les plans de site sans relire les fiches. `urls[siret] = « début-du-slug|AAAA-MM-JJ »`.
 */
export const sitemapEntreprises = z.object({
  schemaVersion,
  urls: z.record(z.string(), z.string()),
  updatedAt: horodatage,
});

/** Demande de suppression d'une fiche à revendiquer (formulaire public de la fiche). */
export const entreeRetraitFiche = z.strictObject({
  slug: z.string().min(15).max(200),
  /** « Je représente cette entreprise » : case obligatoire. */
  confirme: z.literal(true),
});

/** Admin › Prospection : plafond des envois et rythme de mise en ligne (jamais l'interrupteur). */
/** Enregistrement de la séquence d'emails de la prospection (admin). */
export const entreeSequenceProspection = z.strictObject({
  etapes: z
    .array(
      z.strictObject({
        modele: z.string().min(3).max(60),
        puisJours: z.number().int().optional(),
        condition: z.enum(['toujours', 'ouvert', 'pas_ouvert', 'clique', 'pas_clique']).optional(),
      }),
    )
    .min(1)
    .max(6),
  cible: z
    .strictObject({
      departements: z.array(z.string().regex(/^(\d{2,3}|2[AB])$/)).max(101),
      metiers: z.array(z.string().min(2).max(60)).max(120),
    })
    .optional(),
  motif: motifAdmin,
});

export const entreeReglagesProspection = z.strictObject({
  plafondJour: z.number().int().min(0).max(20_000),
  monteeProgressive: z.boolean(),
  publication: z.strictObject({
    actif: z.boolean(),
    parJour: z.number().int().min(0).max(5000),
    /** Vide = France entière ; 30 au plus (limite d'une requête de la base). */
    departements: z.array(z.string().regex(/^(\d{2,3}|2[AB])$/)).max(30),
    indexerJusqua: z.number().int().min(0).max(9),
  }),
  motif: motifAdmin,
});

/** Allumage des envois : le mot LANCER est tapé en toutes lettres par le propriétaire. */
export const entreeLancerProspection = z.strictObject({
  confirmation: z.literal('LANCER'),
  motif: motifAdmin,
});
export const entreeArreterProspection = z.strictObject({ motif: motifAdmin });

/**
 * `domainesEnvoi/{id}` : un nom de domaine d'envoi de la prospection, ajouté par le propriétaire.
 * Chacun monte en réputation seul (`demarreLe`) et se met en pause seul (`pauseAuto`). `jours` :
 * envois et retours des derniers jours, pour répartir le trafic et juger la santé (aucune donnée
 * personnelle). Écrit par le serveur uniquement.
 */
const blocEdite = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('titre'), texte: z.string().max(300) }),
  z.strictObject({ type: z.literal('sousTitre'), texte: z.string().max(300) }),
  z.strictObject({ type: z.literal('paragraphe'), texte: z.string().max(1200) }),
  z.strictObject({
    type: z.literal('bouton'),
    texte: z.string().max(80),
    url: z.string().max(500),
  }),
  z.strictObject({ type: z.literal('image'), url: z.string().max(500), alt: z.string().max(200) }),
  z.strictObject({
    type: z.literal('alerte'),
    texte: z.string().max(600),
    ton: z.enum(['info', 'ok', 'warn']),
  }),
  z.strictObject({ type: z.literal('note'), texte: z.string().max(600) }),
  z.strictObject({ type: z.literal('separateur') }),
]);

/** Contenu d'un email de prospection modifié dans l'admin (blocs typés, jamais de HTML). */
export const contenuEmailProspection = z.strictObject({
  sujet: z.string().min(3).max(70),
  sujetB: z.string().min(3).max(70).optional(),
  preheader: z.string().max(140),
  style: z.strictObject({
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    bouton: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }),
  blocs: z.array(blocEdite).min(1).max(20),
});

/** `modelesEmailProspection/{nom}` : version modifiée d'un email de prospection ; absente = modèle du code. */
export const modeleEmailProspection = z.object({
  schemaVersion,
  ...contenuEmailProspection.shape,
  updatedAt: horodatage,
});

/** Enregistrement d'un email de prospection (admin). */
export const entreeModeleEmailProspection = z.strictObject({
  nom: z.string().min(3).max(60),
  contenu: contenuEmailProspection,
  motif: motifAdmin,
});

/** Retour d'un email de prospection au modèle du code (admin). */
export const entreeReinitModeleEmail = z.strictObject({
  nom: z.string().min(3).max(60),
  motif: motifAdmin,
});

export const domaineEnvoi = z.object({
  schemaVersion,
  domaine: z.string().min(4).max(253),
  de: z.string().min(3).max(300),
  statut: z.enum(['actif', 'pause']),
  demarreLe: z.number().int().optional(),
  plafondJour: z.number().int().min(0).max(20_000),
  verifie: z.object({ spf: z.boolean(), dkim: z.boolean(), dmarc: z.boolean() }),
  pauseAuto: z.object({ le: z.number().int(), motif: z.enum(['rebonds', 'plaintes']) }).optional(),
  jours: z
    .record(
      z.string(),
      z.object({
        envoyes: z.number().int().nonnegative().optional(),
        rebonds: z.number().int().nonnegative().optional(),
        plaintes: z.number().int().nonnegative().optional(),
      }),
    )
    .optional(),
  updatedAt: horodatage,
});

/** Admin › Prospection › Domaines d'envoi : ajout (le nom est contrôlé par `validerNouveauDomaine`). */
export const entreeAjouterDomaineEnvoi = z.strictObject({
  domaine: z.string().min(4).max(253),
  nomExpediteur: z.string().min(1).max(80),
  plafondJour: z.number().int().min(0).max(20_000),
  motif: motifAdmin,
});
const idDomaine = z.string().regex(/^[a-z0-9-]{4,253}$/);
export const entreeDomaineEnvoiId = z.strictObject({ id: idDomaine });
export const entreeDemarrerDomaineEnvoi = z.strictObject({ id: idDomaine, motif: motifAdmin });
export const entreeReglerDomaineEnvoi = z.strictObject({
  id: idDomaine,
  statut: z.enum(['actif', 'pause']).optional(),
  plafondJour: z.number().int().min(0).max(20_000).optional(),
  leverPause: z.boolean().optional(),
  motif: motifAdmin,
});
