import { formatNombre } from '@ph/core/format';
import type { TableauProspection as Tableau } from '@ph/firebase/prospection';
import { Badge, Card, CardBody, CardHeader, CardTitle, type Tone } from '@ph/ui';
import { CourbeJours, Entonnoir } from './GraphiquesProspection';

const OBJECTIF = 4000;
const pct = (n: number, sur: number) => (sur ? `${formatNombre((n / sur) * 100, 1)} %` : '—');
const jourCourt = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Une cellule de la bande de chiffres : libellé discret, valeur forte, une ligne de contexte. */
function Cellule({
  libelle,
  valeur,
  detail,
  pastille,
}: {
  libelle: string;
  valeur: string;
  detail?: string;
  pastille?: { tone: Tone; texte: string };
}) {
  return (
    <li className="grid content-start gap-0.5 px-4 py-3">
      <p className="m-0 flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide text-neutre-700">
        {libelle}
        {pastille ? <Badge tone={pastille.tone}>{pastille.texte}</Badge> : null}
      </p>
      <p className="m-0 text-2xl font-bold tabular-nums text-neutre-900">{valeur}</p>
      {detail ? <p className="m-0 text-xs text-neutre-700">{detail}</p> : null}
    </li>
  );
}

/** Repères de santé d'un domaine d'envoi : au-delà, la délivrabilité se dégrade. */
const tonSeuil = (taux: number, bon: number, limite: number): Tone =>
  taux <= bon ? 'succes' : taux <= limite ? 'attention' : 'danger';

type Ligne = { importees?: number; contactees?: number; validees?: number; besoins?: number };

function Repartition({
  titre,
  colonne,
  lignes,
  nom,
  besoins = false,
}: {
  titre: string;
  colonne: string;
  lignes: Record<string, Ligne>;
  nom: (cle: string) => string;
  /** Colonne « Demandes (90 j) », et tri par ce nombre : où ouvrir d'abord. */
  besoins?: boolean;
}) {
  const cle = besoins ? 'besoins' : 'importees';
  const triees = Object.entries(lignes)
    .sort(
      (a, b) =>
        (b[1][cle] ?? 0) - (a[1][cle] ?? 0) || (b[1].importees ?? 0) - (a[1].importees ?? 0),
    )
    .slice(0, 25);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{titre}</CardTitle>
      </CardHeader>
      <CardBody className="overflow-x-auto">
        {triees.length === 0 ? (
          <p className="m-0 text-sm text-neutre-700">Aucune entreprise chargée pour l’instant.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-neutre-700">
                <th scope="col" className="py-1.5 pr-3 font-normal">
                  {colonne}
                </th>
                {[
                  ...(besoins ? ['Demandes (90 j)'] : []),
                  'Recensées',
                  'Contactées',
                  'Validées',
                ].map((c) => (
                  <th key={c} scope="col" className="py-1.5 pl-3 text-right font-normal">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {triees.map(([cle, l]) => (
                <tr key={cle} className="border-t border-trait">
                  <th scope="row" className="py-1.5 pr-3 text-left font-normal">
                    {nom(cle)}
                  </th>
                  {[...(besoins ? [l.besoins] : []), l.importees, l.contactees, l.validees].map(
                    (v, i) => (
                      <td key={i} className="py-1.5 pl-3 text-right tabular-nums">
                        {formatNombre(v ?? 0)}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardBody>
    </Card>
  );
}

/** Tableau de bord de la prospection : objectif, entonnoir, santé des envois, 14 derniers jours. */
export function TableauProspection({
  t,
  nomMetier,
}: {
  t: Tableau;
  nomMetier: (id: string) => string;
}) {
  const somme = (c: 'ouverts' | 'clics' | 'rebonds' | 'plaintes') =>
    t.jours.reduce((n, j) => n + j[c], 0);
  const envoyes = t.jours.reduce((n, j) => n + j.envoyes, 0);
  const tauxRebond = envoyes ? (somme('rebonds') / envoyes) * 100 : 0;
  const tauxPlainte = envoyes ? (somme('plaintes') / envoyes) * 100 : 0;
  const avancement = Math.min(100, (t.artisansValides / OBJECTIF) * 100);
  const enLigne = t.publiees - t.retirees;
  return (
    <div className="grid gap-5">
      <section
        aria-label="Objectif"
        className="grid gap-2 rounded-lg border border-neutre-300 bg-white px-4 py-3"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <p className="m-0 text-neutre-900">
            <strong className="text-3xl tabular-nums">{formatNombre(t.artisansValides)}</strong>
            <span className="text-neutre-700"> / {formatNombre(OBJECTIF)} artisans</span>
          </p>
          <p className="m-0 text-sm text-neutre-700">
            {formatNombre(t.validees)} de la liste ({formatNombre(t.valideesApresEmail)} après un
            email) · {formatNombre(t.viaFacebook)} Facebook
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="Progression vers 4 000 artisans avec une fiche validée"
          aria-valuemin={0}
          aria-valuemax={OBJECTIF}
          aria-valuenow={Math.min(t.artisansValides, OBJECTIF)}
          className="h-2 overflow-hidden rounded-pill bg-neutre-200"
        >
          <div
            className="h-full bg-accent-600"
            style={{ width: `${Math.max(avancement, t.artisansValides ? 1 : 0)}%` }}
          />
        </div>
      </section>
      <ul className="m-0 grid list-none grid-cols-2 divide-x divide-y divide-neutre-300 overflow-hidden rounded-lg border border-neutre-300 bg-white p-0 md:grid-cols-4 [&>li]:border-neutre-300">
        <Cellule
          libelle="Partis (14 j)"
          valeur={formatNombre(envoyes)}
          detail={`${formatNombre(t.enAttente)} en attente`}
        />
        <Cellule
          libelle="Ouverts"
          valeur={pct(somme('ouverts'), envoyes)}
          detail="indicatif seulement"
        />
        <Cellule
          libelle="Clics"
          valeur={pct(somme('clics'), envoyes)}
          detail={`${formatNombre(somme('clics'))} au total`}
        />
        <Cellule
          libelle="Fiches reprises"
          valeur={pct(t.valideesApresEmail, t.contactees)}
          detail={`${formatNombre(t.valideesApresEmail)} / ${formatNombre(t.contactees)} contactées`}
        />
        <Cellule
          libelle="Erreurs"
          valeur={pct(somme('rebonds'), envoyes)}
          pastille={{
            tone: tonSeuil(tauxRebond, 2, 5),
            texte: tauxRebond <= 2 ? 'Sain' : tauxRebond <= 5 ? 'Surveiller' : 'Trop haut',
          }}
        />
        <Cellule
          libelle="Spam"
          valeur={pct(somme('plaintes'), envoyes)}
          pastille={{
            tone: tonSeuil(tauxPlainte, 0.1, 0.3),
            texte: tauxPlainte <= 0.1 ? 'Sain' : tauxPlainte <= 0.3 ? 'Surveiller' : 'Trop haut',
          }}
        />
        <Cellule
          libelle="Fiches en ligne"
          valeur={formatNombre(enLigne)}
          detail={`${formatNombre(t.indexables)} sur Google`}
        />
        <Cellule
          libelle="Contactables"
          valeur={formatNombre(t.contactables)}
          detail={`sur ${formatNombre(t.importees)} recensées`}
        />
      </ul>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-neutre-300 bg-white p-4">
          <h3 className="m-0 mb-3 text-sm font-semibold uppercase tracking-wide text-neutre-700">
            Entonnoir
          </h3>
          <Entonnoir
            etapes={[
              { libelle: 'Recensées', valeur: t.importees },
              { libelle: 'Contactables', valeur: t.contactables, sur: t.importees },
              { libelle: 'Contactées', valeur: t.contactees, sur: t.contactables },
              { libelle: 'Clics (14 j)', valeur: somme('clics'), sur: envoyes },
              { libelle: 'Fiche reprise', valeur: t.valideesApresEmail, sur: t.contactees },
            ]}
          />
        </section>
        <section className="rounded-lg border border-neutre-300 bg-white p-4">
          <h3 className="m-0 mb-3 text-sm font-semibold uppercase tracking-wide text-neutre-700">
            14 derniers jours
          </h3>
          <CourbeJours jours={t.jours} />
        </section>
      </div>
      <details className="rounded-lg border border-neutre-300 bg-white p-4">
        <summary className="cursor-pointer text-sm font-semibold">Détail jour par jour</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-neutre-700">
                {[
                  'Jour',
                  'Fiches en ligne',
                  'Partis',
                  'Ouverts',
                  'Clics',
                  'Erreurs',
                  'Validées',
                ].map((c, i) => (
                  <th
                    key={c}
                    scope="col"
                    className={`py-1.5 font-normal ${i ? 'pl-3 text-right' : 'pr-3'}`}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.jours.map((j) => (
                <tr key={j.jour} className="border-t border-trait">
                  <th scope="row" className="py-1.5 pr-3 text-left font-normal">
                    {jourCourt(j.jour)}
                  </th>
                  {[j.publiees, j.envoyes, j.ouverts, j.clics, j.rebonds, j.validees].map(
                    (v, i) => (
                      <td key={i} className="py-1.5 pl-3 text-right tabular-nums">
                        {formatNombre(v)}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <div className="grid gap-5 lg:grid-cols-2">
        <Repartition
          titre="Par département"
          colonne="Département"
          besoins
          lignes={Object.fromEntries(
            [
              ...new Set([
                ...Object.keys(t.parDepartement),
                ...Object.keys(t.besoinsParDepartement),
              ]),
            ].map((d) => [d, { ...t.parDepartement[d], besoins: t.besoinsParDepartement[d] ?? 0 }]),
          )}
          nom={(d) => d}
        />
        <Repartition titre="Par métier" colonne="Métier" lignes={t.parMetier} nom={nomMetier} />
      </div>
    </div>
  );
}
