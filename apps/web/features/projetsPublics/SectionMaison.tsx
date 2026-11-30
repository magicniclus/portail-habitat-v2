import { METIER_DU_LOT, structurerDescription, type VuePubliqueProjet } from '@ph/core/projets';
import { cn } from '@ph/ui';
import { bande, conteneur, pastille, titre2 } from '@/features/landings/styles';
import { MaisonTravaux, type PartieMaison } from './MaisonTravaux';

/** Lot de la description → partie de la maison. */
const PAR_LOT: [RegExp, PartieMaison][] = [
  [/lectri/i, 'electricite'],
  [/placo|cloison/i, 'placo'],
  [/peint/i, 'peinture'],
  [/^sols?$/i, 'sols'],
  [/couvert|toit/i, 'couverture'],
  [/charpent/i, 'charpente'],
  [/ma[çc]on/i, 'maconnerie'],
  [/pompe/i, 'pac'],
  [/chauff/i, 'chauffage'],
  [/isol/i, 'isolation'],
  [/solaire|panneau/i, 'solaire'],
  [/ventil|vmc/i, 'ventilation'],
];

/** Sans lots (projet saisi à la main) : les métiers du projet. */
const PAR_METIER: Record<string, PartieMaison> = {
  electricien: 'electricite',
  plaquiste: 'placo',
  platrier: 'placo',
  peintre: 'peinture',
  solier: 'sols',
  carreleur: 'sols',
  couvreur: 'couverture',
  charpentier: 'charpente',
  macon: 'maconnerie',
  chauffagiste: 'chauffage',
  isolation: 'isolation',
  enr: 'solaire',
};

/**
 * « Les travaux sur la maison » : la maison en coupe avec chaque partie concernée en couleur et
 * numérotée comme les lots, et la légende à côté. Rien si le projet ne touche aucune partie connue.
 */
export function SectionMaison({ v }: { v: VuePubliqueProjet }) {
  const d = structurerDescription(v.description);
  const legende: { n: number; titre: string; detail: string | undefined }[] = [];
  const parties = new Map<PartieMaison, number>();
  if (d.lots.length)
    d.lots.forEach((lot, i) => {
      const p = PAR_LOT.find(([r]) => r.test(lot.titre))?.[1];
      if (p && !parties.has(p)) parties.set(p, i + 1);
      legende.push({ n: i + 1, titre: lot.titre, detail: lot.prix ?? METIER_DU_LOT[lot.titre] });
    });
  else
    v.metiersIds.forEach((id, i) => {
      const p = PAR_METIER[id];
      if (p && !parties.has(p)) {
        parties.set(p, parties.size + 1);
        legende.push({
          n: parties.size,
          titre: [v.metier, ...v.metiersSecondaires][i] ?? id,
          detail: undefined,
        });
      }
    });
  if (!parties.size) return null;
  return (
    <section className={cn(bande, 'bg-blanc')}>
      <div
        className={cn(
          conteneur,
          'grid items-center gap-[clamp(24px,4vw,56px)] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]',
        )}
      >
        <div className="rounded-[24px] border border-trait bg-[linear-gradient(180deg,var(--accent-100)_0%,var(--color-blanc)_70%)] p-[clamp(12px,2vw,24px)]">
          <MaisonTravaux parties={parties} />
        </div>
        <div className="grid content-start gap-5">
          <div className="grid gap-3">
            <span className={cn(pastille, 'mb-0 w-fit')}>Projet n°{v.numero}</span>
            <h2 className={cn(titre2, 'mb-0')}>
              Ce qu’il y a <span className="accent-editorial">à faire</span>
            </h2>
          </div>
          <ol className="m-0 grid list-none gap-2 p-0">
            {legende.map((l) => (
              <li
                key={l.n}
                className="flex items-center gap-3 rounded-[12px] border border-trait bg-blanc px-3 py-2.5"
              >
                <span className="flex size-8 flex-none items-center justify-center rounded-full bg-accent text-[14px] font-bold text-blanc">
                  {l.n}
                </span>
                <span className="min-w-0 flex-1 font-semibold">{l.titre}</span>
                {l.detail ? <span className="text-[14px] text-neutre-700">{l.detail}</span> : null}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
