import { METIER_DU_LOT, structurerDescription, type VuePubliqueProjet } from '@ph/core/projets';
import { cn } from '@ph/ui';
import { InfoIcon } from '@phosphor-icons/react/ssr';
import { bande, conteneur, pastille, titre2 } from '@/features/landings/styles';
import { LotDetaille } from './LotDetaille';
import { MaisonTravaux, type PartieMaison } from './MaisonTravaux';

/** Lot de la description → partie de la maison. */
const PAR_LOT: [RegExp, PartieMaison][] = [
  [/lectri/i, 'electricite'],
  [/placo|cloison/i, 'placo'],
  [/peint/i, 'peinture'],
  [/^sols?$/i, 'sols'],
  [/couvert|toit/i, 'couverture'],
  [/charpent/i, 'charpente'],
  [/ma[çc]on/i, 'maconnerie'],
  [/pompe/i, 'pac'],
  [/po[eê]le/i, 'chauffage'],
  [/chauff/i, 'chauffage'],
  [/isol/i, 'isolation'],
  [/solaire|panneau/i, 'solaire'],
  [/ventil|vmc/i, 'ventilation'],
  [/cuisin/i, 'cuisine'],
  [/salle de bain|douche|baignoire/i, 'sdb'],
  [/plomb|chauffe-eau|sanitaire/i, 'plomberie'],
  [/menuis|fen[eê]tre|vitr|volet|porte/i, 'menuiserie'],
  [/fa[çc]ade|ravalement|enduit/i, 'facade'],
  [/clim/i, 'clim'],
];

/** Sans lots (projet saisi à la main) : les métiers du projet. */
const PAR_METIER: Record<string, PartieMaison> = {
  electricien: 'electricite',
  plaquiste: 'placo',
  platrier: 'placo',
  peintre: 'peinture',
  solier: 'sols',
  carreleur: 'sols',
  couvreur: 'couverture',
  charpentier: 'charpente',
  macon: 'maconnerie',
  chauffagiste: 'chauffage',
  isolation: 'isolation',
  enr: 'solaire',
  cuisiniste: 'cuisine',
  ebeniste: 'cuisine',
  sdb: 'sdb',
  plombier: 'plomberie',
  menuisier: 'menuiserie',
  vitrier: 'menuiserie',
  fermeture: 'menuiserie',
  facadier: 'facade',
  clim: 'clim',
  poelier: 'chauffage',
  poseur: 'sols',
  decorateur: 'peinture',
  tapissier: 'peinture',
  zingueur: 'couverture',
  etancheur: 'couverture',
  thermicien: 'isolation',
};

/**
 * « Le chantier, lot par lot » : la maison en coupe (fixe sur ordinateur) avec chaque partie du
 * projet en couleur et numérotée, et à côté chaque lot repliable (métier, fourchette HT, surface,
 * postes), la note de visite et ce qu'il faut savoir. Sans lots : le texte du projet.
 */
export function SectionMaison({ v }: { v: VuePubliqueProjet }) {
  const d = structurerDescription(v.description);
  // Partie de la maison → numéro du lot, son nom et, pour la bulle, son métier et son prix.
  const parties = new Map<PartieMaison, { n: number; titre: string; detail?: string }>();
  if (d.lots.length)
    d.lots.forEach((lot, i) => {
      const p = PAR_LOT.find(([r]) => r.test(lot.titre))?.[1];
      const detail = [METIER_DU_LOT[lot.titre], lot.prix].filter(Boolean).join(' · ');
      if (p && !parties.has(p))
        parties.set(p, { n: i + 1, titre: lot.titre, ...(detail ? { detail } : {}) });
    });
  else {
    const noms = [v.metier, ...v.metiersSecondaires];
    v.metiersIds.forEach((id, i) => {
      const p = PAR_METIER[id];
      if (p && !parties.has(p)) parties.set(p, { n: parties.size + 1, titre: noms[i] ?? id });
    });
  }
  // Places d'un lot de la description : le lot du projet dont le métier touche la même partie.
  const fichesDuLot = (titre: string) => {
    const partie = PAR_LOT.find(([r]) => r.test(titre))?.[1];
    const l = partie ? v.lots.find((x) => PAR_METIER[x.id] === partie) : undefined;
    return l
      ? { metier: l.id, presentees: l.presentees, limite: l.limite, complet: l.complet }
      : undefined;
  };
  return (
    <section className={cn(bande, 'bg-neutre-50')}>
      <div
        className={cn(
          conteneur,
          'grid items-start gap-[clamp(24px,4vw,56px)]',
          parties.size && 'lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]',
        )}
      >
        {parties.size ? (
          <div className="overflow-hidden rounded-[24px] border border-trait bg-blanc shadow-md lg:sticky lg:top-24">
            <MaisonTravaux parties={parties} />
          </div>
        ) : null}
        <div className="grid content-start gap-5">
          <div className="grid gap-3">
            <span className={cn(pastille, 'mb-0 w-fit bg-blanc')}>
              Projet n°{v.numero} · {v.lieu}
            </span>
            <h2 className={cn(titre2, 'mb-0')}>
              {d.lots.length ? (
                <>
                  Le chantier, <span className="accent-editorial">lot par lot</span>
                </>
              ) : (
                'Le projet'
              )}
            </h2>
            {d.intro ? (
              <p className="m-0 text-[17px] leading-[1.55] whitespace-pre-line text-neutre-800">
                {d.intro}
              </p>
            ) : null}
          </div>
          {d.lots.length ? (
            <div className="grid gap-2.5">
              {d.lots.map((lot, i) => {
                const f = fichesDuLot(lot.titre);
                return (
                  <LotDetaille
                    key={lot.titre}
                    n={i + 1}
                    lot={lot}
                    ouvert={i === 0}
                    {...(f ? { fiches: f } : {})}
                  />
                );
              })}
            </div>
          ) : null}
          {d.conclusion ? (
            <p className="m-0 flex items-start gap-2.5 rounded-[14px] border border-trait bg-blanc p-3.5 text-[15px] leading-[22px] font-semibold">
              <InfoIcon
                size={20}
                weight="bold"
                aria-hidden="true"
                className="flex-none text-neutre-800"
              />
              {d.conclusion}
            </p>
          ) : null}
          {v.pointsCles.length ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-[15px] font-bold">À savoir :</span>
              {v.pointsCles.map((x) => (
                <span
                  key={x}
                  className="rounded-pill border border-trait bg-blanc px-3 py-1.5 text-[14px] font-semibold"
                >
                  {x}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
