import { LANDING_PROJETS as L } from '@ph/core/projets';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageListeProjets } from '@/features/projetsPublics/PageListeProjets';
import { maintenantServeur } from '@/server/adminLectures';
import { flagActif } from '@/server/flags';
import { projetsPublies } from '@/server/projets';

// Rendue à chaque visite : projets publiés et places restantes toujours à jour.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: L.titre },
  description: L.description,
  alternates: { canonical: '/pro/projets' },
};

type Params = Promise<Record<string, string | string[] | undefined>>;
const un = (v: string | string[] | undefined) =>
  typeof v === 'string' && /^[a-z0-9-]{1,40}$/i.test(v) ? v : undefined;

/** Liste des projets, filtrée par l'URL (`?dept=33&metier=chauffagiste`). */
export default async function PageProjets({ searchParams }: { searchParams: Params }) {
  if (!(await flagActif('projetsGratuits'))) notFound();
  const p = await searchParams;
  const { vues } = await projetsPublies();
  const metier = un(p.metier);
  const dept = un(p.dept);
  return (
    <PageListeProjets
      vues={vues}
      maintenant={maintenantServeur()}
      {...(metier ? { metier } : {})}
      {...(dept ? { dept } : {})}
    />
  );
}
