import { formatNombre } from '@ph/core/format';

const pct = (n: number, sur: number) => (sur ? `${formatNombre((n / sur) * 100, 1)} %` : '—');
const jourCourt = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export interface EtapeEntonnoir {
  libelle: string;
  valeur: number;
  /** Nombre de départ du pourcentage affiché (étape précédente). */
  sur?: number;
}

/** Entonnoir en barres horizontales : de la fiche recensée à l'artisan validé. */
export function Entonnoir({ etapes }: { etapes: EtapeEntonnoir[] }) {
  const max = Math.max(1, ...etapes.map((e) => e.valeur));
  return (
    <ol className="m-0 grid list-none gap-2.5 p-0">
      {etapes.map((e, i) => (
        <li key={e.libelle} className="grid gap-1">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-neutre-800">{e.libelle}</span>
            <span className="tabular-nums">
              <strong>{formatNombre(e.valeur)}</strong>
              {i > 0 && e.sur !== undefined ? (
                <span className="ml-2 text-neutre-700">{pct(e.valeur, e.sur)}</span>
              ) : null}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-pill bg-neutre-100" aria-hidden>
            <div
              className="h-full rounded-pill bg-accent-600"
              style={{ width: `${Math.max(e.valeur ? 2 : 0, (e.valeur / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

export interface PointJour {
  jour: string;
  envoyes: number;
  ouverts: number;
  clics: number;
}

/** Barres des emails partis par jour, avec la part ouverte et cliquée en couleur. Texte alternatif lisible. */
export function CourbeJours({ jours }: { jours: PointJour[] }) {
  const ordre = [...jours].reverse();
  const max = Math.max(1, ...ordre.map((j) => j.envoyes));
  const H = 120;
  const L = 28;
  return (
    <figure className="m-0 grid gap-2">
      <svg
        viewBox={`0 0 ${ordre.length * L} ${H + 20}`}
        role="img"
        aria-label={`Emails partis, ouverts et cliqués sur ${ordre.length} jours`}
        className="h-auto w-full"
      >
        {ordre.map((j, i) => {
          const h = (j.envoyes / max) * H;
          const ho = (j.ouverts / max) * H;
          const hc = (j.clics / max) * H;
          const x = i * L + 4;
          return (
            <g key={j.jour}>
              <rect x={x} y={H - h} width={L - 8} height={h} rx={3} className="fill-neutre-200" />
              <rect x={x} y={H - ho} width={L - 8} height={ho} rx={3} className="fill-accent-400" />
              <rect x={x} y={H - hc} width={L - 8} height={hc} rx={3} className="fill-accent-700" />
              <text
                x={x + (L - 8) / 2}
                y={H + 14}
                textAnchor="middle"
                className="fill-neutre-700 text-[8px]"
              >
                {jourCourt(j.jour)}
              </text>
              <title>
                {`${jourCourt(j.jour)} : ${j.envoyes} partis, ${j.ouverts} ouverts, ${j.clics} clics`}
              </title>
            </g>
          );
        })}
      </svg>
      <figcaption className="flex flex-wrap gap-4 text-xs text-neutre-700">
        {[
          ['bg-neutre-200', 'Partis'],
          ['bg-accent-400', 'Ouverts'],
          ['bg-accent-700', 'Clics'],
        ].map(([c, l]) => (
          <span key={l} className="inline-flex items-center gap-1.5">
            <span className={`size-2.5 rounded-sm ${c}`} aria-hidden />
            {l}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
