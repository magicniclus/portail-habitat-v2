/** Feature flags (EXPLOITATION.md §4) : définis ici, valeurs globales dans Remote Config, surcharges dans config/flags. */
export const FLAGS = {
  appelsOffresPayants: {
    defaut: false,
    description: 'Déblocage payant des appels d’offres',
    retraitPrevu: '2027-06',
  },
  equipesMultiUtilisateurs: {
    defaut: false,
    description: 'Invitations et sièges',
    retraitPrevu: '2027-06',
  },
  diagnosticCommunes: {
    defaut: true,
    description: 'Pages communes du diagnostic',
    retraitPrevu: '2027-03',
  },
  smsNouvelleDemande: {
    defaut: false,
    description: 'SMS à chaque nouvelle demande',
    retraitPrevu: '2027-06',
  },
  deuxFacteursSms: {
    defaut: false,
    description:
      'Double authentification par SMS (Identity Platform, SMS facturés) ; sinon application seulement (TOTP)',
    retraitPrevu: '2099-12',
  },
  notificationsPush: {
    defaut: false,
    description:
      'Notifications push de l’application pro (FCM) ; nécessite aussi la clé NEXT_PUBLIC_FIREBASE_VAPID_KEY',
    retraitPrevu: '2099-12',
  },
  preuvesMarketing: {
    defaut: false,
    description:
      'config.marketing.preuves : avis de la maquette, « premier réseau », « 200+ demandes/jour » (LANDINGS §7, preuve datée exigée)',
    retraitPrevu: '2099-12',
  },
  landingSite: {
    defaut: true,
    description: 'Landing /pro/site-internet-artisan (ouverte le 12/11/2026, site artisan livré)',
    retraitPrevu: '2027-06',
  },
  landingDevis: {
    defaut: true,
    description: 'Landing /pro/logiciel-devis-factures (ouverte le 12/11/2026, devis livrés)',
    retraitPrevu: '2027-06',
  },
  maintenance: {
    defaut: false,
    description: 'Page de maintenance partout sauf /admin (ERR-03)',
    retraitPrevu: '2099-12',
  },
  dessin: {
    defaut: false,
    description:
      'Dessin, éditeur de plans : Mes plans (particuliers) et Dessin (espace pro), lot 15',
    retraitPrevu: '2027-12',
  },
  projetsGratuits: {
    defaut: false,
    description:
      'Projets à chiffrer (D95) : landing /pro/projets, inscription guidée, propositions et admin',
    retraitPrevu: '2027-12',
  },
  dessinPublic: {
    defaut: false,
    description: 'Dessin : landing /dessin et essai sans compte (lot 15j)',
    retraitPrevu: '2027-12',
  },
} as const satisfies Record<string, { defaut: boolean; description: string; retraitPrevu: string }>;

export type NomFlag = keyof typeof FLAGS;
export type ValeursFlags = Partial<Record<NomFlag, boolean>>;

export interface SourcesFlag {
  globales?: ValeursFlags;
  parArtisan?: Record<string, ValeursFlags>;
  artisanId?: string;
}

/** Lecture unique d'un flag : surcharge artisan > valeur globale > défaut. Le serveur fait foi. */
export function flag(nom: NomFlag, sources: SourcesFlag = {}): boolean {
  const surcharge = sources.artisanId ? sources.parArtisan?.[sources.artisanId]?.[nom] : undefined;
  return surcharge ?? sources.globales?.[nom] ?? FLAGS[nom].defaut;
}
