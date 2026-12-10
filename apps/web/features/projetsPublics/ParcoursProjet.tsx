import { LANDING_PROJETS as L, type VuePubliqueProjet } from '@ph/core/projets';
import { cn } from '@ph/ui';
import {
  CursorClickIcon,
  HandshakeIcon,
  IdentificationCardIcon,
  PhoneCallIcon,
} from '@phosphor-icons/react/ssr';
import { bande, conteneur, titre2 } from '@/features/landings/styles';

const ICONES = [CursorClickIcon, IdentificationCardIcon, PhoneCallIcon, HandshakeIcon];

/**
 * « Comment ça marche » pour CE projet (10/12/2026) : choisir le projet, présenter sa fiche, être
 * contacté par le client, puis visite et devis, 0 % de commission. Aucun chiffre non sourcé.
 */
export function ParcoursProjet({ v }: { v: VuePubliqueProjet }) {
  const ville = v.lieu.replace(/\s*\(.*\)$/, '');
  return (
    <section className={cn(bande, 'bg-blanc')}>
      <div className={cn(conteneur, 'grid gap-8')}>
        <h2 className={cn(titre2, 'mb-0 max-w-[720px]')}>
          De votre fiche au <span className="accent-editorial">rendez-vous à {ville}</span>
        </h2>
        <ol className="m-0 grid list-none gap-5 p-0 lg:grid-cols-4">
          {L.etapes.map(({ titre, texte }, i) => {
            const Icone = ICONES[i]!;
            return (
              <li key={titre} className="grid content-start gap-2.5">
                <span className="relative flex size-12 items-center justify-center rounded-full bg-nuit text-blanc">
                  <Icone size={24} weight="bold" aria-hidden="true" />
                  <span className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full border border-blanc bg-neutre-800 text-[12px] font-bold text-blanc">
                    {i + 1}
                  </span>
                </span>
                <h3 className="m-0 text-[17px] leading-[23px]">{titre}</h3>
                <p className="m-0 max-w-[32ch] text-[15px] leading-[23px] text-neutre-800">
                  {texte}
                </p>
              </li>
            );
          })}
        </ol>
        <p className="m-0 flex items-start gap-3 rounded-[14px] border border-trait bg-neutre-50 p-4 text-[15px] leading-[24px] font-semibold">
          <HandshakeIcon size={24} weight="bold" aria-hidden="true" className="flex-none" />
          {L.rendezVous}
        </p>
      </div>
    </section>
  );
}
