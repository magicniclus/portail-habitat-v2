import { formatNombre } from '@ph/core/format';
import type { TableauProspection as Tableau } from '@ph/firebase/prospection';
import { Card, CardBody, CardHeader, CardTitle } from '@ph/ui';

const OBJECTIF = 4000;
const pct = (n: number, sur: number) => (sur ? `${formatNombre((n / sur) * 100, 1)} %` : '—');
const jourCourt = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

function Chiffre({
  libelle,
  valeur,
  detail,
}: {
  libelle: string;
  valeur: number;
  detail?: string;
}) {
  return (
    <li className="rounded-lg border border-trait p-4">
      <p className="m-0 text-sm text-neutre-700">{libelle}</p>
      <p className="m-0 text-2xl font-bold">{formatNombre(valeur)}</p>
      {detail ? <p className="m-0 text-sm text-neutre-700">{detail}</p> : null}
    </li>
  );
}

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

/** Tableau de bord de la prospection : progression vers l'objectif, entonnoir, 14 derniers jours. */
export function TableauProspection({
  t,
  nomMetier,
}: {
  t: Tableau;
  nomMetier: (id: string) => string;
}) {
  const envoyes = t.jours.reduce((n, j) => n + j.envoyes, 0);
  const somme = (c: 'ouverts' | 'clics' | 'rebonds' | 'plaintes') =>
    t.jours.reduce((n, j) => n + j[c], 0);
  const avancement = Math.min(100, (t.artisansValides / OBJECTIF) * 100);
  return (
    <div className="grid gap-5">
      <Card>
        <CardHeader>
          <CardTitle>
            Objectif : {formatNombre(t.artisansValides)} artisans sur {formatNombre(OBJECTIF)}
          </CardTitle>
        </CardHeader>
        <CardBody className="grid gap-2">
          <div
            role="progressbar"
            aria-label="Progression vers 4 000 artisans avec une fiche validée"
            aria-valuemin={0}
            aria-valuemax={OBJECTIF}
            aria-valuenow={Math.min(t.artisansValides, OBJECTIF)}
            className="h-3 overflow-hidden rounded-pill bg-neutre-100"
          >
            <div className="h-full bg-accent-600" style={{ width: `${avancement}%` }} />
          </div>
          <p className="m-0 text-sm text-neutre-800">
            Artisans dont la fiche est validée, toutes origines. Dont {formatNombre(t.validees)}{' '}
            entreprises de la liste ({formatNombre(t.valideesApresEmail)} après un email) et{' '}
            {formatNombre(t.viaFacebook)} venus de Facebook.
          </p>
        </CardBody>
      </Card>
      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-4">
        <Chiffre libelle="Entreprises recensées" valeur={t.importees} />
        <Chiffre
          libelle="Fiches en ligne"
          valeur={t.publiees - t.retirees}
          detail={`${formatNombre(t.indexables)} proposées à Google · ${formatNombre(t.retirees)} supprimées`}
        />
        <Chiffre
          libelle="Contactables par email"
          valeur={t.contactables}
          detail={`${formatNombre(t.enAttente)} attendent leur premier email`}
        />
        <Chiffre
          libelle="Entreprises contactées"
          valeur={t.contactees}
          detail={`${pct(t.valideesApresEmail, t.contactees)} ont repris leur fiche`}
        />
      </ul>
      <Card>
        <CardHeader>
          <CardTitle>14 derniers jours</CardTitle>
        </CardHeader>
        <CardBody className="grid gap-3 overflow-x-auto">
          <p className="m-0 text-sm text-neutre-800">
            {formatNombre(envoyes)} emails partis · ouverts {pct(somme('ouverts'), envoyes)} · clics{' '}
            {pct(somme('clics'), envoyes)} · adresses en erreur {pct(somme('rebonds'), envoyes)} ·
            signalements {pct(somme('plaintes'), envoyes)}
          </p>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-neutre-700">
                {[
                  'Jour',
                  'Fiches en ligne',
                  'Emails partis',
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
        </CardBody>
      </Card>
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
