import { Timestamp } from 'firebase-admin/firestore';

/**
 * Rang d'attente du premier contact, rangé dans `aContacterLe` : une date très ancienne (avant
 * 2020) qui classe les fiches les plus complètes d'abord. Une vraie date = relance à échéance.
 */
export const rangPremierContact = (priorite: number) => Timestamp.fromMillis(priorite * 1000);
