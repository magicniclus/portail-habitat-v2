import { jourIso } from '@ph/core/format';
import type { Metadata } from 'next';
import { forbidden } from 'next/navigation';
import { FormulaireImport } from '@/features/adminProjets/FormulaireImport';
import { maintenantServeur } from '@/server/adminLectures';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Importer des projets à chiffrer' };

/** Back-office › Projets à chiffrer › Importer (D95) : lignes collées → brouillons. */
export default async function ImporterProjets() {
  const s = await pageAdmin('/admin/projets/importer', 'projets');
  if (!s.permissions.includes('projets.gerer')) forbidden();
  return (
    <main className="grid max-w-[960px] gap-5 px-[clamp(16px,3vw,32px)] py-[clamp(20px,3vw,32px)]">
      <div>
        <h1 className="m-0 text-[clamp(26px,3vw,32px)]">Importer des projets</h1>
        <p className="m-0 text-sm text-neutre-800">
          Un brouillon par ligne : titre, description et métiers sont déduits des travaux ; nom,
          email et téléphone restent privés. Chaque projet se modifie ensuite avant publication.
        </p>
      </div>
      <FormulaireImport aujourdhui={jourIso(maintenantServeur())} />
    </main>
  );
}
