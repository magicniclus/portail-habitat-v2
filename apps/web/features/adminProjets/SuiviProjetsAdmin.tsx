import type { SuiviPeriode } from '@ph/firebase/projets';

const nombre = (n: number | null, suffixe = '') =>
  n === null ? '—' : `${n.toLocaleString('fr-FR')}${suffixe}`;

/**
 * Tableau de suivi des projets sur 7 et 30 jours. La part des projets où le client a contacté au
 * moins une entreprise est mise en avant : c'est ce qui compte pour les artisans.
 */
export function SuiviProjetsAdmin({ periodes }: { periodes: SuiviPeriode[] }) {
  return (
    <section aria-label="Suivi des projets" className="grid gap-3 sm:grid-cols-2">
      {periodes.map((p) => (
        <div
          key={p.jours}
          data-suivi={p.jours}
          className="grid gap-3 rounded-[16px] border border-trait bg-blanc p-4"
        >
          <h2 className="m-0 text-base">{p.jours} derniers jours</h2>
          <p className="m-0 grid gap-0.5 rounded-[12px] bg-succes-fond p-3">
            <span className="text-[13px] font-semibold text-neutre-800">
              Part des projets où le client a contacté
            </span>
            <strong data-part-contactes className="text-[28px] leading-none">
              {nombre(p.partContactes, ' %')}
            </strong>
          </p>
          <dl className="m-0 grid grid-cols-2 gap-2 text-sm">
            {(
              [
                ['Projets publiés', nombre(p.projetsPublies)],
                ['Fiches présentées', nombre(p.fichesPresentees)],
                ['Fiches par projet', nombre(p.moyenneFiches)],
                ['Nouveaux artisans venus des projets', nombre(p.nouveauxArtisans)],
              ] as const
            ).map(([l, v]) => (
              <div key={l} className="grid gap-0.5">
                <dt className="text-neutre-700">{l}</dt>
                <dd className="m-0 text-lg font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </section>
  );
}
