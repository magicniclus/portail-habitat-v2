import { z } from '../zod';
import {
  centimesPositifs,
  codePostal,
  email,
  geo,
  geohash,
  horodatage,
  id,
  meta,
  schemaVersion,
  telephoneE164,
} from './commun';

/**
 * Projets à chiffrer (canal « projets », décision D95) : projets publiés par l'équipe, sur
 * lesquels les artisans envoient une proposition gratuitement ; 5 % à la signature, versés au
 * premier paiement du client. Le document `projets/{id}` ne contient AUCUNE donnée du client
 * (nom, rue, téléphone, email) : elles sont dans `projets/{id}/prive/client`, lisible par
 * l'équipe seulement. La page publique ne lit que la vue publique (`vuePubliqueProjet`).
 */

export const ORIGINES_PROJET = ['plan', 'partenaire', 'equipe'] as const;
export const STATUTS_PROJET = ['brouillon', 'ouvert', 'cloture'] as const;
export const DELAIS_PROJET = [
  'des_que_possible',
  'sous_1_mois',
  'de_1_a_3_mois',
  'de_3_a_6_mois',
  'plus_de_6_mois',
  'a_definir',
] as const;

export const projet = z
  .object({
    ...meta,
    /** Numéro simple, unique et croissant : 1750 pour le premier (compteur `compteurs/projets`). */
    numero: z.number().int().min(1750),
    statut: z.enum(STATUTS_PROJET),
    origine: z.enum(ORIGINES_PROJET),
    /** Demande d'origine (outil de plans, partenaire), si le projet en vient. */
    demandeId: id.optional(),
    titre: z.string().trim().min(5).max(120),
    description: z.string().trim().min(20).max(2000),
    metier: id,
    metiersSecondaires: z.array(id).max(10).default([]),
    /** Points à connaître pour chiffrer (« Accès par escalier », « Logement occupé »…). */
    pointsCles: z.array(z.string().trim().min(1).max(120)).max(8).default([]),
    ville: z.string().trim().min(1).max(80),
    codePostal,
    geo,
    geohash,
    budgetMinCentimes: centimesPositifs.optional(),
    budgetMaxCentimes: centimesPositifs.optional(),
    delai: z.enum(DELAIS_PROJET),
    surfaceM2: z.number().int().positive().max(100_000).optional(),
    /** Projet confié par une entreprise (origine `partenaire`) : elle choisit le partenaire. */
    deposePar: id.optional(),
    nomDeposant: z.string().max(120).optional(),
    /** Brouillon : date de publication choisie par l'équipe (reprise dans `publieLe`). */
    datePrevue: horodatage.optional(),
    publieLe: horodatage.optional(),
    /** Clôture automatique prévue : publication + 7 jours, repoussée par « Prolonger ». */
    clotureAutoLe: horodatage.optional(),
    clotureLe: horodatage.optional(),
    nbPropositions: z.number().int().nonnegative().default(0),
    creePar: z.string(),
  })
  .refine(
    (p) =>
      p.budgetMinCentimes === undefined ||
      p.budgetMaxCentimes === undefined ||
      p.budgetMinCentimes <= p.budgetMaxCentimes,
    { message: 'Le budget minimum dépasse le maximum', path: ['budgetMaxCentimes'] },
  );
export type Projet = z.infer<typeof projet>;

/** `projets/{id}/prive/client` : coordonnées du client (équipe seulement, jamais publiées). */
export const clientProjet = z.object({
  schemaVersion,
  nom: z.string().trim().min(1).max(120),
  email: email.optional(),
  telephone: telephoneE164.optional(),
  adresse: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(2000).optional(),
  updatedAt: horodatage,
});

export const STATUTS_PROPOSITION = [
  'envoyee',
  'transmise',
  'retenue',
  'non_retenue',
  'retiree',
] as const;
export const STATUTS_COMMISSION = ['a_venir', 'due', 'versee'] as const;

/** `projets/{id}/propositions/{artisanId}` : une proposition par entreprise et par projet. */
export const propositionProjet = z
  .object({
    schemaVersion,
    artisanId: id,
    nomEntreprise: z.string().max(140),
    /** Devis rédigé dans l'espace (module devis), ou fichier PDF déposé. */
    mode: z.enum(['devis', 'fichier']),
    devisId: id.optional(),
    fichier: z
      .object({ storagePath: z.string().max(500), nom: z.string().max(200), taille: z.number() })
      .optional(),
    montantHtCentimes: centimesPositifs,
    message: z.string().trim().max(2000).default(''),
    statut: z.enum(STATUTS_PROPOSITION),
    /** Correspondance fiche ↔ projet (0–100), calculée à l'envoi : aide au tri de l'équipe. */
    correspondance: z.number().int().min(0).max(100),
    envoyeeLe: horodatage,
    transmiseLe: horodatage.optional(),
    decisionLe: horodatage.optional(),
    /** Signature et commission (5 % du montant HT signé, versés au premier paiement du client). */
    signature: z
      .object({
        signeLe: horodatage,
        montantSigneHtCentimes: centimesPositifs,
        commissionCentimes: centimesPositifs,
        commissionStatut: z.enum(STATUTS_COMMISSION),
        premierVersementLe: horodatage.optional(),
        commissionVerseeLe: horodatage.optional(),
      })
      .optional(),
    /** Email « candidature non retenue » envoyé à J+7 (une seule fois). */
    sansReponsePrevenuLe: horodatage.optional(),
    updatedAt: horodatage.optional(),
  })
  .refine((p) => (p.mode === 'devis' ? Boolean(p.devisId) : Boolean(p.fichier)), {
    message: 'Devis ou fichier manquant',
    path: ['mode'],
  });
export type PropositionProjet = z.infer<typeof propositionProjet>;

/** `compteurs/projets` : dernier numéro attribué (transaction). */
export const compteurProjets = z.object({ schemaVersion, dernier: z.number().int().min(1749) });
