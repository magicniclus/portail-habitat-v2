import { trait } from './outilsMaison';

/** Fenêtres et mobilier de la maison en coupe (décor neutre, jamais animé). */
export function MobilierMaison() {
  return (
    <>
      {/* Fenêtres */}
      <g className={trait}>
        <rect x="298" y="362" width="74" height="56" rx="3" className="fill-accent-100/60" />
        <path d="M335 362 V418 M298 390 H372" className="fill-none" />
        <rect x="592" y="358" width="62" height="50" rx="3" className="fill-accent-100/60" />
        <path d="M623 358 V408" className="fill-none" />
      </g>
      {/* Mobilier */}
      <g className={trait}>
        <rect x="384" y="428" width="76" height="30" rx="8" className="fill-neutre-300" />
        <rect x="390" y="416" width="64" height="18" rx="7" className="fill-neutre-200" />
        <rect x="586" y="420" width="80" height="38" rx="3" className="fill-neutre-200" />
        <rect x="586" y="414" width="80" height="8" rx="2" className="fill-neutre-300" />
        <rect x="296" y="300" width="96" height="22" rx="6" className="fill-neutre-200" />
        <rect x="300" y="292" width="26" height="12" rx="4" className="fill-blanc" />
      </g>
    </>
  );
}
