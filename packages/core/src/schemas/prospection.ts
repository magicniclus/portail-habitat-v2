import { z } from '../zod';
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

export const SOURCES_PROSPECTION = ['rge', 'sirene'] as const;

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
  updatedAt: horodatage,
});
