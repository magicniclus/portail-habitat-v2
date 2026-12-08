import type { EntrepriseProche } from '@ph/core/prospection';
import type { Route } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/features/vitrine/JsonLd';
import { absolue } from '@/features/vitrine/seo';
import { routes } from '@/lib/routes';

/**
 * Sous les artisans vérifiés : les entreprises du métier à moins de 50 km, recensées dans les
 * répertoires publics, chacune avec un lien vers sa fiche. Dit clairement que Portail Travaux ne
 * les a pas vérifiées (elles ne sont pas inscrites). Aucune coordonnée.
 */
export function EntreprisesProches({
  entreprises,
  metier,
  ville,
  suite,
}: {
  entreprises: readonly EntrepriseProche[];
  /** Nom du métier au singulier (« Plombier »). */
  metier: string;
  ville: string;
  /** Liste courte (annuaire) : lien vers la page qui les montre toutes. */
  suite?: Route;
}) {
  if (!entreprises.length) return null;
  const titre = `Autres entreprises : ${metier.toLowerCase()} à ${ville} et à moins de 50 km`;
  return (
    <section aria-labelledby="titre-entreprises" className="grid gap-4">
      <JsonLd
        donnees={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: titre,
          itemListElement: entreprises.map((e, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: absolue(routes.ficheEntreprise(e.slug)),
            name: e.nom,
          })),
        }}
      />
      <div className="grid max-w-[860px] gap-2">
        <h2 id="titre-entreprises" className="m-0 text-[clamp(20px,2.4vw,26px)]">
          {titre}
        </h2>
        <p className="m-0 text-[15px] leading-6 text-neutre-800">
          Ces {entreprises.length} entreprises figurent dans les répertoires publics (Insee, ADEME).
          Elles ne sont pas inscrites sur Portail Travaux : nous n’avons vérifié ni leur assurance
          ni leurs avis. Les artisans vérifiés sont listés plus haut.
        </p>
      </div>
      <ul className="m-0 grid list-none gap-2.5 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {entreprises.map((e) => (
          <li key={e.slug}>
            <Link
              href={routes.ficheEntreprise(e.slug)}
              prefetch={false}
              className="grid min-h-16 content-center gap-0.5 rounded-[12px] border border-trait bg-blanc px-4 py-3 text-texte no-underline hover:border-neutre-500"
            >
              <span className="font-semibold leading-5">{e.nom}</span>
              <span className="text-sm text-neutre-800">
                {e.commune}
                {e.distanceKm > 0 ? ` · ${e.distanceKm} km` : ''}
                {e.rge ? ' · RGE' : ''}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {suite ? (
        <p className="m-0">
          <Link
            href={suite}
            prefetch={false}
            className="inline-flex min-h-11 items-center font-semibold text-accent-700 underline"
          >
            Voir toutes les entreprises : {metier.toLowerCase()} à {ville}
          </Link>
        </p>
      ) : null}
    </section>
  );
}
