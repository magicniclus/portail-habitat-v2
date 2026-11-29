import { LANDING_PROJETS as L } from '@ph/core/projets';
import { cn } from '@ph/ui';
import { HandshakeIcon } from '@phosphor-icons/react/ssr';
import { bande, conteneur, pastille, titre2 } from '@/features/landings/styles';

/** « Comment ça marche » des projets à chiffrer : 4 étapes, de la carte au rendez-vous. */
export function EtapesProjets() {
  return (
    <section
      className={cn(
        bande,
        'bg-[linear-gradient(180deg,var(--color-blanc)_0%,var(--accent-100)_100%)]',
      )}
    >
      <div className={cn(conteneur, 'grid gap-8')}>
        <div className="grid max-w-[640px] gap-2">
          <span className={cn(pastille, 'w-fit bg-blanc')}>En 4 étapes</span>
          <h2 className={titre2}>Comment ça marche</h2>
        </div>
        <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {L.etapes.map((e, i) => (
            <li
              key={e.titre}
              className="grid content-start gap-3 rounded-[16px] border border-trait bg-blanc p-5"
            >
              <span
                aria-hidden="true"
                className="flex size-10 items-center justify-center rounded-full bg-accent text-[17px] font-bold text-blanc"
              >
                {i + 1}
              </span>
              <h3 className="m-0 text-lg">{e.titre}</h3>
              <p className="m-0 text-[15px] leading-[24px] text-neutre-800">{e.texte}</p>
            </li>
          ))}
        </ol>
        <p className="m-0 flex items-start gap-3 rounded-[14px] border border-accent-300 bg-blanc p-4 text-[15px] leading-[24px] font-semibold">
          <HandshakeIcon
            size={24}
            weight="bold"
            aria-hidden="true"
            className="flex-none text-accent-700"
          />
          {L.rendezVous}
        </p>
      </div>
    </section>
  );
}

/** Le modèle du canal, dit clairement (D95) : gratuit pour répondre, 5 % à la signature. */
export function CommissionProjets() {
  return (
    <section className={bande}>
      <div
        className={cn(
          conteneur,
          'grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]',
        )}
      >
        <div>
          <span className={pastille}>Combien ça coûte</span>
          <h2 className={titre2}>{L.commission.titre}</h2>
          <p className="m-0 max-w-[58ch] text-[17px] leading-[28px] text-neutre-800">
            {L.commission.texte}
          </p>
        </div>
        <dl className="m-0 grid gap-3">
          {[
            ['Répondre à un projet', 'Gratuit'],
            ['Créer votre espace et votre fiche', 'Gratuit'],
            ['Le client signe votre devis', '5 % du HT signé'],
            ['Quand payer', 'Au premier versement du client'],
          ].map(([l, v]) => (
            <div
              key={l}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-trait bg-blanc px-4 py-3"
            >
              <dt className="text-[15px] text-neutre-800">{l}</dt>
              <dd className="m-0 text-[17px] font-bold">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
