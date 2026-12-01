import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { FormulaireProjet } from '@/features/adminProjets/FormulaireProjet';
import { groupesMetiers } from '@/features/pro/metiers';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Nouveau projet à chiffrer' };

/** Back-office › Projets à chiffrer › Nouveau (D95) : créé en brouillon, numéro attribué. */
export default async function NouveauProjet() {
  const s = await pageAdmin('/admin/projets/nouveau', 'projets');
  if (!s.permissions.includes('projets.gerer')) forbidden();
  return (
    <main className="grid gap-5 px-[clamp(16px,3vw,32px)] py-[clamp(20px,3vw,32px)]">
      <h1 className="m-0 text-[clamp(26px,3vw,32px)]">Nouveau projet à chiffrer</h1>
      <FormulaireProjet groupes={groupesMetiers()} />
    </main>
  );
}
