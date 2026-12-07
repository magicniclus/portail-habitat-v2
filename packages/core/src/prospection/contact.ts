import type { CONTACTS_PROSPECTION } from '../schemas/prospection';
import type { VerdictRepertoire } from './repertoire';
import type { ContactProspect } from './rge';

export type EtatContact = (typeof CONTACTS_PROSPECTION)[number];

/** États que seul l'intéressé (ou sa boîte) a provoqués : un nouvel import ne les efface jamais. */
const DEFINITIFS: readonly EtatContact[] = ['desinscrit', 'rebond'];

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
  if (verdict === 'fermee') return 'fermee';
  if (importe !== 'a_verifier' || verdict === undefined) return importe;
  return verdict;
}
