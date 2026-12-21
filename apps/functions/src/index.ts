import { setGlobalOptions } from 'firebase-functions/v2';
import { REGION } from './callable';
import './sentry';

setGlobalOptions({ region: REGION, maxInstances: 10 });

export { ping } from './appelables/ping';
export * from './comptes/appelables';
export { expirerInvitations, syncClaims } from './comptes/declencheurs';
export { projeterArtisan } from './annuaire/declencheurs';
export { pagesSecteurNuit, suivrePagesSecteur, textePageSecteur } from './annuaire/pagesSecteur';
export {
  prospectionAlerter,
  prospectionEnvoyer,
  prospectionInscription,
  prospectionPublier,
} from './prospection/planifiees';
export { attribuerNouvelleDemande, matchingRelance, scoresNuit } from './matching/declencheurs';
export { projetsEcheance, projetsSansReponse } from './projets/planifiees';
export {
  cycleAgreger,
  cycleAppelsComplets,
  cycleCalculer,
  cycleCodesExpires,
  cycleDemandesInvendues,
  cycleHebdo,
  cyclePlanifier,
  cyclePlanifierSoir,
  cycleProspects,
  cycleTestsAB,
} from './cycle/planifiees';
export { comportementAgreger } from './comportement/planifiees';
export { controlerDomaines, verifierDomaines } from './sites/planifiees';
export { piloteBlog, publierArticlesBlog, viderCorbeilleBlogNuit } from './blog/planifiees';
export { echeancesDevisFactures } from './devis/planifiees';
export { studioPublier, studioStats } from './studio/planifiees';
export { purgeDessinNuit } from './dessin/planifiees';
export { iaContexteNuit, iaSyntheseHebdo } from './ia/planifiees';
export {
  assurancesNuit,
  verificationNuit,
  comptesInactifs,
  compteursMois,
  intentionsPopularite,
  purgesNuit,
  rapportHebdo,
} from './exploitation/planifiees';
export { envoyerEnvoi } from './notifications/tache';
export { importerDemandePartenaireHttp as importerDemandePartenaire } from './partenaires/webhook';
export { syncIntentionTypesense, syncSynonymesTypesense } from './recherche/declencheurs';
