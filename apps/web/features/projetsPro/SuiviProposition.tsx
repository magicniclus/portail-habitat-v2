import { formatEuros, formatRelatif } from '@ph/core/format';
import { cheminProjet, type EtatPropositionArtisan } from '@ph/core/projets';
import { Badge, type Tone } from '@ph/ui';
import type { Route } from 'next';
import Link from 'next/link';
import { routes } from '@/lib/routes';
import type { PropositionAffichee } from '@/server/projetsEspace';

const TON: Record<EtatPropositionArtisan, Tone> = {
  en_attente: 'info',
  transmise: 'accent',
  retenue: 'succes',
  non_retenue: 'neutre',
  retiree: 'neutre',
};

/** Ce qui manque à la fiche pour obtenir plus de réponses (PRJ-07). */
export function ConseilsFiche({ conseils }: { conseils: { cle: string; libelle: string }[] }) {
  if (!conseils.length) return null;
  return (
    <div className="grid gap-2 rounded-[12px] bg-attention-fond p-4">
      <p className="m-0 font-semibold">Pour obtenir plus de réponses, complétez votre fiche :</p>
      <ul className="m-0 grid gap-1 pl-5 text-[15px]">
        {conseils.map((c) => (
          <li key={c.cle}>{c.libelle}</li>
        ))}
      </ul>
      <Link href={routes.proFiche} className="w-fit font-semibold text-accent-700">
        Compléter ma fiche
      </Link>
    </div>
  );
}

/** Une proposition et son état (envoyée, présentée, retenue, non retenue à J+7). */
export function SuiviProposition({
  p,
  conseils,
  maintenant,
}: {
  p: PropositionAffichee;
  conseils: { cle: string; libelle: string }[];
  maintenant: number;
}) {
  return (
    <li className="grid gap-3 rounded-[14px] border border-trait bg-blanc p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={`${routes.proProjets}/${p.numero}` as Route} className="font-bold text-texte">
          Projet n°{p.numero} · {p.titre}
        </Link>
        <Badge tone={TON[p.etat.etat]}>{p.etat.libelle}</Badge>
      </div>
      <p className="m-0 text-sm text-neutre-800">
        {p.ville} · {formatEuros(p.montantHtCentimes, { suffixe: 'HT' })} · envoyée{' '}
        {formatRelatif(p.envoyeeLe, maintenant)}
      </p>
      {p.etat.message ? <p className="m-0 text-[15px]">{p.etat.message}</p> : null}
      {p.etat.etat === 'non_retenue' ? (
        <>
          <ConseilsFiche conseils={conseils} />
          <Link href={'/pro/projets' as Route} className="w-fit font-semibold text-accent-700">
            Voir les autres projets à chiffrer
          </Link>
        </>
      ) : null}
      {p.etat.etat === 'retenue' ? (
        <Link
          href={`${routes.proProjets}/${p.numero}` as Route}
          className="w-fit font-semibold text-accent-700"
        >
          Voir les coordonnées du client
        </Link>
      ) : null}
      {p.etat.etat === 'en_attente' && p.projetOuvert ? (
        <Link href={cheminProjet(p.numero) as Route} className="w-fit text-sm text-neutre-700">
          Voir le projet
        </Link>
      ) : null}
    </li>
  );
}
