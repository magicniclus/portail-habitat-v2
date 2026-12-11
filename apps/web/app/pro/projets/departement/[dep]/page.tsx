import { NOMS_DEPARTEMENTS, nomDepartement } from '@ph/core/geo';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageListeProjets } from '@/features/projetsPublics/PageListeProjets';
import { maintenantServeur } from '@/server/adminLectures';
import { flagActif } from '@/server/flags';
import { projetsPublies } from '@/server/projets';

// Rendue à chaque visite, comme la liste : places restantes toujours à jour.
export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ dep: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { dep } = await params;
  const nom = nomDepartement(dep);
  return {
    title: { absolute: `Projets de travaux en ${nom} · artisans | Portail Travaux` },
    description: `Des clients cherchent un artisan en ${nom}. Proposez-vous gratuitement, 0 % de commission : le client reçoit votre fiche et vous appelle directement.`,
    alternates: { canonical: `/pro/projets/departement/${dep}` },
  };
}

/** Projets d'un département (référencement) : mêmes cartes, filtre Métier seulement. */
export default async function PageProjetsDepartement({ params, searchParams }: Props) {
  if (!(await flagActif('projetsGratuits'))) notFound();
  const { dep } = await params;
  if (!(dep in NOMS_DEPARTEMENTS)) notFound();
  const m = (await searchParams).metier;
  const metier = typeof m === 'string' && /^[a-z0-9-]{1,40}$/.test(m) ? m : undefined;
  const { vues } = await projetsPublies();
  return (
    <PageListeProjets
      vues={vues.filter((v) => v.departement === dep)}
      maintenant={maintenantServeur()}
      departementFixe={dep}
      nomDepartement={nomDepartement(dep)}
      {...(metier ? { metier } : {})}
    />
  );
}
