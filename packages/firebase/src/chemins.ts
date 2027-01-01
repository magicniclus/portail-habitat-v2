/**
 * La SEULE liste des chemins Firestore (ARCHITECTURE §6). Le lint interdit de nommer une
 * collection ailleurs que dans ce paquet.
 */
export const collections = {
  users: 'users',
  admins: 'admins',
  rolesAdmin: 'rolesAdmin',
  invitations: 'invitations',
  revendications: 'revendications',
  demandesAcces: 'demandesAcces',
  sirenIndex: 'sirenIndex',
  artisans: 'artisans',
  artisansPublic: 'artisansPublic',
  artisanScores: 'artisanScores',
  sanctions: 'sanctions',
  notesInternes: 'notesInternes',
  demandes: 'demandes',
  sites: 'sites',
  sitesSlugs: 'sitesSlugs',
  sitesDomaines: 'sitesDomaines',
  dossiersDiag: 'dossiersDiag',
  matching: 'matching',
  sourcesDemandes: 'sourcesDemandes',
  importsDemandes: 'importsDemandes',
  preuvesConsentement: 'preuvesConsentement',
  appelsOffres: 'appelsOffres',
  projets: 'projets',
  grillesTarifaires: 'grillesTarifaires',
  achatsLeads: 'achatsLeads',
  portefeuilles: 'portefeuilles',
  packsCredits: 'packsCredits',
  remboursementsLeads: 'remboursementsLeads',
  avis: 'avis',
  abonnements: 'abonnements',
  factures: 'factures',
  paiements: 'paiements',
  codesPromo: 'codesPromo',
  stripeEvents: 'stripeEvents',
  communes: 'communes',
  annonces: 'annonces',
  contacts: 'contacts',
  litiges: 'litiges',
  emails: 'emails',
  suppressions: 'suppressions',
  evenements: 'evenements',
  auditLog: 'auditLog',
  rateLimits: 'rateLimits',
  idempotence: 'idempotence',
  rgpdDemandes: 'rgpdDemandes',
  filesModeration: 'filesModeration',
  migrations: 'migrations',
  prospects: 'prospects',
  entreprisesProspect: 'entreprisesProspect',
  domainesEnvoi: 'domainesEnvoi',
  modelesEmailProspection: 'modelesEmailProspection',
  prospectionStats: 'prospectionStats',
  sitemapsEntreprises: 'sitemapsEntreprises',
  cycleEtat: 'cycleEtat',
  cycleTraces: 'cycleTraces',
  cycleStats: 'cycleStats',
  recherchesSecteur: 'recherchesSecteur',
  sequences: 'sequences',
  pagesSuivies: 'pagesSuivies',
  comportementSessions: 'comportementSessions',
  comportementAgregats: 'comportementAgregats',
  comportementAlertes: 'comportementAlertes',
  abTests: 'abTests',
  iaContexte: 'iaContexte',
  iaAnalyses: 'iaAnalyses',
  iaRecommandations: 'iaRecommandations',
  iaQuotas: 'iaQuotas',
  iaRedactions: 'iaRedactions',
  pagesSecteur: 'pagesSecteur',
  studioProjets: 'studioProjets',
  studioTendances: 'studioTendances',
  studioIdees: 'studioIdees',
  studioComptes: 'studioComptes',
  studioPublications: 'studioPublications',
  studioSeries: 'studioSeries',
  studioReglages: 'studioReglages',
  brouillons: 'brouillons',
  brouillonsOnboarding: 'brouillonsOnboarding',
  simulations: 'simulations',
  cacheSirene: 'cacheSirene',
  /** Liens de partage des plans Dessin (lecture seule, serveur uniquement). */
  partagesPlans: 'partagesPlans',
  /** Émulateur uniquement : envois capturés pour les tests de bout en bout (secrets compris). */
  capturesEmulateur: 'capturesEmulateur',
} as const;

export type NomCollection = keyof typeof collections;

/** Chemins complets des documents et sous-collections. */
export const chemins = {
  user: (uid: string) => `users/${uid}`,
  brouillonOnboarding: (id: string) => `brouillonsOnboarding/${id}`,
  consentements: (uid: string) => `users/${uid}/consentements`,
  notifications: (uid: string) => `users/${uid}/notifications`,
  /** Appareils ayant accepté les notifications push (jeton FCM, écrit par le serveur seulement). */
  appareilsPush: (uid: string) => `users/${uid}/appareilsPush`,
  admin: (uid: string) => `admins/${uid}`,
  artisan: (id: string) => `artisans/${id}`,
  artisanPublic: (id: string) => `artisansPublic/${id}`,
  facturationPrivee: (id: string) => `artisans/${id}/prive/facturation`,
  /** Jetons de la plateforme agréée (D62), chiffrés ; Admin SDK uniquement. */
  plateformeFacturation: (id: string) => `plateformeFacturation/${id}`,
  membres: (aid: string) => `artisans/${aid}/membres`,
  membre: (aid: string, uid: string) => `artisans/${aid}/membres/${uid}`,
  etablissements: (aid: string) => `artisans/${aid}/etablissements`,
  documents: (aid: string) => `artisans/${aid}/documents`,
  realisations: (aid: string) => `artisans/${aid}/realisations`,
  devis: (aid: string) => `artisans/${aid}/devis`,
  unDevis: (aid: string, did: string) => `artisans/${aid}/devis/${did}`,
  facturesClients: (aid: string) => `artisans/${aid}/facturesClients`,
  factureClient: (aid: string, fid: string) => `artisans/${aid}/facturesClients/${fid}`,
  modelesDevis: (aid: string) => `artisans/${aid}/modelesDevis`,
  prestationsBiblio: (aid: string) => `artisans/${aid}/prestationsBiblio`,
  clientsCarnet: (aid: string) => `artisans/${aid}/clients`,
  clientCarnet: (aid: string, cid: string) => `artisans/${aid}/clients/${cid}`,
  modeleDevis: (aid: string, mid: string) => `artisans/${aid}/modelesDevis/${mid}`,
  prestationBiblio: (aid: string, pid: string) => `artisans/${aid}/prestationsBiblio/${pid}`,
  parametresFacturation: (aid: string) => `artisans/${aid}/parametresFacturation/actuels`,
  compteurDocuments: (aid: string, type: 'devis' | 'factures') =>
    `artisans/${aid}/compteurs/${type}`,
  disponibilites: (aid: string) => `artisans/${aid}/disponibilites`,
  statsJour: (aid: string, jour: string) => `artisans/${aid}/statsJour/${jour}`,
  demande: (id: string) => `demandes/${id}`,
  site: (id: string) => `sites/${id}`,
  statsJourSite: (id: string, jour: string) => `sites/${id}/statsJour/${jour}`,
  /** Compteurs de l'IA du site : `{AAAA-MM}` (quotas du mois) ou `essai` (essais à vie). */
  compteurIaSite: (id: string, cle: string) => `sites/${id}/ia/${cle}`,
  sessionsIaSite: (id: string) => `sites/${id}/iaSessions`,
  creationIaSite: (id: string) => `sites/${id}/iaCreation/courante`,
  /** Mes modèles : sites complets enregistrés, dont « Avant IA – date » (SITE-IA-09). */
  modelesSite: (id: string) => `sites/${id}/modeles`,
  modeleSite: (id: string, m: string) => `sites/${id}/modeles/${m}`,
  sectionsEnregistrees: (id: string) => `sites/${id}/sectionsEnregistrees`,
  mediasSite: (id: string) => `sites/${id}/medias`,
  statsMoisSite: (id: string, mois: string) => `sites/${id}/statsMois/${mois}`,
  pagesSite: (id: string) => `sites/${id}/pages`,
  /** Blog de l'artisan (BLOG.md, DATABASE §15 quater). */
  articlesBlog: (id: string) => `sites/${id}/articles`,
  articleBlog: (id: string, a: string) => `sites/${id}/articles/${a}`,
  categoriesBlog: (id: string) => `sites/${id}/blogCategories`,
  categorieBlog: (id: string, c: string) => `sites/${id}/blogCategories/${c}`,
  tagsBlog: (id: string) => `sites/${id}/blogTags`,
  tagBlog: (id: string, t: string) => `sites/${id}/blogTags/${t}`,
  /** Pilote automatique du blog (D70 : toujours validé par l'artisan). */
  piloteBlog: (id: string) => `sites/${id}/reglagesBlog/pilote`,
  pageSite: (id: string, pageId: string) => `sites/${id}/pages/${pageId}`,
  navigationSite: (id: string) => `sites/${id}/reglages/navigation`,
  versionsSite: (id: string) => `sites/${id}/versions`,
  versionSite: (id: string, n: number) => `sites/${id}/versions/${n}`,
  slugSite: (slug: string) => `sitesSlugs/${slug}`,
  domaineSite: (hote: string) => `sitesDomaines/${hote}`,
  /** Journal du domaine (achat, configuration, transfert) pour le support (DOMAINES §6). */
  journalDomaine: (id: string) => `sites/${id}/journalDomaine`,
  attributions: (demandeId: string) => `demandes/${demandeId}/attributions`,
  attribution: (demandeId: string, artisanId: string) =>
    `demandes/${demandeId}/attributions/${artisanId}`,
  messages: (demandeId: string) => `demandes/${demandeId}/messages`,
  dossierDiag: (id: string) => `dossiersDiag/${id}`,
  attributionsDiag: (dossierId: string) => `dossiersDiag/${dossierId}/attributions`,
  configMatching: () => 'matchingConfig/actif',
  versionsMatching: () => 'matchingConfig/actif/versions',
  appelOffres: (id: string) => `appelsOffres/${id}`,
  projet: (id: string) => `projets/${id}`,
  clientProjet: (id: string) => `projets/${id}/prive/client`,
  propositions: (id: string) => `projets/${id}/propositions`,
  proposition: (id: string, artisanId: string) => `projets/${id}/propositions/${artisanId}`,
  candidatures: (id: string) => `projets/${id}/candidatures`,
  candidature: (id: string, artisanId: string) => `projets/${id}/candidatures/${artisanId}`,
  compteurProjets: () => 'compteurs/projets',
  /** Refus « navigateur non vérifié » (App Check) d'un jour : `compteurs/appCheck-2026-12-15`. */
  compteurRefusAppCheck: (jour: string) => `compteurs/appCheck-${jour}`,
  deblocage: (aoId: string, artisanId: string) => `appelsOffres/${aoId}/deblocages/${artisanId}`,
  reponse: (aoId: string, artisanId: string) => `appelsOffres/${aoId}/reponses/${artisanId}`,
  historiquePrix: (aoId: string) => `appelsOffres/${aoId}/historiquePrix`,
  grilleTarifaire: (id: string) => `grillesTarifaires/${id}`,
  portefeuille: (aid: string) => `portefeuilles/${aid}`,
  mouvements: (aid: string) => `portefeuilles/${aid}/mouvements`,
  avis: (id: string) => `avis/${id}`,
  auteurAvis: (id: string) => `avis/${id}/prive/auteur`,
  signalements: (id: string) => `avis/${id}/signalements`,
  prestationItem: (id: string) => `referentiel/prestations/items/${id}`,
  prestationPrix: (id: string) => `referentiel/prestations/prix/${id}`,
  diagnosticItem: (id: string) => `referentiel/diagnostics/items/${id}`,
  diagnosticPrix: (id: string) => `referentiel/diagnostics/prix/${id}`,
  metiers: () => 'referentiel/metiers/items',
  prestationsItems: () => 'referentiel/prestations/items',
  labels: () => 'referentiel/labels/items',
  /** Textes des pages communes (contenu SEO public, écrit par l'admin). */
  communeTexte: (slug: string) => `referentiel/communes/items/${slug}`,
  intentions: () => 'referentiel/recherche/intentions',
  metiersRecherche: () => 'referentiel/recherche/metiers',
  synonymes: () => 'referentiel/recherche/synonymes/global',
  statsPublic: () => 'stats/public',
  configApp: () => 'config/app',
  configFlags: () => 'config/flags',
  configPreuveSociale: () => 'config/preuveSociale',
  flagsArtisan: (aid: string) => `config/flags/artisans/${aid}`,
  configCycle: () => 'config/cycle',
  configProspection: () => 'config/prospection',
  domaineEnvoi: (id: string) => `domainesEnvoi/${id}`,
  modeleEmailProspection: (nom: string) => `modelesEmailProspection/${nom}`,
  entrepriseProspect: (siret: string) => `entreprisesProspect/${siret}`,
  statsProspection: (jourOuTotal: string) => `prospectionStats/${jourOuTotal}`,
  secteurProspection: (departement: string) => `prospectionStats/secteur-${departement}`,
  sitemapEntreprises: (n: number) => `sitemapsEntreprises/${n}`,
  configComportement: () => 'config/comportement',
  configIa: () => 'config/ia',
  projetStudio: (id: string) => `studioProjets/${id}`,
  versionStudio: (id: string, n: number) => `studioProjets/${id}/versions/${n}`,
  ideeStudio: (id: string) => `studioIdees/${id}`,
  compteStudio: (reseau: string) => `studioComptes/${reseau}`,
  publicationStudio: (id: string) => `studioPublications/${id}`,
  serieStudio: (id: string) => `studioSeries/${id}`,
  reglagesStudio: (uid: string) => `studioReglages/${uid}`,
  versionsSequence: (id: string) => `sequences/${id}/versions`,
  /** Plans Dessin (DESSIN.md §4) : ceux d'un particulier ou d'une entreprise. */
  plans: (p: ProprietairePlan) => `${racinePlans(p)}/plans`,
  plan: (p: ProprietairePlan, planId: string) => `${racinePlans(p)}/plans/${planId}`,
  /** `historique` et non `versions` : le groupe de collections `versions` sert déjà aux sites. */
  versionsPlan: (p: ProprietairePlan, planId: string) =>
    `${racinePlans(p)}/plans/${planId}/historique`,
  versionPlan: (p: ProprietairePlan, planId: string, n: number) =>
    `${racinePlans(p)}/plans/${planId}/historique/${n}`,
  partagePlan: (jeton: string) => `partagesPlans/${jeton}`,
} as const;

/** Propriétaire d'un plan Dessin : un particulier (uid) ou une entreprise (artisanId). */
export interface ProprietairePlan {
  type: 'particulier' | 'entreprise';
  id: string;
}

function racinePlans(p: ProprietairePlan): string {
  return p.type === 'particulier' ? `users/${p.id}` : `artisans/${p.id}`;
}

/** Groupe de collections des plans (purge de la corbeille). */
export const GROUPE_PLANS = 'plans';

/** Collection group des attributions (demandes et diagnostics) : filtrer par `artisanId`. */
export const GROUPE_ATTRIBUTIONS = 'attributions';

/** Collection group des propositions sur projet (`projets/{id}/propositions/{artisanId}`). */
export const GROUPE_PROPOSITIONS = 'propositions';
/** Collection group des candidatures sur projet (`projets/{id}/candidatures/{artisanId}`). */
export const GROUPE_CANDIDATURES = 'candidatures';

/** Chemins Storage (storage.rules) : fichiers de l'entreprise. */
export const fichiers = {
  document: (aid: string, docId: string, nom: string) =>
    `artisans/${aid}/documents/${docId}/${nom}`,
  logo: (aid: string, nom: string) => `artisans/${aid}/logo/${nom}`,
  banniere: (aid: string, nom: string) => `artisans/${aid}/banniere/${nom}`,
  video: (aid: string, nom: string) => `artisans/${aid}/video/${nom}`,
  /** Cachet de l'entreprise (privé, lu par le serveur pour les PDF). */
  tampon: (aid: string, nom: string) => `artisans/${aid}/tampon/${nom}`,
  /** Médiathèque du site (images importées dans l'éditeur). */
  mediaSite: (aid: string, nom: string) => `sites/${aid}/medias/${nom}`,
  realisation: (aid: string, rid: string, nom: string) =>
    `artisans/${aid}/realisations/${rid}/${nom}`,
  /** Devis PDF déposé sur un projet à chiffrer : privé, écrit et lu par le serveur seulement. */
  propositionProjet: (projetId: string, aid: string) =>
    `projets/${projetId}/propositions/${aid}/devis.pdf`,
  /** Dessin : tout le dossier d'un propriétaire (suppression de compte). */
  dossierDessin: (p: ProprietairePlan) => `dessin/${p.type}/${p.id}/`,
  /** Dessin : dossier d'un plan (scène courante, versions, vignette). Serveur uniquement. */
  dossierPlan: (p: ProprietairePlan, planId: string) => `dessin/${p.type}/${p.id}/${planId}/`,
  /** Replay compressé (bucket des replays, jamais lisible par un client). */
  replay: (page: string, jour: string, vueId: string) => `replays/${page}/${jour}/${vueId}.json.gz`,
} as const;
