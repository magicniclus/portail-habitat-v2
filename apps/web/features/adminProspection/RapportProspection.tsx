import { formatNombre } from '@ph/core/format';
import {
  LIBELLES_MODELE_PROSPECTION,
  PERIODES_RAPPORT,
  tauxPct,
  totaux,
  type JourRapport,
  type PeriodeRapport,
} from '@ph/core/prospection';
import type { Route } from 'next';
import { Fragment } from 'react';
import Link from 'next/link';

type Compteurs = Partial<
  Record<'envoyes' | 'delivres' | 'ouverts' | 'clics' | 'rebonds' | 'plaintes', number>
>;

const pct = (n: number, sur: number) => {
  const t = tauxPct(n, sur);
  return t === null ? '—' : `${formatNombre(t, 1)} %`;
};
const jourCourt = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

function Tuile({ libelle, valeur, detail }: { libelle: string; valeur: string; detail: string }) {
  return (
    <div className="grid gap-1 rounded-xl border border-neutre-300 bg-white p-4 shadow-sm">
      <p className="m-0 text-xs font-semibold uppercase tracking-wide text-neutre-700">{libelle}</p>
      <p className="m-0 text-3xl font-bold tabular-nums text-neutre-900">{valeur}</p>
      <p className="m-0 text-xs text-neutre-700">{detail}</p>
    </div>
  );
}

/** Barres des envois par jour : partis (gris), ouverts, clics. Axe gradué, étiquettes espacées. */
function BarresJours({ jours }: { jours: readonly JourRapport[] }) {
  const max = Math.max(1, ...jours.map((j) => j.envoyes));
  // Sans doublon : avec très peu d'envois, plusieurs paliers tombent sur la même valeur.
  const graduation = [...new Set([0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f)))];
  const L = 24;
  const H = 160;
  const G = 34;
  const pas = Math.ceil(jours.length / 12);
  return (
    <figure className="m-0 grid gap-2">
      <svg
        viewBox={`0 0 ${G + jours.length * L} ${H + 24}`}
        role="img"
        aria-label={`Emails partis, ouverts et cliqués sur ${jours.length} jours`}
        className="h-auto w-full"
      >
        {graduation.map((v) => {
          const y = H - (v / max) * H;
          return (
            <g key={v}>
              <line x1={G} x2={G + jours.length * L} y1={y} y2={y} className="stroke-neutre-200" />
              <text x={G - 4} y={y + 3} textAnchor="end" className="fill-neutre-700 text-[9px]">
                {v}
              </text>
            </g>
          );
        })}
        {jours.map((j, i) => {
          const x = G + i * L + 3;
          const l = L - 6;
          const h = (v: number) => (v / max) * H;
          return (
            <g key={j.jour}>
              <rect
                x={x}
                y={H - h(j.envoyes)}
                width={l}
                height={h(j.envoyes)}
                rx={2}
                className="fill-neutre-300"
              />
              <rect
                x={x}
                y={H - h(j.ouverts)}
                width={l}
                height={h(j.ouverts)}
                rx={2}
                className="fill-accent-400"
              />
              <rect
                x={x}
                y={H - h(j.clics)}
                width={l}
                height={h(j.clics)}
                rx={2}
                className="fill-accent-700"
              />
              {i % pas === 0 ? (
                <text
                  x={x + l / 2}
                  y={H + 14}
                  textAnchor="middle"
                  className="fill-neutre-700 text-[9px]"
                >
                  {jourCourt(j.jour)}
                </text>
              ) : null}
              <title>{`${jourCourt(j.jour)} : ${j.envoyes} partis, ${j.ouverts} ouverts, ${j.clics} clics`}</title>
            </g>
          );
        })}
      </svg>
      <figcaption className="flex flex-wrap gap-4 text-xs text-neutre-700">
        {[
          ['bg-neutre-300', 'Partis'],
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

/** Rapports de la prospection : période au choix, tuiles de taux, barres par jour, détail par email. */
export function RapportProspection({
  jours,
  periode,
  parModele,
}: {
  jours: readonly JourRapport[];
  periode: PeriodeRapport;
  parModele: Record<string, Compteurs>;
}) {
  const t = totaux(jours);
  const lignes = Object.keys(LIBELLES_MODELE_PROSPECTION).flatMap((nom) => {
    const c = parModele[nom];
    if (!c?.envoyes) return [];
    const b = parModele[`${nom}:B`];
    const a = b
      ? {
          envoyes: Math.max(0, (c.envoyes ?? 0) - (b.envoyes ?? 0)),
          ouverts: Math.max(0, (c.ouverts ?? 0) - (b.ouverts ?? 0)),
          clics: Math.max(0, (c.clics ?? 0) - (b.clics ?? 0)),
        }
      : null;
    return [{ nom, c, a, b }];
  });
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-xl">Rapports</h2>
        <nav
          aria-label="Période"
          className="flex gap-1 rounded-full border border-neutre-300 bg-white p-1"
        >
          {PERIODES_RAPPORT.map((p) => (
            <Link
              key={p}
              href={`/admin/prospection/rapports?jours=${p}` as Route}
              aria-current={p === periode ? 'page' : undefined}
              className="grid min-h-11 min-w-16 place-items-center rounded-full px-3 text-sm font-semibold text-neutre-800 no-underline aria-[current=page]:bg-accent-100 aria-[current=page]:text-neutre-900"
            >
              {p} jours
            </Link>
          ))}
        </nav>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Tuile libelle="Envoyés" valeur={formatNombre(t.envoyes)} detail={`sur ${periode} jours`} />
        <Tuile
          libelle="Délivrés"
          valeur={pct(t.delivres, t.envoyes)}
          detail={`${formatNombre(t.delivres)} emails`}
        />
        <Tuile
          libelle="Ouverts"
          valeur={pct(t.ouverts, t.envoyes)}
          detail={`${formatNombre(t.ouverts)} · indicatif`}
        />
        <Tuile
          libelle="Clics"
          valeur={pct(t.clics, t.envoyes)}
          detail={`${formatNombre(t.clics)} · fiable`}
        />
        <Tuile
          libelle="Erreurs"
          valeur={pct(t.rebonds, t.envoyes)}
          detail={`${formatNombre(t.rebonds)} adresses`}
        />
        <Tuile
          libelle="Spam"
          valeur={pct(t.plaintes, t.envoyes)}
          detail={`${formatNombre(t.plaintes)} plaintes`}
        />
      </div>
      <section className="grid gap-3 rounded-xl border border-neutre-300 bg-white p-4 shadow-sm">
        <h3 className="m-0 text-base">Envois par jour</h3>
        {t.envoyes === 0 ? (
          <p className="m-0 text-sm text-neutre-700">Aucun email parti sur cette période.</p>
        ) : null}
        <BarresJours jours={jours} />
      </section>
      <section className="grid gap-3 rounded-xl border border-neutre-300 bg-white p-4 shadow-sm">
        <h3 className="m-0 text-base">Par email de la séquence</h3>
        {lignes.length === 0 ? (
          <p className="m-0 text-sm text-neutre-700">Pas encore envoyé : aucun chiffre.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-neutre-700">
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Email
                  </th>
                  <th scope="col" className="py-2 text-right font-semibold">
                    Envoyés
                  </th>
                  <th scope="col" className="py-2 text-right font-semibold">
                    Ouverts
                  </th>
                  <th scope="col" className="py-2 text-right font-semibold">
                    Clics
                  </th>
                  <th scope="col" className="py-2 text-right font-semibold">
                    Erreurs
                  </th>
                  <th scope="col" className="py-2 text-right font-semibold">
                    Spam
                  </th>
                </tr>
              </thead>
              <tbody>
                {lignes.map(({ nom, c, a, b }) => (
                  <Fragment key={nom}>
                    <tr className="border-t border-neutre-300">
                      <th scope="row" className="py-2 pr-3 text-left font-semibold">
                        {LIBELLES_MODELE_PROSPECTION[nom]}
                      </th>
                      <td className="py-2 text-right tabular-nums">
                        {formatNombre(c.envoyes ?? 0)}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {pct(c.ouverts ?? 0, c.envoyes ?? 0)}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {pct(c.clics ?? 0, c.envoyes ?? 0)}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {pct(c.rebonds ?? 0, c.envoyes ?? 0)}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {pct(c.plaintes ?? 0, c.envoyes ?? 0)}
                      </td>
                    </tr>
                    {a && b
                      ? (
                          [
                            ['Objet A', a],
                            ['Objet B', b],
                          ] as const
                        ).map(([lib, v]) => (
                          <tr key={`${nom}-${lib}`} className="text-neutre-700">
                            <td className="py-1 pl-4 text-xs">{lib}</td>
                            <td className="py-1 text-right text-xs tabular-nums">
                              {formatNombre(v.envoyes ?? 0)}
                            </td>
                            <td className="py-1 text-right text-xs tabular-nums">
                              {pct(v.ouverts ?? 0, v.envoyes ?? 0)}
                            </td>
                            <td className="py-1 text-right text-xs tabular-nums">
                              {pct(v.clics ?? 0, v.envoyes ?? 0)}
                            </td>
                            <td colSpan={2} />
                          </tr>
                        ))
                      : null}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
