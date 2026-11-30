import { METIER_DU_LOT } from '@ph/core/projets';
import type { Icon } from '@phosphor-icons/react';
import {
  CaretDownIcon,
  CheckIcon,
  FanIcon,
  FireIcon,
  HammerIcon,
  HouseLineIcon,
  LightningIcon,
  PaintRollerIcon,
  SnowflakeIcon,
  SolarPanelIcon,
  SquaresFourIcon,
  StackIcon,
  ToolboxIcon,
  WallIcon,
} from '@phosphor-icons/react/ssr';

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

/**
 * Un lot du projet, repliable : numéro (le même que sur la maison), icône, métier, fourchette HT ;
 * ouvert, sa surface et ses postes.
 */
export function LotDetaille({
  n,
  lot,
  ouvert = false,
}: {
  n: number;
  lot: { titre: string; postes: string[]; quantite?: string; prix?: string };
  ouvert?: boolean;
}) {
  const Icone = ICONES.find(([r]) => r.test(lot.titre))?.[1] ?? ToolboxIcon;
  const metier = METIER_DU_LOT[lot.titre];
  return (
    <details
      open={ouvert}
      className="group rounded-[16px] border border-trait bg-blanc shadow-sm open:border-accent-300"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-3.5 py-2.5 [&::-webkit-details-marker]:hidden">
        <span className="relative flex size-10 flex-none items-center justify-center rounded-[12px] bg-accent text-blanc">
          <Icone size={20} weight="bold" aria-hidden="true" />
          <span className="absolute -top-1.5 -left-1.5 flex size-5 items-center justify-center rounded-full bg-nuit text-[11px] font-bold text-blanc">
            {n}
          </span>
        </span>
        <span className="grid min-w-0 flex-1">
          <span className="font-bold">{lot.titre}</span>
          {metier ? <span className="text-[13px] text-accent-700">{metier}</span> : null}
        </span>
        {lot.prix ? (
          <span className="text-right text-[15px] font-bold whitespace-nowrap">{lot.prix}</span>
        ) : null}
        <CaretDownIcon
          size={16}
          weight="bold"
          aria-hidden="true"
          className="flex-none text-neutre-700 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="grid gap-2 border-t border-trait px-3.5 py-3">
        {lot.quantite ? (
          <p className="m-0 text-[14px] font-semibold text-neutre-700">Surface : {lot.quantite}</p>
        ) : null}
        <ul className="m-0 grid list-none gap-1.5 p-0">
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
      </div>
    </details>
  );
}
