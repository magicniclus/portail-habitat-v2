import { formatDate, jourIso } from '@ph/core/format';
import { finProjet } from '@ph/core/projets';
import { lireProjetEquipe, lireProjetsEquipe } from '@ph/firebase/projets';
import { cn } from '@ph/ui';
import { MagnifyingGlassIcon, PlusIcon, UploadSimpleIcon } from '@phosphor-icons/react/ssr';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { FicheProjetAdmin } from '@/features/adminProjets/FicheProjetAdmin';
import { ListeProjetsAdmin } from '@/features/adminProjets/ListeProjetsAdmin';
import { maintenantServeur } from '@/server/adminLectures';
import { clotureEchus, dbProjets, vuePublique } from '@/server/projets';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Projets à chiffrer' };

type Params = Promise<Record<string, string | undefined>>;

const ONGLETS = {
  brouillon: 'Brouillons',
  ouvert: 'Ouverts',
  cloture: 'Clôturés',
  tous: 'Tous',
} as const;
const sansAccents = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const lien =
  'inline-flex min-h-11 items-center gap-2 rounded-control px-4 font-semibold no-underline';

/**
 * Back-office › Projets à chiffrer (D95) : onglets par statut (avec leur nombre), recherche, liste
 * en lignes avec actions groupées ; la fiche du projet s'ouvre à côté.
 */
export default async function ProjetsAdmin({ searchParams }: { searchParams: Params }) {
  const p = await searchParams;
  const s = await pageAdmin('/admin/projets', 'projets');
  const db = dbProjets();
  const [tous, fiche] = await Promise.all([
    lireProjetsEquipe(db),
    p.id ? lireProjetEquipe(db, p.id) : null,
  ]);
  // Échéance passée : clôturé tout de suite (sans attendre la tâche planifiée).
  await clotureEchus([...tous, ...(fiche ? [fiche.projet] : [])]);
  // Par défaut : les brouillons s'il y en a (le travail à faire), sinon tous.
  const filtre = (
    p.f && p.f in ONGLETS ? p.f : tous.some((x) => x.statut === 'brouillon') ? 'brouillon' : 'tous'
  ) as keyof typeof ONGLETS;
  const nombre = (f: keyof typeof ONGLETS) =>
    f === 'tous' ? tous.length : tous.filter((x) => x.statut === f).length;
  const q = sansAccents(p.q?.trim() ?? '');
  const lignes = tous
    .filter((x) => filtre === 'tous' || x.statut === filtre)
    .filter(
      (x) => !q || sansAccents(`${x.numero} ${x.titre} ${x.ville} ${x.codePostal}`).includes(q),
    );
  const maintenant = maintenantServeur();
  const url = (o: Record<string, string>) =>
    `/admin/projets?${new URLSearchParams({ f: filtre, ...(p.q ? { q: p.q } : {}), ...o })}` as Route;
  const peutGerer = s.permissions.includes('projets.gerer');
  return (
    <main className="grid content-start gap-5 px-[clamp(16px,3vw,32px)] py-[clamp(20px,3vw,32px)]">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 text-[clamp(26px,3vw,32px)]">Projets à chiffrer</h1>
          <p className="m-0 text-sm text-neutre-800">
            Importez ou créez des projets, relisez-les, puis publiez-les sur /pro/projets. 5 % à la
            signature sur ce canal.
          </p>
        </div>
        {peutGerer ? (
          <div className="flex flex-wrap gap-2">
            <Link
              href={'/admin/projets/importer' as Route}
              className={cn(lien, 'border border-neutre-400 text-texte hover:bg-neutre-100')}
            >
              <UploadSimpleIcon size={18} weight="bold" aria-hidden="true" />
              Importer
            </Link>
            <Link
              href={'/admin/projets/nouveau' as Route}
              className={cn(lien, 'bg-accent-action text-blanc hover:bg-accent-700')}
            >
              <PlusIcon size={18} weight="bold" aria-hidden="true" />
              Nouveau projet
            </Link>
          </div>
        ) : null}
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filtres" className="flex flex-wrap gap-1 rounded-[14px] bg-neutre-100 p-1">
          {(Object.keys(ONGLETS) as (keyof typeof ONGLETS)[]).map((f) => (
            <Link
              key={f}
              href={url({ f })}
              aria-current={f === filtre ? 'true' : undefined}
              className="flex min-h-11 items-center gap-2 rounded-[10px] px-4 text-sm font-semibold text-neutre-800 no-underline aria-[current=true]:bg-blanc aria-[current=true]:text-texte aria-[current=true]:shadow-sm"
            >
              {ONGLETS[f]}
              <span className="rounded-pill bg-neutre-200 px-2 text-[12px] font-bold">
                {nombre(f)}
              </span>
            </Link>
          ))}
        </nav>
        <form action="/admin/projets" className="flex items-center gap-2">
          <input type="hidden" name="f" value={filtre} />
          <label className="relative">
            <span className="sr-only">Rechercher un projet</span>
            <MagnifyingGlassIcon
              size={18}
              aria-hidden="true"
              className="absolute top-1/2 left-3 -translate-y-1/2 text-neutre-700"
            />
            <input
              type="search"
              name="q"
              defaultValue={p.q}
              placeholder="N°, titre, ville…"
              className="min-h-11 w-[min(320px,70vw)] rounded-control border border-neutre-400 bg-blanc pr-3 pl-9 text-base"
            />
          </label>
        </form>
      </div>

      {p.importes ? (
        <p
          role="status"
          className="m-0 rounded-[12px] border border-succes bg-succes-fond p-3 text-sm"
        >
          {p.importes} projet(s) créé(s) en brouillon. Relisez-les, cochez-les, choisissez la date
          puis publiez.
          {p.sansCommune ? ` Lignes sans commune trouvée (non créées) : ${p.sansCommune}.` : ''}
        </p>
      ) : null}

      <div
        className={cn(
          'grid items-start gap-5',
          fiche && 'xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]',
        )}
      >
        <ListeProjetsAdmin
          aujourdhui={jourIso(maintenant)}
          peutGerer={peutGerer}
          compacte={Boolean(fiche)}
          lignes={lignes.map((x) => ({
            id: x.id,
            numero: x.numero,
            titre: x.titre,
            lieu: vuePublique(x, maintenant).lieu,
            statut: x.statut,
            confie: Boolean(x.deposePar),
            nbPropositions: x.nbPropositions,
            date: formatDate(x.publieLe ?? x.datePrevue ?? maintenant),
            fin: x.statut === 'ouvert' && finProjet(x) ? formatDate(finProjet(x)!) : null,
            lien: url({ id: x.id }),
            courant: x.id === p.id,
          }))}
        />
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
            fermer={url({})}
            confiePar={
              fiche.projet.deposePar ? fiche.projet.nomDeposant || 'l’entreprise' : undefined
            }
          />
        ) : null}
      </div>
    </main>
  );
}
