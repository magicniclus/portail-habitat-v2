import { appAdmin } from '@ph/firebase/admin';
import { chemins } from '@ph/firebase/chemins';
import { nomsMetiers } from '@ph/firebase/cycle';
import {
  marquerEntrepriseInscrite,
  planifierProspection,
  publierEntreprises,
} from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { REGION } from '../callable';
import { notifier } from '../notifications/configuration';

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

/**
 * `prospectionInscription` : une entreprise obtient sa fiche (`sirenIndex/{siren}` créé, une
 * fois par entreprise) → ses fiches à revendiquer lui sont rattachées et quittent les plans de site.
 */
export const prospectionInscription = onDocumentCreated(
  { document: 'sirenIndex/{siren}', region: REGION, retry: true },
  async (e) => {
    const artisanId = e.data?.get('artisanId') as string | undefined;
    if (!artisanId) return;
    const db = getFirestore(appAdmin());
    const validee = (await db.doc(chemins.artisan(artisanId)).get()).get('revendiquee') === true;
    const n = await marquerEntrepriseInscrite(db, e.params.siren, artisanId, validee, Date.now());
    if (n > 0) logger.info('Fiche à revendiquer rattachée', { artisanId, fiches: n, validee });
  },
);

/**
 * `prospectionEnvoyer` (chaque heure de bureau, du lundi au vendredi) : met en file les emails de
 * prospection dus, par petits lots. Ne fait rien tant que le propriétaire n'a pas allumé
 * l'interrupteur dans l'admin ; chaque email est revérifié au moment de partir.
 */
export const prospectionEnvoyer = onSchedule(
  { schedule: '20 9-16 * * 1-5', timeZone: 'Europe/Paris', region: REGION, timeoutSeconds: 540 },
  async () => {
    const db = getFirestore(appAdmin());
    const noms = await nomsMetiers(db);
    const bilan = await planifierProspection({ db, horloge: Date.now, notifier, nomMetier: noms });
    logger.info('Prospection : emails mis en file', { ...bilan });
  },
);
