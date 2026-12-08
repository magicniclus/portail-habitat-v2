import type { Route } from 'next';
import { redirect } from 'next/navigation';

/** Ancien lien d'un email : l'édition se fait maintenant dans la séquence. */
export default function PageEmailProspection(): never {
  redirect('/admin/prospection/sequences' as Route);
}
