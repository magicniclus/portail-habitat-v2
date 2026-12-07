/**
 * Interrupteur unique de la prospection (`config/prospection`). Livré sur « arrêt » : tant que
 * `actif` n'est pas exactement `true`, aucun email de prospection ne part. Seul le propriétaire
 * l'allume, depuis l'admin. Il sert aussi d'arrêt d'urgence.
 */
export interface ConfigProspection {
  actif: boolean;
  /** Date d'allumage (ms) : point de départ de la montée progressive. */
  allumeLe?: number;
  /** Nombre maximal d'emails de prospection par jour, réglable dans l'admin. */
  plafondJour: number;
  monteeProgressive: boolean;
  /** Seuils d'arrêt automatique, en pourcentage des envois des 7 derniers jours. */
  seuilRebondPct: number;
  seuilPlaintePct: number;
  /** Posé par la machine quand un seuil est dépassé ; effacé quand le propriétaire rallume. */
  arretAuto?: { le: number; motif: 'rebonds' | 'plaintes' };
}

export const CONFIG_PROSPECTION_DEFAUT: ConfigProspection = {
  actif: false,
  plafondJour: 200,
  monteeProgressive: true,
  // Plus stricts que les seuils de suspension des fournisseurs (4 % et 0,08 %).
  seuilRebondPct: 3,
  seuilPlaintePct: 0.05,
};

export interface CompteursProspection {
  envoyesAujourdHui: number;
  envoyes7j: number;
  rebonds7j: number;
  plaintes7j: number;
}

export type DecisionEnvoiProspection =
  | { autorise: true }
  | { autorise: false; raison: 'arret' | 'arret_auto' | 'plafond' | 'rebonds' | 'plaintes' };

const JOUR_MS = 86_400_000;
/** Envois par jour pendant la mise en réputation d'un nouveau domaine d'envoi. */
const PALIERS = [50, 100, 150, 250, 400, 600, 800, 1000, 1500, 2000];
/** En dessous de ce volume sur 7 jours, un taux ne veut rien dire : on compte en absolu. */
const ECHANTILLON_MIN = 200;
const REBONDS_MAX_PETIT_VOLUME = 10;
const PLAINTES_MAX_PETIT_VOLUME = 2;

/** Plafond applicable aujourd'hui : le palier de montée, sans dépasser le plafond réglé. */
export function plafondDuJour(config: ConfigProspection, maintenant: number): number {
  const regle = Math.max(0, Math.floor(config.plafondJour));
  if (!config.monteeProgressive || config.allumeLe === undefined) return regle;
  const jour = Math.max(0, Math.floor((maintenant - config.allumeLe) / JOUR_MS));
  return Math.min(regle, PALIERS[jour] ?? regle);
}

/**
 * Décide si un email de prospection peut partir maintenant. Fonction pure, appelée à la
 * planification ET juste avant chaque envoi. Tout doute vaut refus.
 */
export function deciderEnvoiProspection(
  config: ConfigProspection | undefined,
  compteurs: CompteursProspection,
  maintenant: number,
): DecisionEnvoiProspection {
  if (!config || config.actif !== true || typeof config.allumeLe !== 'number') {
    return { autorise: false, raison: 'arret' };
  }
  if (config.arretAuto) return { autorise: false, raison: 'arret_auto' };

  const { envoyes7j, rebonds7j, plaintes7j } = compteurs;
  if (envoyes7j >= ECHANTILLON_MIN) {
    if ((rebonds7j / envoyes7j) * 100 > config.seuilRebondPct) {
      return { autorise: false, raison: 'rebonds' };
    }
    if ((plaintes7j / envoyes7j) * 100 > config.seuilPlaintePct) {
      return { autorise: false, raison: 'plaintes' };
    }
  } else {
    if (rebonds7j >= REBONDS_MAX_PETIT_VOLUME) return { autorise: false, raison: 'rebonds' };
    if (plaintes7j >= PLAINTES_MAX_PETIT_VOLUME) return { autorise: false, raison: 'plaintes' };
  }

  if (compteurs.envoyesAujourdHui >= plafondDuJour(config, maintenant)) {
    return { autorise: false, raison: 'plafond' };
  }
  return { autorise: true };
}
