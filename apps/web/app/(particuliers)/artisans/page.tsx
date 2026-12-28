import {
  articleAnnuaire,
  plusProches,
  chipsFiltres,
  ecrireFiltresAnnuaire,
  lireFiltresAnnuaire,
} from '@ph/core/annuaire';
import { annuaireACombler, entreprisesPourAnnuaire } from '@ph/core/prospection';
import { trierResultats } from '@ph/firebase/annuaire';
import { bouton } from '@ph/ui';
import { ArrowRightIcon, HammerIcon } from '@phosphor-icons/react/ssr';
import type { Metadata, Route } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { BarreRecherche } from '@/features/annuaire/BarreRecherche';
import { Traceur } from '@/features/comportement/Traceur';
import { Filtres } from '@/features/annuaire/Filtres';
import { PanneauFiltres } from '@/features/annuaire/PanneauFiltres';
import { Resultats } from '@/features/annuaire/Resultats';
import { EnTeteParticuliers, PiedParticuliers } from '@/features/vitrine/CadreParticuliers';
import { routes } from '@/lib/routes';
import {
  artisansAlentour,
  artisansAutour,
  compterRecherche,
  idsTexte,
  resoudreLieu,
} from '@/server/annuaire';
import { nomMetier, prestationParNom, prestationsDuMetier } from '@/server/metiers';
import { optionsAnnuaire } from '@/server/optionsAnnuaire';
import { ArticleAnnuaire } from '@/features/annuaire/ArticleAnnuaire';
import { EntreprisesProches } from '@/features/entreprises/EntreprisesProches';
import { entreprisesDuSecteur } from '@/server/entreprises';

type Params = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Params;
}): Promise<Metadata> {
  const f = lireFiltresAnnuaire(await searchParams);
  const metier = f.metier.length === 1 ? nomMetier(f.metier[0]!) : null;
  const prestation = f.q ? await prestationParNom(f.q) : null;
  const titre = prestation
    ? `${prestation.nom}${f.ville ? ` à ${f.ville}` : ''} : artisans vérifiés`
    : `${metier ? `${metier}s` : 'Artisans vérifiés'}${f.ville ? ` à ${f.ville}` : ' en Gironde'}`;
  return {
    title: titre,
    description:
      'Artisans vérifiés près de chez vous : SIRET et avis contrôlés, assurance vérifiée signalée sur chaque fiche. Comparez les notes, les disponibilités et demandez un devis gratuit.',
    // Une page par métier et par ville, et par travaux du simulateur et par ville (avec leur
    // texte) ; les autres recherches et combinaisons de filtres ne sont pas indexées.
    alternates: {
      canonical: routes.annuaire(
        ecrireFiltresAnnuaire({
          ...lireFiltresAnnuaire({}),
          ...(prestation ? { q: prestation.nom } : { metier: f.metier.slice(0, 1) }),
          ville: f.ville,
        }),
      ),
    },
    robots:
      chipsFiltres(f, String).length > 1 || (f.q && !prestation)
        ? { index: false, follow: true }
        : undefined,
  };
}

/** Maquette Annuaire Artisans : page serveur, tout l'état est dans l'URL (ANN-01). */
export default async function PageAnnuaire({ searchParams }: { searchParams: Params }) {
  const f = lireFiltresAnnuaire(await searchParams);
  // Commune choisie dans les suggestions : sa position exacte ; sinon, la ville est géocodée.
  const lieu =
    f.ville && f.lat !== undefined && f.lon !== undefined
      ? { nom: f.ville, latitude: f.lat, longitude: f.lon }
      : await resoudreLieu(f.ville);
  const [fiches, ordre] = await Promise.all([
    artisansAutour(lieu, f.rayon),
    idsTexte(f.q, lieu, f.rayon),
  ]);
  const r = trierResultats(fiches, f, ordre);
  // Jamais de page vide : sans artisan dans le secteur, les plus proches (partenaires d'abord).
  const proches =
    r.premium.length + r.standards.length === 0
      ? plusProches(await artisansAlentour(lieu), { metiers: f.metier, q: f.q })
      : [];
  // Pages « métier à une ville » et « travaux à une ville » : un vrai texte sous la liste.
  const prestation = f.q ? await prestationParNom(f.q) : null;
  const metierSeul = f.metier.length === 1 && !f.q ? f.metier[0]! : null;
  const article = articleAnnuaire({
    ville: f.ville ? lieu.nom : '',
    rayonKm: f.rayon,
    nbArtisans: r.premium.length + r.standards.length,
    ...(prestation ? { prestation } : {}),
    ...(metierSeul
      ? {
          metier: {
            nom: nomMetier(metierSeul),
            prestations: (await prestationsDuMetier(metierSeul)).map((p) => p.nom),
          },
        }
      : {}),
  });
  if (f.metier.length === 1 && f.ville)
    compterRecherche(
      { metier: f.metier[0]!, lieu, userAgent: (await headers()).get('user-agent') ?? '' },
      r,
    );
  // Un métier et une ville : les entreprises non inscrites du secteur, sous les artisans vérifiés.
  // Quelques-unes seulement, et seulement si le secteur compte peu d'artisans inscrits.
  const nbInscrits = r.premium.length + r.standards.length;
  const entreprises =
    metierSeul && f.ville && !lieu.inconnu && annuaireACombler(nbInscrits)
      ? entreprisesPourAnnuaire(nbInscrits, await entreprisesDuSecteur(metierSeul, lieu))
      : [];
  const options = optionsAnnuaire(f.metier);
  const cle = ecrireFiltresAnnuaire(f);
  const nbActifs = chipsFiltres(f, nomMetier).length;

  return (
    <>
      <EnTeteParticuliers />
      <div className="border-b border-accent-200 bg-accent-100 px-[clamp(18px,4vw,44px)] py-[clamp(20px,2.6vw,32px)]">
        <div className="mx-auto max-w-[1320px]">
          <div className="mb-4.5 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
            <div className="min-w-0 flex-1 basis-[460px]">
              <h1 className="m-0 mb-2 text-[clamp(24px,3vw,34px)] leading-[1.1]">
                {metierSeul && f.ville
                  ? `${nomMetier(metierSeul)} à ${lieu.nom} : artisans vérifiés près de chez vous`
                  : 'Trouver un artisan vérifié près de chez vous'}
              </h1>
              <p className="m-0 max-w-[58ch] text-[16.5px] leading-[25px] text-neutre-800">
                SIRET et avis contrôlés ; l’assurance vérifiée (décennale ou RC Pro) est signalée
                sur chaque fiche.
                {lieu.inconnu
                  ? ` Lieu « ${f.ville} » introuvable : résultats autour de ${lieu.nom}.`
                  : ''}
              </p>
            </div>
            {/* Vignette orange vers l'espace pro (demande du propriétaire, 28/12/2026). */}
            <Link
              href={routes.pro}
              data-vignette-pro
              className="group flex items-center gap-3 rounded-[16px] border border-pro/30 bg-pro-100 py-3 pr-4 pl-3 text-texte no-underline shadow-sm transition-colors hover:border-pro hover:bg-blanc"
            >
              <span
                aria-hidden="true"
                className="grid size-10 flex-none place-items-center rounded-full bg-pro text-blanc"
              >
                <HammerIcon size={20} weight="bold" />
              </span>
              <span className="grid leading-tight">
                <span className="text-[13px] text-neutre-800">Vous êtes artisan ?</span>
                <span className="text-[16px] font-bold text-pro-700">
                  Devenir artisan partenaire
                </span>
              </span>
              <ArrowRightIcon
                size={18}
                weight="bold"
                aria-hidden="true"
                className="text-pro-700 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          </div>
          <BarreRecherche f={f} />
        </div>
      </div>
      {/* overflow-clip : les filtres collants ne dépassent pas sous le pied de page (peu de résultats). */}
      <main className="mx-auto w-full max-w-[1320px] overflow-clip px-[clamp(18px,4vw,44px)] py-[clamp(20px,2.6vw,32px)] pb-[clamp(40px,5vw,64px)]">
        <div className="mb-4 lg:hidden">
          <PanneauFiltres key={cle} valeurs={f} options={options} nbActifs={nbActifs} />
        </div>
        <div className="grid items-start gap-x-[clamp(22px,3vw,38px)] gap-y-6 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
          <aside
            data-ph-section="filtres"
            className="sticky top-4.5 hidden max-h-[calc(100vh-36px)] min-h-0 flex-col gap-3.5 lg:flex"
          >
            <div className="flex min-h-0 flex-col overflow-hidden rounded-[14px] border border-trait bg-blanc p-4.5">
              <p className="m-0 mb-4 flex-none text-base font-bold">Filtres</p>
              <div className="min-h-0 overflow-y-auto pr-1.5">
                <Filtres key={cle} valeurs={f} options={options} id="colonne" />
              </div>
            </div>
            <div className="flex-none rounded-[14px] bg-accent-2-100 p-4.5">
              <p className="m-0 mb-1.5 text-[15px] font-bold">Vous ne trouvez pas ?</p>
              <p className="m-0 mb-3 text-[13.5px] leading-[21px] text-neutre-800">
                Décrivez votre projet : les artisans disponibles de votre secteur viennent à vous.
              </p>
              <Link
                href={routes.simulateur}
                prefetch={false}
                className={bouton()}
                data-ph="cta-deposer-projet"
              >
                Déposer mon projet
              </Link>
            </div>
          </aside>
          <Resultats f={f} r={r} proches={proches} lieu={lieu.nom} nomMetier={nomMetier} />
        </div>
        {metierSeul && entreprises.length ? (
          <div className="mt-9">
            <EntreprisesProches
              entreprises={entreprises}
              metier={nomMetier(metierSeul)}
              ville={lieu.nom}
              suite={routes.metierVille(metierSeul, lieu.nom)}
            />
          </div>
        ) : null}
        {article ? (
          <ArticleAnnuaire
            article={article}
            {...(prestation
              ? { simulateur: `${routes.simulateur}?prestation=${prestation.id}` as Route }
              : {})}
          />
        ) : null}
      </main>
      <Traceur page="annuaire" />
      <PiedParticuliers />
    </>
  );
}
