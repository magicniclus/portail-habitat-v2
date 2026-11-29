import { formatDate, jourIso } from '@ph/core/format';
import { lireProjetEquipe, lireProjetsEquipe } from '@ph/firebase/projets';
import { Badge } from '@ph/ui';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { FicheProjetAdmin } from '@/features/adminProjets/FicheProjetAdmin';
import { SelectionBrouillons } from '@/features/adminProjets/SelectionBrouillons';
import { dbProjets, vuePublique } from '@/server/projets';
import { maintenantServeur } from '@/server/adminLectures';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Projets à chiffrer' };

type Params = Promise<Record<string, string | undefined>>;

const FILTRES = { tous: 'Tous', brouillon: 'Brouillons', ouvert: 'Ouverts', cloture: 'Clôturés' };
const LIBELLES = { brouillon: 'Brouillon', ouvert: 'Ouvert', cloture: 'Clôturé' } as const;
const puce =
  'flex min-h-11 items-center rounded-pill border border-trait px-4 text-sm font-semibold text-texte no-underline aria-[current=true]:border-accent-700 aria-[current=true]:bg-accent-700 aria-[current=true]:text-blanc';

/** Back-office › Projets à chiffrer (D95) : liste, fiche, propositions et commission. */
export default async function ProjetsAdmin({ searchParams }: { searchParams: Params }) {
  const p = await searchParams;
  const s = await pageAdmin('/admin/projets', 'projets');
  const filtre = (p.f && p.f in FILTRES ? p.f : 'tous') as keyof typeof FILTRES;
  const db = dbProjets();
  const [tous, fiche] = await Promise.all([
    lireProjetsEquipe(db),
    p.id ? lireProjetEquipe(db, p.id) : null,
  ]);
  const lignes = filtre === 'tous' ? tous : tous.filter((x) => x.statut === filtre);
  const maintenant = maintenantServeur();
  const url = (q: Record<string, string>) => `/admin/projets?${new URLSearchParams(q)}` as Route;
  const peutGerer = s.permissions.includes('projets.gerer');
  const lien = 'inline-flex min-h-11 items-center rounded-control px-5 font-semibold no-underline';
  return (
    <main className="grid gap-5 px-[clamp(16px,3vw,32px)] py-[clamp(20px,3vw,32px)] lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <div className="grid content-start gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="m-0 text-[clamp(26px,3vw,32px)]">Projets à chiffrer</h1>
            <p className="m-0 text-sm text-neutre-800">
              Publiés sur /pro/projets · 5 % à la signature sur ce canal.
            </p>
          </div>
          {peutGerer ? (
            <div className="flex flex-wrap gap-2">
              <Link
                href={'/admin/projets/importer' as Route}
                className={`${lien} border border-neutre-400 text-texte hover:bg-neutre-100`}
              >
                Importer
              </Link>
              <Link
                href={'/admin/projets/nouveau' as Route}
                className={`${lien} bg-accent-action text-blanc hover:bg-accent-700`}
              >
                Nouveau projet
              </Link>
            </div>
          ) : null}
        </div>
        <nav aria-label="Filtres" className="flex flex-wrap gap-2">
          {Object.entries(FILTRES).map(([f, l]) => (
            <Link
              key={f}
              href={url({ f })}
              aria-current={f === filtre ? 'true' : undefined}
              className={puce}
            >
              {l}
            </Link>
          ))}
        </nav>
        {p.importes ? (
          <p
            role="status"
            className="m-0 rounded-[12px] border border-succes bg-succes-fond p-3 text-sm"
          >
            {p.importes} projet(s) créé(s) en brouillon. Vérifiez-les, choisissez la date puis
            publiez.
            {p.sansCommune ? ` Lignes sans commune trouvée (non créées) : ${p.sansCommune}.` : ''}
          </p>
        ) : null}
        {peutGerer ? (
          <SelectionBrouillons
            aujourdhui={jourIso(maintenant)}
            lignes={lignes.map((x) => ({
              id: x.id,
              numero: x.numero,
              titre: x.titre,
              lieu: vuePublique(x, maintenant).lieu,
              statut: x.statut,
              detail:
                (x.deposePar ? 'confié · ' : '') +
                (x.statut === 'brouillon'
                  ? `publication le ${formatDate(x.datePrevue ?? maintenant)}`
                  : x.nbPropositions
                    ? `${x.nbPropositions} proposition${x.nbPropositions > 1 ? 's' : ''}`
                    : 'aucune proposition'),
              lien: url({ f: filtre, id: x.id }),
              courant: x.id === p.id,
            }))}
          />
        ) : (
          <ul aria-label="Projets" className="m-0 grid list-none gap-2 p-0">
            {lignes.length ? null : <li className="text-sm text-neutre-700">Aucun projet.</li>}
            {lignes.map((x) => (
              <li key={x.id}>
                <Link
                  href={url({ f: filtre, id: x.id })}
                  aria-current={x.id === p.id ? 'true' : undefined}
                  className="grid gap-1 rounded-[12px] border border-trait bg-blanc p-3 text-texte no-underline aria-[current=true]:border-accent-500 aria-[current=true]:bg-accent-100"
                >
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <strong>
                      n°{x.numero} · {x.titre}
                    </strong>
                    <Badge tone={x.statut === 'ouvert' ? 'succes' : 'neutre'}>
                      {LIBELLES[x.statut]}
                    </Badge>
                    {x.deposePar ? <Badge tone="attention">Confié</Badge> : null}
                  </span>
                  <span className="text-[13px] text-neutre-700">
                    {vuePublique(x, maintenant).lieu} ·{' '}
                    {x.nbPropositions
                      ? `${x.nbPropositions} proposition${x.nbPropositions > 1 ? 's' : ''}`
                      : 'aucune proposition'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {fiche ? (
        <FicheProjetAdmin
          id={fiche.projet.id}
          statut={fiche.projet.statut}
          dejaPublie={Boolean(fiche.projet.publieLe)}
          vue={vuePublique(fiche.projet, maintenant)}
          client={fiche.client}
          propositions={fiche.propositions}
          peutGerer={peutGerer}
          voitClient={s.pii}
          maintenant={maintenant}
          confiePar={
            fiche.projet.deposePar ? fiche.projet.nomDeposant || 'l’entreprise' : undefined
          }
        />
      ) : null}
    </main>
  );
}
