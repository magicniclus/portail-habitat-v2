import { cn } from '@ph/ui';
import { trait, type OutilsDessin } from './outilsMaison';

/** Fenêtres (menuiseries, en couleur si elles sont au projet) et mobilier neutre de la maison. */
export function MobilierMaison({ d }: { d: OutilsDessin }) {
  const { actif, zone } = d;
  const dormant = actif('menuiserie') ? 'stroke-accent [stroke-width:2.5]' : trait;
  return (
    <>
      {/* Fenêtres : dormants, ouvrants et vitrage */}
      <rect
        x="298"
        y="362"
        width="74"
        height="56"
        rx="3"
        className={zone('menuiserie', 'fill-accent-100/60')}
      />
      <path d="M335 362 V418 M298 390 H372" className={cn('fill-none', dormant)} />
      <rect
        x="600"
        y="356"
        width="56"
        height="44"
        rx="3"
        className={zone('menuiserie', 'fill-accent-100/60')}
      />
      <path d="M628 356 V400" className={cn('fill-none', dormant)} />
      <rect
        x="520"
        y="268"
        width="30"
        height="26"
        rx="3"
        className={zone('menuiserie', 'fill-accent-100/60')}
      />
      {/* Mobilier : canapé, lit */}
      <g className={trait}>
        <rect x="384" y="428" width="76" height="30" rx="8" className="fill-neutre-300" />
        <rect x="390" y="416" width="64" height="18" rx="7" className="fill-neutre-200" />
        <rect x="296" y="300" width="96" height="22" rx="6" className="fill-neutre-200" />
        <rect x="300" y="292" width="26" height="12" rx="4" className="fill-blanc" />
      </g>
    </>
  );
}
