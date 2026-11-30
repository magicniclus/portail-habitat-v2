import { METIER_DU_LOT, structurerDescription, type VuePubliqueProjet } from '@ph/core/projets';
import { cn } from '@ph/ui';
import type { Icon } from '@phosphor-icons/react';
import {
  CheckIcon,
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
import { bande, conteneur, pastille, titre2 } from '@/features/landings/styles';

/** Icône d'un lot d'après son titre (« Électricité », « Placo »…) ; une boîte à outils sinon. */
const ICONES: [RegExp, Icon][] = [
  [/lectri/i, LightningIcon],
  [/placo|cloison/i, WallIcon],
  [/peint/i, PaintRollerIcon],
  [/^sols?$/i, SquaresFourIcon],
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
 * « Le chantier, lot par lot » : une tuile par lot avec son métier, sa quantité clé et ses postes ;
 * une description libre (projet saisi à la main) reste en texte. Puis ce qu'il faut savoir.
 */
export function LotsProjet({ v }: { v: VuePubliqueProjet }) {
  const d = structurerDescription(v.description);
  return (
    <section className={cn(bande, 'bg-neutre-50')}>
      <div className={cn(conteneur, 'grid gap-8')}>
        <div className="grid max-w-[760px] gap-3">
          <span className={cn(pastille, 'mb-0 w-fit bg-blanc')}>
            Projet n°{v.numero} · {v.lieu}
          </span>
          <h2 className={cn(titre2, 'mb-0')}>
            {d.lots.length ? (
              <>
                Le chantier, <span className="accent-editorial">lot par lot</span>
              </>
            ) : (
              'Le projet'
            )}
          </h2>
          {!d.lots.length ? (
            <p className="m-0 text-[clamp(17px,1.6vw,19px)] leading-[1.6] whitespace-pre-line text-neutre-800">
              {d.intro}
            </p>
          ) : null}
        </div>
        {d.lots.length ? (
          <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {d.lots.map((lot, i) => {
              const Icone = icone(lot.titre);
              return (
                <li
                  key={lot.titre}
                  className="relative grid content-start gap-4 overflow-hidden rounded-[20px] border border-trait bg-blanc p-5 shadow-sm"
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-3 right-4 font-serif text-[44px] leading-none text-neutre-200 italic"
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="flex size-12 items-center justify-center rounded-[14px] bg-accent text-blanc shadow-sm">
                    <Icone size={24} weight="bold" aria-hidden="true" />
                  </span>
                  <div className="grid gap-0.5">
                    <h3 className="m-0 text-[21px] leading-[1.2]">{lot.titre}</h3>
                    {METIER_DU_LOT[lot.titre] ? (
                      <p className="m-0 text-[14px] font-semibold text-accent-700">
                        {METIER_DU_LOT[lot.titre]}
                      </p>
                    ) : null}
                  </div>
                  {lot.prix || lot.quantite ? (
                    <p className="m-0 grid gap-1 border-y border-trait py-3">
                      {lot.prix ? (
                        <span className="text-[24px] leading-[1.1] font-bold tracking-[-0.02em]">
                          {lot.prix}
                        </span>
                      ) : null}
                      {lot.quantite ? (
                        <span className="text-[14px] font-semibold text-neutre-700">
                          {lot.quantite}
                        </span>
                      ) : null}
                    </p>
                  ) : null}
                  <ul className="m-0 grid list-none gap-2 p-0">
                    {lot.postes.map((p) => (
                      <li key={p} className="flex items-start gap-2 text-[15px] leading-[22px]">
                        <CheckIcon
                          size={16}
                          weight="bold"
                          aria-hidden="true"
                          className="mt-[3px] flex-none text-accent"
                        />
                        {p}
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ol>
        ) : null}
        {d.conclusion ? (
          <p className="m-0 flex items-start gap-3 rounded-[14px] border border-accent-300 bg-blanc p-4 text-[15px] leading-[24px] font-semibold">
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
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[15px] font-bold">À savoir pour chiffrer :</span>
            {v.pointsCles.map((x) => (
              <span
                key={x}
                className="rounded-pill border border-trait bg-blanc px-3.5 py-2 text-[15px] font-semibold"
              >
                {x}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
