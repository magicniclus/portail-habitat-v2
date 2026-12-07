import { appAdmin } from '@ph/firebase/admin';
import { publierEntreprises } from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { REGION } from '../callable';

/**
 * `prospectionPublier` (chaque jour, 5 h 40) : met en ligne la vague du jour des fiches
 * d'entreprises non inscrites, dans la limite du réglage de l'admin (`config/prospection`,
 * fermé par défaut : rien n'est publié tant que le propriétaire n'a pas ouvert). Aucun email :
 * la mise en ligne des fiches est indépendante de l'interrupteur des envois.
 */
export const prospectionPublier = onSchedule(
  { schedule: '40 5 * * *', timeZone: 'Europe/Paris', region: REGION, timeoutSeconds: 540 },
  async () => {
    const bilan = await publierEntreprises(getFirestore(appAdmin()), Date.now());
    logger.info('Fiches d’entreprises mises en ligne', { ...bilan });
  },
);
