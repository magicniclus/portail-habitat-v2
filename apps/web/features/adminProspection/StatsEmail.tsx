import { formatNombre } from '@ph/core/format';
import { Badge, type Tone } from '@ph/ui';

type Compteurs = Partial<
  Record<'envoyes' | 'delivres' | 'ouverts' | 'clics' | 'rebonds' | 'plaintes', number>
>;

const taux = (n: number, sur: number) => (sur ? (n / sur) * 100 : 0);
const pct = (n: number, sur: number) => (sur ? `${formatNombre(taux(n, sur), 1)} %` : '—');
const ton = (t: number, bon: number, limite: number): Tone =>
  t <= bon ? 'succes' : t <= limite ? 'attention' : 'danger';
const SEUIL_SIGNIFICATIF = 100;

/** Compteurs de la version A : tout ce qui n'est pas la version B. */
const sans = (c: Compteurs, b: Compteurs): Compteurs =>
  Object.fromEntries(
    (['envoyes', 'delivres', 'ouverts', 'clics', 'rebonds', 'plaintes'] as const).map((k) => [
      k,
      Math.max(0, (c[k] ?? 0) - (b[k] ?? 0)),
    ]),
  );

function LigneAB({ nom, c }: { nom: string; c: Compteurs }) {
  const e = c.envoyes ?? 0;
  return (
    <tr className="border-t border-neutre-300">
      <th scope="row" className="py-1 pr-2 text-left font-semibold">
        {nom}
      </th>
      <td className="py-1 text-right tabular-nums">{formatNombre(e)}</td>
      <td className="py-1 text-right tabular-nums">{pct(c.ouverts ?? 0, e)}</td>
      <td className="py-1 text-right tabular-nums">{pct(c.clics ?? 0, e)}</td>
    </tr>
  );
}

/** Chiffres d'un email : partis, ouvertures (indicatives), clics, erreurs, spam ; A contre B si test en cours. */
export function StatsEmail({ c, b }: { c: Compteurs | undefined; b?: Compteurs | undefined }) {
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
  const a = b ? sans(c ?? {}, b) : undefined;
  const assez =
    a && b && (a.envoyes ?? 0) >= SEUIL_SIGNIFICATIF && (b.envoyes ?? 0) >= SEUIL_SIGNIFICATIF;
  return (
    <div className="grid gap-3">
      <dl className="m-0 grid grid-cols-5 gap-2 text-center">
        {cases.map(([l, v, t]) => (
          <div key={l} className="grid gap-0.5">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-neutre-700">
              {l}
            </dt>
            <dd className="m-0 text-lg font-bold tabular-nums text-neutre-900">{v}</dd>
            {t ? (
              <Badge tone={t}>
                {t === 'succes' ? 'Sain' : t === 'attention' ? 'Surveiller' : 'Haut'}
              </Badge>
            ) : null}
          </div>
        ))}
      </dl>
      {a && b ? (
        <div className="grid gap-1">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-neutre-700">
                <th scope="col" className="pr-2 font-semibold">
                  Test A/B
                </th>
                <th scope="col" className="text-right font-semibold">
                  Partis
                </th>
                <th scope="col" className="text-right font-semibold">
                  Ouverts
                </th>
                <th scope="col" className="text-right font-semibold">
                  Clics
                </th>
              </tr>
            </thead>
            <tbody>
              <LigneAB nom="Objet A" c={a} />
              <LigneAB nom="Objet B" c={b} />
            </tbody>
          </table>
          <p className="m-0 text-xs text-neutre-700">
            {assez
              ? 'Comparez les clics : ils sont fiables. Gardez la version qui en obtient le plus.'
              : `Trop tôt pour conclure : attendez au moins ${SEUIL_SIGNIFICATIF} envois par version.`}
          </p>
        </div>
      ) : null}
    </div>
  );
}
