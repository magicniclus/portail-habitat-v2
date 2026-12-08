import type { Route } from 'next';
import Link from 'next/link';

const ONGLETS = [
  ['/admin/prospection', 'Tableau'],
  ['/admin/prospection/sequences', 'Séquence'],
  ['/admin/prospection/entreprises', 'Entreprises'],
  ['/admin/prospection/rapports', 'Rapports'],
  ['/admin/prospection/domaines', 'Domaines d’envoi'],
  ['/admin/prospection/reglages', 'Réglages'],
] as const;

export type OngletProspection = (typeof ONGLETS)[number][0];

export const CLASSES_PAGE_PROSPECTION =
  'grid content-start gap-4 px-[clamp(16px,3vw,32px)] py-[clamp(16px,2.5vw,28px)]';

/** Titre et onglets de la prospection : un onglet par tâche, pour ne plus tout empiler sur une page. */
export function EnteteProspection({ actif }: { actif: OngletProspection }) {
  return (
    <>
      <h1 className="m-0 text-[clamp(24px,3vw,30px)]">Prospection</h1>
      <nav aria-label="Prospection" className="flex flex-wrap gap-1 border-b border-neutre-300">
        {ONGLETS.map(([href, nom]) => (
          <Link
            key={href}
            href={href as Route}
            aria-current={href === actif ? 'page' : undefined}
            className="flex min-h-11 items-center border-b-2 border-transparent px-3 text-sm text-neutre-700 no-underline aria-[current=page]:border-accent-600 aria-[current=page]:font-bold aria-[current=page]:text-neutre-900"
          >
            {nom}
          </Link>
        ))}
        <span
          aria-disabled="true"
          title="Disponible avec le serveur d’envoi maison (D97)"
          className="flex min-h-11 items-center px-3 text-sm text-neutre-600"
        >
          Réponses (bientôt)
        </span>
      </nav>
    </>
  );
}
