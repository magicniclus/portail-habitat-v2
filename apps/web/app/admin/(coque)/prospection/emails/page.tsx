import type { Route } from 'next';
import { redirect } from 'next/navigation';

/** Les emails se modifient maintenant dans la séquence, étape par étape. */
export default function PageEmailsProspection(): never {
  redirect('/admin/prospection/sequences' as Route);
}
