import { lireProjetEquipe } from '@ph/firebase/projets';
import type { Metadata } from 'next';
import { forbidden, notFound } from 'next/navigation';
import { FormulaireProjet } from '@/features/adminProjets/FormulaireProjet';
import { groupesMetiers } from '@/features/pro/metiers';
import { dbProjets } from '@/server/projets';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Modifier le projet' };

const euros = (c: number | undefined) => (c === undefined ? undefined : Math.round(c / 100));

/** Back-office › Projets à chiffrer › Modifier (D95). */
export default async function ModifierProjet({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await pageAdmin(`/admin/projets/${id}/modifier`, 'projets');
  if (!s.permissions.includes('projets.gerer')) forbidden();
  const f = await lireProjetEquipe(dbProjets(), id);
  if (!f) notFound();
  const { projet: p, client: c } = f;
  const tel = (c?.telephone as string | undefined)?.replace(/^\+33/, '0');
  return (
    <main className="grid gap-5 px-[clamp(16px,3vw,32px)] py-[clamp(20px,3vw,32px)]">
      <h1 className="m-0 text-[clamp(26px,3vw,32px)]">Modifier le projet n°{p.numero}</h1>
      <FormulaireProjet
        groupes={groupesMetiers()}
        initial={{
          projetId: p.id,
          origine: p.origine,
          ...(p.demandeId ? { demandeId: p.demandeId } : {}),
          titre: p.titre,
          description: p.description,
          metier: p.metier,
          metiersSecondaires: [...p.metiersSecondaires],
          pointsCles: [...p.pointsCles],
          ville: p.ville,
          codePostal: p.codePostal,
          budgetMinEuros: euros(p.budgetMinCentimes),
          budgetMaxEuros: euros(p.budgetMaxCentimes),
          delai: p.delai,
          surfaceM2: p.surfaceM2,
          client: {
            nom: (c?.nom as string | undefined) ?? '',
            email: c?.email as string | undefined,
            telephone: tel,
            adresse: c?.adresse as string | undefined,
            notes: c?.notes as string | undefined,
          },
        }}
      />
    </main>
  );
}
