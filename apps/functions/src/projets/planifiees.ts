import { appAdmin } from '@ph/firebase/admin';
import { prevenirPropositionsSansReponse } from '@ph/firebase/projets';
import { getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { REGION } from '../callable';
import { notifier } from '../notifications/configuration';

/**
 * Projets à chiffrer (D95, PRJ-07) : chaque jour à 9 h 40, les artisans sans réponse 7 jours après
 * leur proposition sont prévenus (une seule fois), avec les conseils pour leur fiche.
 */
export const projetsSansReponse = onSchedule(
  { schedule: '40 9 * * *', region: REGION, timeZone: 'Europe/Paris', timeoutSeconds: 300 },
  async () => {
    const bilan = await prevenirPropositionsSansReponse({
      db: getFirestore(appAdmin()),
      horloge: Date.now,
      notifier,
    });
    logger.info('Projets : propositions sans réponse prévenues', bilan);
  },
);
