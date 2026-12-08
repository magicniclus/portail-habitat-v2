import { formatNombre } from '@ph/core/format';
import { Badge, type Tone } from '@ph/ui';

type Compteurs = Partial<
  Record<'envoyes' | 'delivres' | 'ouverts' | 'clics' | 'rebonds' | 'plaintes', number>
>;

const taux = (n: number, sur: number) => (sur ? (n / sur) * 100 : 0);
const pct = (n: number, sur: number) => (sur ? `${formatNombre(taux(n, sur), 1)} %` : '—');
const ton = (t: number, bon: number, limite: number): Tone =>
  t <= bon ? 'succes' : t <= limite ? 'attention' : 'danger';

/** Chiffres d'un email : partis, ouvertures (indicatives), clics, erreurs, spam. */
export function StatsEmail({ c }: { c: Compteurs | undefined }) {
  const envoyes = c?.envoyes ?? 0;
  if (!envoyes)
    return <p className="m-0 text-sm text-neutre-700">Pas encore envoyé : aucun chiffre.</p>;
  const cases: [string, string, Tone?][] = [
    ['Partis', formatNombre(envoyes)],
    ['Ouverts', pct(c?.ouverts ?? 0, envoyes)],
    ['Clics', pct(c?.clics ?? 0, envoyes)],
    ['Erreurs', pct(c?.rebonds ?? 0, envoyes), ton(taux(c?.rebonds ?? 0, envoyes), 2, 5)],
    ['Spam', pct(c?.plaintes ?? 0, envoyes), ton(taux(c?.plaintes ?? 0, envoyes), 0.1, 0.3)],
  ];
  return (
    <dl className="m-0 grid grid-cols-5 gap-2 text-center">
      {cases.map(([l, v, t]) => (
        <div key={l} className="grid gap-0.5">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-neutre-700">{l}</dt>
          <dd className="m-0 text-lg font-bold tabular-nums text-neutre-900">{v}</dd>
          {t ? (
            <Badge tone={t}>
              {t === 'succes' ? 'Sain' : t === 'attention' ? 'Surveiller' : 'Haut'}
            </Badge>
          ) : null}
        </div>
      ))}
    </dl>
  );
}
