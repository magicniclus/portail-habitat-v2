/**
 * Interrupteur unique de la prospection (`config/prospection`). Livré sur « arrêt » : tant que
 * `actif` n'est pas exactement `true`, aucun email de prospection ne part. Seul le propriétaire
 * l'allume, depuis l'admin. Il sert aussi d'arrêt d'urgence.
 */
import type { EtapeSequence } from './sequence';
import type { CibleProspection } from './segment';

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
  /** Séquence réglée dans l'admin ; absente = celle du code (un email, deux relances). */
  sequence?: EtapeSequence[];
  /** Cible des premiers contacts (départements, métiers) ; absente = toute la France. */
  cible?: CibleProspection;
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

/** Palier du jour de mise en réputation (0 = premier jour) ; `undefined` une fois la montée finie. */
export const palierMiseEnReputation = (jour: number): number | undefined => PALIERS[jour];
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
 * Santé d'envoi sur 7 jours : motif d'arrêt, ou `null` si tout va bien. Sur un gros volume on
 * compte en pourcentage, sur un petit en absolu (un taux ne veut rien dire sur 20 emails).
 * Sert à l'arrêt général comme à la pause d'un seul domaine d'envoi.
 */
export function motifSante(
  c: { envoyes7j: number; rebonds7j: number; plaintes7j: number },
  seuils: { seuilRebondPct: number; seuilPlaintePct: number },
): 'rebonds' | 'plaintes' | null {
  if (c.envoyes7j >= ECHANTILLON_MIN) {
    if ((c.rebonds7j / c.envoyes7j) * 100 > seuils.seuilRebondPct) return 'rebonds';
    if ((c.plaintes7j / c.envoyes7j) * 100 > seuils.seuilPlaintePct) return 'plaintes';
    return null;
  }
  if (c.rebonds7j >= REBONDS_MAX_PETIT_VOLUME) return 'rebonds';
  if (c.plaintes7j >= PLAINTES_MAX_PETIT_VOLUME) return 'plaintes';
  return null;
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

  const sante = motifSante(compteurs, config);
  if (sante) return { autorise: false, raison: sante };

  if (compteurs.envoyesAujourdHui >= plafondDuJour(config, maintenant)) {
    return { autorise: false, raison: 'plafond' };
  }
  return { autorise: true };
}
