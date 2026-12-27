/** Barre « Fiche remplie à X % » (texte lu par les lecteurs d'écran, barre décorative). */
export function BarreProgression({ pourcent, clair }: { pourcent: number; clair?: boolean }) {
  return (
    <div className="grid min-w-[140px] flex-1 gap-1">
      <span className={`text-[13px] ${clair ? 'opacity-90' : 'text-neutre-800'}`}>
        Fiche remplie à {pourcent} %
      </span>
      <span
        aria-hidden="true"
        className={`h-2 overflow-hidden rounded-pill ${clair ? 'bg-blanc/20' : 'bg-neutre-200'}`}
      >
        <span className="block h-full bg-accent" style={{ width: `${pourcent}%` }} />
      </span>
    </div>
  );
}
