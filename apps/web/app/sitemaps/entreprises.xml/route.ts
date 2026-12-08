import { xmlIndexEntreprises } from '@/features/vitrine/indexation';
import { nombrePlansEntreprises } from '@/server/entreprises';

// Une lecture de la base par heure au plus, quel que soit le nombre de passages des robots.
export const revalidate = 3600;

/** Index des plans de site des fiches d'entreprises non inscrites (vide tant que rien n'est ouvert). */
export async function GET() {
  return new Response(xmlIndexEntreprises(await nombrePlansEntreprises()), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
