import {
  ETATS_ENTREPRISE,
  LIBELLES_ETAT_ENTREPRISE,
  lireEtat,
  lireDepartements,
} from '@ph/core/prospection';
import { appAdmin } from '@ph/firebase/admin';
import { listerEntreprisesProspect } from '@ph/firebase/prospection';
import { Badge, Button, Input, Select } from '@ph/ui';
import { getFirestore } from 'firebase-admin/firestore';
import type { Metadata } from 'next';
import type { Route } from 'next';
import Link from 'next/link';
import {
  CLASSES_PAGE_PROSPECTION,
  EnteteProspection,
} from '@/features/adminProspection/EnteteProspection';
import { nomMetier, tousLesMetiers } from '@/server/metiers';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Entreprises · Prospection' };

type Params = { departement?: string; metier?: string; etat?: string; apres?: string };
const un = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const TON = {
  revendiquee: 'succes',
  retiree: 'neutre',
  en_sequence: 'accent',
  terminee: 'neutre',
  a_contacter: 'attention',
  non_contactable: 'neutre',
} as const;

/** Liste des entreprises de la prospection : filtres, états, étape de la séquence, prochain email. */
export default async function PageEntreprisesProspection({
  searchParams,
}: {
  searchParams: Promise<Record<keyof Params, string | string[] | undefined>>;
}) {
  await pageAdmin('/admin/prospection/entreprises', 'prospection');
  const p = await searchParams;
  const dep = lireDepartements(un(p.departement) ?? '');
  const departement = dep.ok ? dep.departements[0] : undefined;
  const metiers = tousLesMetiers();
  const metier = metiers.find((m) => m.id === un(p.metier))?.id;
  const etat = lireEtat(p.etat);
  const apres = un(p.apres)?.match(/^\d{14}$/)?.[0];
  const { lignes, suivant } = await listerEntreprisesProspect(getFirestore(appAdmin()), {
    ...(departement ? { departement } : {}),
    ...(metier ? { metier } : {}),
    ...(etat ? { etat } : {}),
    ...(apres ? { apres } : {}),
  });
  const filtres = new URLSearchParams();
  if (departement) filtres.set('departement', departement);
  if (metier) filtres.set('metier', metier);
  if (etat) filtres.set('etat', etat);
  const date = (ms: number) =>
    new Date(ms).toISOString().slice(0, 10).split('-').reverse().join('/');
  return (
    <main className={CLASSES_PAGE_PROSPECTION}>
      <EnteteProspection actif="/admin/prospection/entreprises" />
      <form
        method="get"
        className="flex flex-wrap items-end gap-3 rounded-xl border border-neutre-300 bg-white p-4 shadow-sm"
      >
        <label className="grid gap-1 text-sm font-semibold">
          Département
          <Input
            name="departement"
            defaultValue={departement ?? ''}
            placeholder="69"
            className="!w-28"
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Métier
          <Select name="metier" defaultValue={metier ?? ''}>
            <option value="">Tous</option>
            {metiers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nom}
              </option>
            ))}
          </Select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          État
          <Select name="etat" defaultValue={etat ?? ''}>
            <option value="">Tous</option>
            {ETATS_ENTREPRISE.map((e) => (
              <option key={e} value={e}>
                {LIBELLES_ETAT_ENTREPRISE[e]}
              </option>
            ))}
          </Select>
        </label>
        <Button type="submit">Filtrer</Button>
        {!dep.ok ? (
          <p role="alert" className="m-0 text-sm font-semibold">
            {dep.message}
          </p>
        ) : null}
      </form>
      <div className="overflow-x-auto rounded-xl border border-neutre-300 bg-white shadow-sm">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-neutre-100 text-left text-xs uppercase tracking-wide text-neutre-700">
              <th scope="col" className="px-4 py-3 font-semibold">
                Entreprise
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Ville
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Métier
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                État
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Étape
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Prochain email
              </th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.siret} className="border-t border-neutre-300">
                <th scope="row" className="px-4 py-3 text-left font-semibold">
                  {l.nom} {l.rge ? <Badge tone="succes">RGE</Badge> : null}
                </th>
                <td className="px-4 py-3">
                  {l.commune} ({l.departement})
                </td>
                <td className="px-4 py-3">{nomMetier(l.metier)}</td>
                <td className="px-4 py-3">
                  <Badge tone={TON[l.etat]}>{LIBELLES_ETAT_ENTREPRISE[l.etat]}</Badge>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{l.etape || '—'}</td>
                <td className="px-4 py-3">{l.prochainLe ? date(l.prochainLe) : '—'}</td>
              </tr>
            ))}
            {lignes.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-neutre-700">
                  Aucune entreprise ne correspond à ces filtres.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {suivant ? (
        <Link
          href={
            `/admin/prospection/entreprises?${new URLSearchParams({ ...Object.fromEntries(filtres), apres: suivant })}` as Route
          }
          className="justify-self-start text-sm font-semibold text-accent-700"
        >
          Page suivante →
        </Link>
      ) : null}
    </main>
  );
}
