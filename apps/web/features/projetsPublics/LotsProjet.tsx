import { structurerDescription, type VuePubliqueProjet } from '@ph/core/projets';
import { cn } from '@ph/ui';
import {
  CheckCircleIcon,
  FanIcon,
  FireIcon,
  HammerIcon,
  HouseLineIcon,
  InfoIcon,
  LightningIcon,
  PaintRollerIcon,
  SnowflakeIcon,
  SolarPanelIcon,
  SquaresFourIcon,
  StackIcon,
  ToolboxIcon,
  WallIcon,
} from '@phosphor-icons/react/ssr';
import type { Icon } from '@phosphor-icons/react';
import { bande, conteneur, pastille, titre2 } from '@/features/landings/styles';

/** Icône d'un lot d'après son titre (« Électricité », « Placo »…) ; une boîte à outils sinon. */
const ICONES: [RegExp, Icon][] = [
  [/lectri/i, LightningIcon],
  [/placo|cloison/i, WallIcon],
  [/peint/i, PaintRollerIcon],
  [/sol/i, SquaresFourIcon],
  [/couvert|toit/i, HouseLineIcon],
  [/charpent/i, StackIcon],
  [/ma[çc]on/i, HammerIcon],
  [/pompe|chauff/i, FireIcon],
  [/isol/i, SnowflakeIcon],
  [/solaire|panneau/i, SolarPanelIcon],
  [/ventil|vmc/i, FanIcon],
];
const icone = (titre: string) => ICONES.find(([r]) => r.test(titre))?.[1] ?? ToolboxIcon;

/**
 * « Le détail des travaux » : le logement, puis une carte par lot avec ses postes (description
 * importée), ou le texte libre ; ce qu'il faut savoir pour chiffrer en pastilles.
 */
export function LotsProjet({ v }: { v: VuePubliqueProjet }) {
  const d = structurerDescription(v.description);
  return (
    <section className={cn(bande, 'bg-blanc')}>
      <div className={cn(conteneur, 'grid gap-8')}>
        <div className="grid max-w-[760px] gap-3">
          <span className={cn(pastille, 'mb-0 w-fit')}>Le projet</span>
          <h2 className={cn(titre2, 'mb-0')}>Le détail des travaux</h2>
          {d.intro ? (
            <p className="m-0 text-[clamp(17px,1.6vw,19px)] leading-[1.6] whitespace-pre-line text-neutre-800">
              {d.intro}
            </p>
          ) : null}
        </div>
        {d.lots.length ? (
          <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {d.lots.map((lot) => {
              const Icone = icone(lot.titre);
              return (
                <li
                  key={lot.titre}
                  className="grid content-start gap-4 rounded-[18px] border border-trait bg-blanc p-5 shadow-sm transition-[border-color,box-shadow] hover:border-accent-300 hover:shadow-md"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex size-11 flex-none items-center justify-center rounded-[12px] bg-accent text-blanc">
                      <Icone size={22} weight="bold" aria-hidden="true" />
                    </span>
                    <h3 className="m-0 text-[19px]">{lot.titre}</h3>
                  </span>
                  <ul className="m-0 grid list-none gap-2.5 p-0">
                    {lot.postes.map((p) => (
                      <li key={p} className="flex items-start gap-2.5 text-[15.5px] leading-[23px]">
                        <CheckCircleIcon
                          size={20}
                          weight="fill"
                          aria-hidden="true"
                          className="mt-px flex-none text-accent"
                        />
                        {p}
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        ) : null}
        {d.conclusion ? (
          <p className="m-0 flex items-start gap-3 rounded-[14px] border border-accent-300 bg-accent-100 p-4 text-[15px] leading-[24px] font-semibold">
            <InfoIcon
              size={22}
              weight="bold"
              aria-hidden="true"
              className="flex-none text-accent-700"
            />
            {d.conclusion}
          </p>
        ) : null}
        {v.pointsCles.length ? (
          <div className="grid gap-3">
            <h3 className="m-0 text-lg">À savoir pour chiffrer</h3>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {v.pointsCles.map((x) => (
                <li
                  key={x}
                  className="rounded-pill border border-trait bg-neutre-50 px-3.5 py-2 text-[15px] font-semibold"
                >
                  {x}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <p className="m-0 text-sm text-neutre-700">{v.origine}.</p>
      </div>
    </section>
  );
}
