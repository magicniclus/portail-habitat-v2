import { motifSante, palierMiseEnReputation } from './interrupteur';

/**
 * Domaines d'envoi de la prospection : le propriétaire en ajoute autant qu'il veut (un par nom de
 * domaine acheté), chacun construit sa propre réputation. Le trafic est réparti entre ceux qui ont
 * de la marge ; un domaine en difficulté est mis en pause seul, sans arrêter les autres ni
 * toucher aux emails du site. Logique pure : aucun envoi ici.
 */
export interface DomaineEnvoi {
  /** Identifiant stable (le nom de domaine, avec des tirets). */
  id: string;
  /** Nom de domaine d'envoi, en minuscules (ex. `prospection.exemple.fr`). */
  domaine: string;
  /** Expéditeur complet : `Nom <adresse@domaine>`. */
  de: string;
  /** `actif` : peut envoyer (si vérifié et démarré) ; `pause` : mis de côté par le propriétaire. */
  statut: 'actif' | 'pause';
  /** Début de la mise en réputation (ms) : posé quand le propriétaire démarre le domaine. */
  demarreLe?: number;
  /** Plafond par jour de ce domaine une fois la montée terminée. */
  plafondJour: number;
  /** Signatures vérifiées dans le DNS (EMAILS §7) : aucun envoi sans les trois. */
  verifie: { spf: boolean; dkim: boolean; dmarc: boolean };
  /** Posé par la machine quand ce domaine dépasse un seuil ; levé par le propriétaire. */
  pauseAuto?: { le: number; motif: 'rebonds' | 'plaintes' };
}

const JOUR_MS = 86_400_000;

export const domaineVerifie = (d: DomaineEnvoi): boolean =>
  d.verifie.spf && d.verifie.dkim && d.verifie.dmarc;

/** Envois permis aujourd'hui à ce domaine ; 0 s'il ne peut pas partir. Tout doute vaut zéro. */
export function plafondDomaine(d: DomaineEnvoi, maintenant: number): number {
  if (d.statut !== 'actif' || d.pauseAuto || !domaineVerifie(d) || d.demarreLe === undefined) {
    return 0;
  }
  const regle = Math.max(0, Math.floor(d.plafondJour));
  const jour = Math.max(0, Math.floor((maintenant - d.demarreLe) / JOUR_MS));
  return Math.min(regle, palierMiseEnReputation(jour) ?? regle);
}

/** Domaine qui enverra le prochain email : celui qui a le plus de marge aujourd'hui. */
export function choisirDomaine(
  domaines: readonly DomaineEnvoi[],
  envoyesAujourdHui: Readonly<Record<string, number>>,
  maintenant: number,
): DomaineEnvoi | undefined {
  let meilleur: { d: DomaineEnvoi; marge: number } | undefined;
  for (const d of domaines) {
    const marge = plafondDomaine(d, maintenant) - (envoyesAujourdHui[d.id] ?? 0);
    if (marge <= 0) continue;
    if (!meilleur || marge > meilleur.marge || (marge === meilleur.marge && d.id < meilleur.d.id)) {
      meilleur = { d, marge };
    }
  }
  return meilleur?.d;
}

/** Même règle de santé que l'arrêt général, appliquée aux envois de ce seul domaine. */
export const motifPauseDomaine = motifSante;

const NOM_DOMAINE = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

export type NouveauDomaine =
  { ok: true; id: string; domaine: string; de: string } | { ok: false; raison: string };

/**
 * Contrôle l'ajout d'un domaine. `reserves` : domaines déjà utilisés par les emails du site, qu'on
 * ne doit jamais réutiliser pour la prospection (une mauvaise semaine y abîmerait les mots de passe).
 */
export function validerNouveauDomaine(e: {
  domaine: string;
  nomExpediteur: string;
  reserves?: readonly string[];
}): NouveauDomaine {
  const domaine = e.domaine.trim().toLowerCase();
  const nom = e.nomExpediteur.trim();
  if (!NOM_DOMAINE.test(domaine)) return { ok: false, raison: 'Nom de domaine invalide.' };
  if (!nom || /[<>"\r\n]/.test(nom)) return { ok: false, raison: 'Nom d’expéditeur invalide.' };
  if (e.reserves?.some((r) => r.toLowerCase() === domaine)) {
    return { ok: false, raison: 'Ce domaine sert déjà aux emails du site.' };
  }
  return {
    ok: true,
    id: domaine.replace(/\./g, '-'),
    domaine,
    de: `${nom} <bonjour@${domaine}>`,
  };
}
