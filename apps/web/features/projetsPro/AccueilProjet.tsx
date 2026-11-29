import { CheckCircleIcon, CircleIcon } from '@phosphor-icons/react/ssr';
import { Logo } from '@/features/fichePro/Logo';

/**
 * Juste après l'inscription par un projet (D95, PRJ-04) : ce qui est fait, ce qui reste. Le logo
 * se dépose ici, sans quitter l'écran ; il est facultatif, la proposition passe avant tout.
 */
export function AccueilProjet({
  artisanId,
  nom,
  logoUrl,
}: {
  artisanId: string;
  nom: string;
  logoUrl?: string;
}) {
  const etape = (fait: boolean, texte: string, aide?: string) => (
    <li className="flex items-start gap-3">
      {fait ? (
        <CheckCircleIcon
          size={24}
          weight="fill"
          aria-hidden="true"
          className="flex-none text-succes"
        />
      ) : (
        <CircleIcon
          size={24}
          weight="bold"
          aria-hidden="true"
          className="flex-none text-neutre-500"
        />
      )}
      <span className="grid">
        <span className="font-semibold">
          {texte}
          {fait ? <span className="sr-only"> : fait</span> : null}
        </span>
        {aide ? <span className="text-sm text-neutre-800">{aide}</span> : null}
      </span>
    </li>
  );
  return (
    <section
      aria-label="Votre espace est prêt"
      className="grid gap-4 rounded-[16px] border border-succes bg-succes-fond p-5"
    >
      <h2 className="m-0 text-xl">Votre espace est prêt : plus qu’une étape</h2>
      <ol className="m-0 grid list-none gap-3 p-0">
        {etape(true, 'Compte créé')}
        {etape(true, 'Fiche entreprise créée avec vos informations')}
        {etape(
          Boolean(logoUrl),
          'Votre logo (facultatif)',
          'Les clients font plus confiance à une entreprise avec un logo.',
        )}
        {etape(false, 'Envoyer votre proposition', 'Juste en dessous.')}
      </ol>
      <div className="w-[120px]">
        <Logo artisanId={artisanId} nom={nom} modifiable {...(logoUrl ? { logoUrl } : {})} />
      </div>
    </section>
  );
}
