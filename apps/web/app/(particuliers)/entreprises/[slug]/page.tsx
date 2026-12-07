import { casseVille } from '@ph/core/format';
import { bouton } from '@ph/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { EnTeteParticuliers, PiedParticuliers } from '@/features/vitrine/CadreParticuliers';
import { JsonLd } from '@/features/vitrine/JsonLd';
import { entrepriseLocale, filAriane } from '@/features/vitrine/seo';
import { routes } from '@/lib/routes';
import { lireFicheEntreprisePublique, slugArtisan } from '@/server/entreprises';
import { nomMetier, prestationsDuMetier } from '@/server/metiers';

// Générée à la première visite, puis servie depuis le cache une semaine : un robot qui parcourt
// des milliers de fiches ne provoque qu'une lecture de la base par fiche et par semaine.
export const revalidate = 604_800;
export const generateStaticParams = async () => [];

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const r = await lireFicheEntreprisePublique((await params).slug);
  if (!r || !('fiche' in r)) return { title: 'Entreprise introuvable', robots: { index: false } };
  const f = r.fiche;
  const metier = nomMetier(f.metierPrincipal);
  const ville = casseVille(f.commune);
  return {
    title: `${f.nom}, ${metier.toLowerCase()} à ${ville} (${f.codePostal})`,
    description: `${f.nom} : ${metier.toLowerCase()} à ${ville}${f.rge ? ', entreprise qualifiée RGE' : ''}. Métiers, qualifications et demande de devis gratuite auprès d’artisans du secteur.`,
    alternates: { canonical: routes.ficheEntreprise(f.slug) },
    // Fiches hors de leur vague d'indexation : visibles, mais pas proposées aux moteurs.
    robots: f.indexable ? { index: true, follow: true } : { index: false, follow: true },
  };
}

/**
 * Fiche d'une entreprise pas encore inscrite : ce que les répertoires publics en disent (nom,
 * métiers, commune, qualifications RGE), sans aucune coordonnée. L'artisan peut la reprendre
 * (« C'est mon entreprise ») ou la faire supprimer. Pas en ligne ou retirée : 404.
 */
export default async function PageEntreprise({ params }: { params: Params }) {
  const { slug } = await params;
  const r = await lireFicheEntreprisePublique(slug);
  if (!r) notFound();
  if (!('fiche' in r)) {
    const inscrit = await slugArtisan(r.artisanId);
    if (inscrit) permanentRedirect(routes.ficheArtisan(inscrit));
    notFound();
  }
  const f = r.fiche;
  // Une seule adresse par fiche : le nom dans l'adresse peut changer, pas le numéro.
  if (slug !== f.slug) permanentRedirect(routes.ficheEntreprise(f.slug));

  const metier = nomMetier(f.metierPrincipal);
  const ville = casseVille(f.commune);
  const prestations = (await prestationsDuMetier(f.metierPrincipal)).slice(0, 8);
  const pastille =
    'inline-flex min-h-11 items-center rounded-pill border border-trait bg-blanc px-3.5 text-sm text-neutre-800 no-underline hover:border-neutre-500 hover:text-texte';

  return (
    <>
      <JsonLd
        donnees={entrepriseLocale({
          nom: f.nom,
          chemin: routes.ficheEntreprise(f.slug),
          description: `${metier} à ${ville}`,
          ville,
          codePostal: f.codePostal,
        })}
      />
      <JsonLd
        donnees={filAriane([
          { nom: 'Accueil', chemin: routes.accueil },
          { nom: 'Artisans', chemin: routes.artisans },
          { nom: metier, chemin: routes.metier(f.metierPrincipal) },
          { nom: f.nom, chemin: routes.ficheEntreprise(f.slug) },
        ])}
      />
      <EnTeteParticuliers />
      <main className="mx-auto grid w-full max-w-[1100px] gap-6 px-[clamp(18px,4vw,44px)] py-[clamp(20px,3vw,36px)] pb-16">
        <nav
          aria-label="Fil d’Ariane"
          className="flex flex-wrap items-center gap-x-1.5 text-sm text-neutre-700"
        >
          <Link href={routes.artisans} className="inline-flex min-h-11 items-center">
            Artisans
          </Link>
          <span aria-hidden="true">›</span>
          <Link
            href={routes.metier(f.metierPrincipal)}
            className="inline-flex min-h-11 items-center"
          >
            {metier}
          </Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{f.nom}</span>
        </nav>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)] [&>*]:min-w-0">
          <div className="grid gap-6">
            <header className="grid gap-2">
              <h1 className="m-0 text-[clamp(26px,3.4vw,38px)] leading-[1.15]">{f.nom}</h1>
              <p className="m-0 text-[17px] leading-[27px] text-neutre-800">
                {metier} à {ville} ({f.codePostal})
              </p>
            </header>

            <section aria-labelledby="titre-metiers" className="grid gap-3">
              <h2 id="titre-metiers" className="m-0 text-xl">
                Métiers
              </h2>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {f.metiers.map((m) => (
                  <li key={m}>
                    <Link href={routes.metier(m)} className={pastille}>
                      {nomMetier(m)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            {f.rge ? (
              <section aria-labelledby="titre-rge" className="grid gap-3">
                <h2 id="titre-rge" className="m-0 text-xl">
                  Qualifications RGE
                </h2>
                <p className="m-0 max-w-[70ch] leading-[26px] text-neutre-800">
                  Entreprise « Reconnu garant de l’environnement » pour les travaux suivants, selon
                  la liste publiée par l’ADEME.
                </p>
                <ul className="m-0 grid gap-1.5 pl-5 leading-[26px]">
                  {f.rge.domaines.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </section>
            ) : null}

            {prestations.length > 0 ? (
              <section aria-labelledby="titre-travaux" className="grid gap-3">
                <h2 id="titre-travaux" className="m-0 text-xl">
                  Estimer le prix de vos travaux
                </h2>
                <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                  {prestations.map((p) => (
                    <li key={p.id}>
                      <Link href={routes.travauxVille(p.id, ville)} className={pastille}>
                        {p.nom}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <p className="m-0 max-w-[70ch] text-sm leading-[22px] text-neutre-700">
              Cette entreprise n’est pas encore inscrite sur Portail Travaux. Les informations de
              cette page viennent de répertoires publics : répertoire Sirene (Insee)
              {f.rge ? ' et liste des entreprises RGE (ADEME)' : ''}, sous Licence Ouverte 2.0.
              Portail Travaux n’a pas vérifié cette entreprise.
            </p>
          </div>

          <aside className="grid gap-4">
            <div className="grid gap-3 rounded-[16px] border border-trait bg-blanc p-5">
              <h2 className="m-0 text-lg">
                Vous cherchez {metier.toLowerCase()} à {ville} ?
              </h2>
              <p className="m-0 text-sm leading-[22px] text-neutre-800">
                Comparez les artisans vérifiés qui interviennent près de chez vous.
              </p>
              <Link
                href={routes.artisansFiltres({ metier: f.metierPrincipal, ville })}
                className={bouton({ pleineLargeur: true })}
              >
                Voir les artisans vérifiés
              </Link>
            </div>
            <div className="grid gap-3 rounded-[16px] border border-trait bg-neutre-50 p-5">
              <h2 className="m-0 text-lg">C’est votre entreprise ?</h2>
              <p className="m-0 text-sm leading-[22px] text-neutre-800">
                Reprenez cette fiche gratuitement : ajoutez vos réalisations, recevez des demandes
                de clients près de chez vous.
              </p>
              <Link
                href={routes.proDepuisFiche(f.metierPrincipal)}
                className={bouton({ variant: 'secondaire', pleineLargeur: true })}
              >
                C’est mon entreprise
              </Link>
              <Link
                href={routes.aideSujet('fiche-entreprise')}
                className="inline-flex min-h-11 items-center text-sm text-neutre-700"
              >
                Faire supprimer cette fiche
              </Link>
            </div>
          </aside>
        </div>
      </main>
      <PiedParticuliers />
    </>
  );
}
