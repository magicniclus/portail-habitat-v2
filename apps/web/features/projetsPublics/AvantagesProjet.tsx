import { cn } from '@ph/ui';
import {
  CalendarBlankIcon,
  CoinsIcon,
  HandshakeIcon,
  SealCheckIcon,
} from '@phosphor-icons/react/ssr';
import { bande, conteneur, pastille, titreFort } from '@/features/landings/styles';

const AVANTAGES = [
  {
    icone: SealCheckIcon,
    titre: 'Un projet relu par notre équipe',
    texte: 'Travaux, secteur et délai sont vérifiés avant la publication du projet.',
  },
  {
    icone: CoinsIcon,
    titre: 'Répondre est gratuit',
    texte: 'Ni abonnement ni crédit : vous envoyez votre devis sans rien payer.',
  },
  {
    icone: HandshakeIcon,
    titre: '5 % seulement si le client signe',
    texte: 'À verser au premier paiement du client. Pas de signature, rien à payer.',
  },
  {
    icone: CalendarBlankIcon,
    titre: 'Une visite avant tout engagement',
    texte: 'Un rendez-vous est pris avec le client : votre devis s’ajuste après la visite.',
  },
];

/** Pourquoi répondre à ce projet (D95) : quatre avantages, sans aucun chiffre non sourcé. */
export function AvantagesProjet() {
  return (
    <section
      className={cn(bande, 'relative overflow-hidden bg-neutre-100')}
      style={{
        backgroundImage:
          'radial-gradient(50% 60% at 0% 100%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 70%)',
      }}
    >
      <div className={cn(conteneur, 'grid gap-8')}>
        <div className="grid max-w-[720px] gap-2">
          <span className={cn(pastille, 'mb-0 w-fit bg-blanc')}>Pourquoi répondre</span>
          <h2 className={cn(titreFort, 'mb-0')}>
            Un projet sérieux, <span className="accent-editorial">sans risque pour vous.</span>
          </h2>
        </div>
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {AVANTAGES.map(({ icone: Icone, titre, texte }) => (
            <li
              key={titre}
              className="grid content-start gap-3 rounded-[18px] border border-trait bg-blanc p-5 shadow-sm"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-accent-100 text-accent-700">
                <Icone size={24} weight="bold" aria-hidden="true" />
              </span>
              <h3 className="m-0 text-[18px] leading-[24px]">{titre}</h3>
              <p className="m-0 text-[15px] leading-[24px] text-neutre-800">{texte}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
