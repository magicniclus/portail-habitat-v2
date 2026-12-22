import { formatDate } from '@ph/core/format';
import { Banner } from '@ph/ui';
import { routes } from '@/lib/routes';

/**
 * Délai de vérification après l'inscription (D105) : rappelé tant qu'il court, et fiche masquée
 * expliquée. Les deux renvoient vers l'envoi des documents (Kbis, attestation décennale).
 */
export function BandeauVerification({
  limiteLe,
  masquee,
}: {
  limiteLe?: number;
  masquee: boolean;
}) {
  if (!masquee && !limiteLe) return null;
  const lien = (
    // Lien simple (pas <Link>) : sur Ma fiche, défilement jusqu'aux documents (`AncresDouces`) ;
    // ailleurs, chargement de Ma fiche directement à l'ancre. La navigation interne de Next
    // rechargeait la page sans descendre jusqu'à l'ancre (22/12/2026).
    <a href={`${routes.proFiche}#documents`} className="font-semibold">
      Envoyer mes documents
    </a>
  );
  return (
    <div data-bandeau-verification>
      {masquee ? (
        <Banner tone="danger" titre="Votre fiche n’est plus visible">
          Votre entreprise n’a pas été vérifiée dans les 7 jours. Envoyez votre Kbis et votre
          attestation décennale : la fiche revient en ligne dès la vérification (48 h ouvrées).{' '}
          {lien}
        </Banner>
      ) : (
        <Banner tone="attention" titre="Faites vérifier votre entreprise">
          Pour que votre fiche reste en ligne, envoyez votre Kbis et votre attestation décennale
          avant le {formatDate(limiteLe!, 'long')}. {lien}
        </Banner>
      )}
    </div>
  );
}
