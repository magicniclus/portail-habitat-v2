import { LANDING_PROJETS, type VuePubliqueProjet } from '@ph/core/projets';
import { cn } from '@ph/ui';
import { CoinsIcon, FilePdfIcon, HandshakeIcon, UserPlusIcon } from '@phosphor-icons/react/ssr';
import { bande, conteneur, pastille, titre2 } from '@/features/landings/styles';

/**
 * Le parcours pour CE projet (D95) : espace en 3 minutes, devis pour ce numéro, visite chez le
 * client dans sa ville, 5 % seulement à la signature. Aucun chiffre non sourcé.
 */
export function ParcoursProjet({ v }: { v: VuePubliqueProjet }) {
  const ville = v.lieu.replace(/\s*\(.*\)$/, '');
  const etapes = [
    {
      icone: UserPlusIcon,
      titre: 'Créez votre espace',
      texte: 'En 3 minutes avec votre numéro SIRET. Gratuit, sans carte bancaire.',
    },
    {
      icone: FilePdfIcon,
      titre: `Soumettez votre devis pour le n°${v.numero}`,
      texte: 'Rédigé avec le logiciel de devis gratuit, ou votre propre devis en PDF.',
    },
    {
      icone: HandshakeIcon,
      titre: `Rencontrez le client à ${ville}`,
      texte:
        'Notre équipe présente votre proposition. Si le client la retient, vous recevez ses coordonnées pour fixer la visite.',
    },
    {
      icone: CoinsIcon,
      titre: '5 % seulement s’il signe',
      texte: 'Du montant HT signé, au premier versement du client. Pas de signature, rien à payer.',
    },
  ];
  return (
    <section className={cn(bande, 'bg-blanc')}>
      <div className={cn(conteneur, 'grid gap-10')}>
        <div className="grid max-w-[720px] gap-3">
          <span className={cn(pastille, 'mb-0 w-fit')}>Pour répondre</span>
          <h2 className={cn(titre2, 'mb-0')}>
            De votre devis au <span className="accent-editorial">rendez-vous à {ville}</span>
          </h2>
        </div>
        <div className="relative">
          <span
            aria-hidden="true"
            className="absolute top-7 right-[12%] left-[12%] hidden h-0.5 bg-[linear-gradient(90deg,var(--accent-300),var(--accent))] lg:block"
          />
          <ol className="relative m-0 grid list-none gap-6 p-0 lg:grid-cols-4">
            {etapes.map(({ icone: Icone, titre, texte }, i) => (
              <li
                key={titre}
                className="relative grid content-start gap-3 lg:justify-items-center lg:text-center"
              >
                <span className="relative flex size-14 items-center justify-center rounded-full bg-accent text-blanc shadow-md ring-8 ring-blanc">
                  <Icone size={26} weight="bold" aria-hidden="true" />
                  <span className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-nuit text-[12px] font-bold text-blanc">
                    {i + 1}
                  </span>
                </span>
                <h3 className="m-0 text-[18px] leading-[24px]">{titre}</h3>
                <p className="m-0 max-w-[30ch] text-[15px] leading-[23px] text-neutre-800">
                  {texte}
                </p>
              </li>
            ))}
          </ol>
        </div>
        <p className="m-0 flex items-start gap-3 rounded-[14px] border border-accent-300 bg-accent-100 p-4 text-[15px] leading-[24px] font-semibold">
          <HandshakeIcon
            size={24}
            weight="bold"
            aria-hidden="true"
            className="flex-none text-accent-700"
          />
          {LANDING_PROJETS.rendezVous}
        </p>
      </div>
    </section>
  );
}
