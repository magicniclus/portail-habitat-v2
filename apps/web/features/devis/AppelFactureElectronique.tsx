import { Banner, bouton } from '@ph/ui';

/**
 * Rappel de la facturation électronique (D62) tant que l'entreprise n'a pas relié son compte
 * Super PDP : obligatoire au 1er septembre 2027 ; la connexion se fait en un clic.
 */
export function AppelFactureElectronique({ aReconnecter = false }: { aReconnecter?: boolean }) {
  return (
    <Banner
      tone="attention"
      titre={
        aReconnecter
          ? 'Reconnectez votre compte Super PDP'
          : 'Facture électronique obligatoire au 1er septembre 2027'
      }
      action={
        <a href="/api/pro/superpdp/connexion" className={bouton({ variant: 'secondaire' })}>
          {aReconnecter ? 'Relier à nouveau' : 'Relier mon compte (2 min)'}
        </a>
      }
    >
      {aReconnecter
        ? 'La connexion à votre plateforme agréée a expiré : vos factures ne sont plus transmises.'
        : 'Vos factures doivent passer par une plateforme agréée. Reliez votre compte Super PDP, plateforme agréée : chaque facture émise y sera transmise automatiquement.'}
    </Banner>
  );
}
