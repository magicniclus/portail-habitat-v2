import { formatDate, jourIso } from '@ph/core/format';
import { nomDepartement } from '@ph/core/geo';
import { finProjet, LIMITE_FICHES_LOT, texteTempsRestant } from '@ph/core/projets';
import { lireProjetEquipe, lireProjetsEquipe, suiviCandidatures } from '@ph/firebase/projets';
import { cn } from '@ph/ui';
import { MagnifyingGlassIcon, PlusIcon, UploadSimpleIcon } from '@phosphor-icons/react/ssr';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { FicheProjetAdmin } from '@/features/adminProjets/FicheProjetAdmin';
import { ListeProjetsAdmin } from '@/features/adminProjets/ListeProjetsAdmin';
import { SuiviProjetsAdmin } from '@/features/adminProjets/SuiviProjetsAdmin';
import { maintenantServeur } from '@/server/adminLectures';
import { clotureEchus, dbProjets, vuePublique } from '@/server/projets';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Projets' };

type Params = Promise<Record<string, string | undefined>>;

const ONGLETS = {
  brouillon: 'Brouillons',
  ouvert: 'Ouverts',
  cloture: 'Clôturés',
  tous: 'Tous',
} as const;
const sansAccents = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const champ = 'min-h-11 rounded-control border border-neutre-400 bg-blanc px-3 text-base';
const lien =
  'inline-flex min-h-11 items-center gap-2 rounded-control px-4 font-semibold no-underline';

/**
 * Back-office › Projets : suivi sur 7 et 30 jours, onglets par statut (avec leur nombre), filtres
 * métier et département, recherche, liste avec actions groupées ; la fiche s'ouvre à côté.
 */
export default async function ProjetsAdmin({ searchParams }: { searchParams: Params }) {
  const p = await searchParams;
  const s = await pageAdmin('/admin/projets', 'projets');
  const db = dbProjets();
  const maintenant = maintenantServeur();
  const [tous, fiche, suivi] = await Promise.all([
    lireProjetsEquipe(db),
    p.id ? lireProjetEquipe(db, p.id) : null,
    suiviCandidatures(db, maintenant),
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
  const vues = new Map(tous.map((x) => [x.id, vuePublique(x, maintenant)]));
  const metiers = [...new Set(tous.flatMap((x) => vues.get(x.id)!.lots.map((l) => l.nom)))].sort();
  const departements = [...new Set(tous.map((x) => vues.get(x.id)!.departement))].sort();
  const lignes = tous
    .filter((x) => filtre === 'tous' || x.statut === filtre)
    .filter((x) => !p.metier || vues.get(x.id)!.lots.some((l) => l.nom === p.metier))
    .filter((x) => !p.dept || vues.get(x.id)!.departement === p.dept)
    .filter(
      (x) => !q || sansAccents(`${x.numero} ${x.titre} ${x.ville} ${x.codePostal}`).includes(q),
    );
  const garde = Object.fromEntries(
    (['q', 'metier', 'dept'] as const).filter((k) => p[k]).map((k) => [k, p[k]!]),
  );
  const url = (o: Record<string, string>) =>
    `/admin/projets?${new URLSearchParams({ f: filtre, ...garde, ...o })}` as Route;
  const peutGerer = s.permissions.includes('projets.gerer');
  return (
    <main className="grid content-start gap-5 px-[clamp(16px,3vw,32px)] py-[clamp(20px,3vw,32px)]">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 text-[clamp(26px,3vw,32px)]">Projets</h1>
          <p className="m-0 text-sm text-neutre-800">
            Importez ou créez des projets, publiez-les sur /pro/projets, validez les fiches
            présentées puis envoyez-les au client. Gratuit pour les artisans.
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

      <SuiviProjetsAdmin periodes={suivi} />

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
        <form action="/admin/projets" className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="f" value={filtre} />
          <label className="grid">
            <span className="sr-only">Métier</span>
            <select name="metier" defaultValue={p.metier ?? ''} className={champ}>
              <option value="">Tous les métiers</option>
              {metiers.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="grid">
            <span className="sr-only">Département</span>
            <select name="dept" defaultValue={p.dept ?? ''} className={champ}>
              <option value="">Tous les départements</option>
              {departements.map((d) => (
                <option key={d} value={d}>
                  {d} · {nomDepartement(d)}
                </option>
              ))}
            </select>
          </label>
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
              className="min-h-11 w-[min(260px,70vw)] rounded-control border border-neutre-400 bg-blanc pr-3 pl-9 text-base"
            />
          </label>
          <button type="submit" className={cn(lien, 'border border-neutre-400 text-texte')}>
            Filtrer
          </button>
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
            lieu: vues.get(x.id)!.lieu,
            statut: x.statut,
            fiches: vues
              .get(x.id)!
              .lots.map((l) => `${l.nom} ${x.fichesParLot?.[l.id] ?? 0}/${LIMITE_FICHES_LOT}`)
              .join(' · '),
            complet: vues.get(x.id)!.complet,
            envoi: x.relanceClientLe
              ? `relancé le ${formatDate(x.relanceClientLe)}`
              : x.envoiClientLe
                ? `fiches envoyées le ${formatDate(x.envoiClientLe)}`
                : 'pas encore',
            date: formatDate(x.publieLe ?? x.datePrevue ?? maintenant),
            fin:
              x.statut === 'ouvert' && finProjet(x)
                ? `${formatDate(finProjet(x)!)} (${texteTempsRestant(finProjet(x)!, maintenant) ?? 'échu'})`
                : null,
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
            candidatures={fiche.candidatures}
            fichesParLot={fiche.projet.fichesParLot ?? {}}
            envoiClient={{
              envoyeLe: fiche.projet.envoiClientLe?.getTime(),
              relanceLe: fiche.projet.relanceClientLe?.getTime(),
            }}
            peutGerer={peutGerer}
            voitClient={s.pii}
            maintenant={maintenant}
            fermer={url({})}
          />
        ) : null}
      </div>
    </main>
  );
}
