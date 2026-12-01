import { peut } from '@ph/core/equipe';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { groupesMetiers } from '@/features/pro/metiers';
import { FormulaireConfier } from '@/features/projetsPro/FormulaireConfier';
import { routes } from '@/lib/routes';
import { flagActif } from '@/server/flags';
import { sessionPro } from '@/server/sessionPro';

export const metadata: Metadata = { title: 'Confier un projet', robots: { index: false } };

/** Espace pro › Confier un projet (PROJETS §7) : gratuit, relu par l'équipe avant publication. */
export default async function ConfierProjet() {
  if (!(await flagActif('projetsGratuits'))) notFound();
  const s = await sessionPro(`${routes.proProjets}/confier`);
  const active = s.espace.active;
  if (!active || !peut(active.membre, 'demandes.repondre')) redirect(routes.proTableauDeBord);
  return (
    <main className="grid gap-5 px-[clamp(16px,3vw,32px)] pt-[clamp(20px,3vw,32px)] pb-12">
      <div>
        <h1 className="m-0 mb-1.5 text-[clamp(26px,3vw,34px)] leading-[1.1]">Confier un projet</h1>
        <p className="m-0 max-w-[70ch] text-base text-neutre-800">
          Un client vous demande des travaux hors de votre métier ? Décrivez-les : nous trouvons des
          entreprises partenaires, nous filtrons leurs réponses et vous choisissez. Gratuit pour
          vous ; seul le partenaire retenu verse 5 % du montant signé.
        </p>
      </div>
      <FormulaireConfier groupes={groupesMetiers()} />
    </main>
  );
}
