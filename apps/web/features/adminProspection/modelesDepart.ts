import { modelesDeDepart } from '@ph/core/prospection';
import { rampes } from '@ph/ui/tokens';

/** Emails de prospection modifiables : point de départ, couleurs tirées des tokens de @ph/ui. */
export const MODELES_DE_DEPART = modelesDeDepart({
  accent: rampes.particulier[600],
  bouton: rampes.particulier[600],
});
