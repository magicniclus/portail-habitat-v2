import type { CONTACTS_PROSPECTION } from '../schemas/prospection';
import type { VerdictRepertoire } from './repertoire';
import type { ContactProspect } from './rge';

export type EtatContact = (typeof CONTACTS_PROSPECTION)[number];

/** États que seul l'intéressé (ou sa boîte) a provoqués : un nouvel import ne les efface jamais. */
const DEFINITIFS: readonly EtatContact[] = ['desinscrit', 'rebond'];

/** États qui interdisent toute fiche publique (et tout contact). */
const SANS_FICHE: readonly string[] = ['fermee', 'diffusion_partielle', 'introuvable'];
export const sansFiche = (contact: string | undefined) =>
  contact !== undefined && SANS_FICHE.includes(contact);

/**
 * État du contact d'une entreprise : ce que dit l'import (email présent ou non), puis ce que dit
 * le répertoire public, sans jamais revenir sur une désinscription ou un rebond déjà enregistrés.
 */
export function contactApresVerification(
  importe: ContactProspect,
  verdict: VerdictRepertoire | undefined,
  enBase?: EtatContact,
): EtatContact {
  if (enBase && DEFINITIFS.includes(enBase)) return enBase;
  // Fermée, diffusion partielle, introuvable : pas de fiche du tout, email ou non.
  if (verdict !== undefined && SANS_FICHE.includes(verdict)) return verdict;
  if (importe !== 'a_verifier' || verdict === undefined) return importe;
  return verdict;
}
