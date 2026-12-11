import { formatEuros, formatFourchette, formatRelatif } from '../format';
import { distanceKm, type Point } from '../matching';
import type { DELAIS_PROJET, ORIGINES_PROJET, STATUTS_PROPOSITION } from '../schemas/projets';
import { etatLots } from './candidatures';

/**
 * Projets à chiffrer (décision D95) : numéros, commission du canal, vue publique sans donnée du
 * client, correspondance fiche ↔ projet, état d'une proposition vu par l'artisan. Fonctions pures.
 */

/** Numéro du premier projet publié (demande du propriétaire, 29/11/2026). */
export const NUMERO_PREMIER_PROJET = 1750;
export const numeroSuivant = (dernier: number | undefined) =>
  dernier === undefined ? NUMERO_PREMIER_PROJET : Math.max(dernier + 1, NUMERO_PREMIER_PROJET);

/** 5 % du montant HT signé, en points de base (canal « projets » seulement, D95). */
export const TAUX_COMMISSION_PROJETS_PB = 500;
export const commissionCentimes = (montantHtCentimes: number) =>
  Math.round((montantHtCentimes * TAUX_COMMISSION_PROJETS_PB) / 10_000);

/** Un projet publié reçoit des devis 7 jours, puis se clôture seul (modifiable par l'équipe). */
export const DUREE_PROJET_JOURS = 7;
export const DUREE_PROJET_MS = DUREE_PROJET_JOURS * 24 * 3600 * 1000;

/** Échéance d'un projet : celle enregistrée, sinon sa publication + 7 jours (projets plus anciens). */
export function finProjet(p: { clotureAutoLe?: Date | undefined; publieLe?: Date | undefined }) {
  if (p.clotureAutoLe) return p.clotureAutoLe.getTime();
  return p.publieLe ? p.publieLe.getTime() + DUREE_PROJET_MS : null;
}

/** Temps restant avant la clôture, découpé pour le compte à rebours ; `null` une fois échu. */
export function tempsRestant(fin: number, maintenant: number) {
  const ms = fin - maintenant;
  if (ms <= 0) return null;
  const s = Math.floor(ms / 1000);
  return {
    jours: Math.floor(s / 86_400),
    heures: Math.floor((s % 86_400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    secondes: s % 60,
  };
}

/** « 3 j 06 h », « 5 h 12 min », « 4 min » : le temps restant en un coup d'œil. */
export function texteTempsRestant(fin: number, maintenant: number): string | null {
  const t = tempsRestant(fin, maintenant);
  if (!t) return null;
  const d = (n: number) => String(n).padStart(2, '0');
  if (t.jours) return `${t.jours} j ${d(t.heures)} h`;
  if (t.heures) return `${t.heures} h ${d(t.minutes)} min`;
  return `${Math.max(1, t.minutes)} min`;
}

/** Sans réponse de l'équipe 7 jours après l'envoi : la proposition est considérée non retenue. */
export const DELAI_SANS_REPONSE_MS = 7 * 24 * 3600 * 1000;

export const cheminProjet = (numero: number) => `/pro/projets/${numero}`;

export const LIBELLES_DELAI: Record<(typeof DELAIS_PROJET)[number], string> = {
  des_que_possible: 'Dès que possible',
  sous_1_mois: 'Dans le mois',
  de_1_a_3_mois: 'Dans 1 à 3 mois',
  de_3_a_6_mois: 'Dans 3 à 6 mois',
  plus_de_6_mois: 'Dans plus de 6 mois',
  a_definir: 'Date à définir avec le client',
};

export const LIBELLES_ORIGINE: Record<(typeof ORIGINES_PROJET)[number], string> = {
  plan: 'Projet dessiné par le client avec notre outil de plans',
  partenaire: 'Projet transmis par un artisan partenaire',
  equipe: 'Projet qualifié par notre équipe',
};

export const departementDe = (codePostal: string) =>
  codePostal.startsWith('97') ? codePostal.slice(0, 3) : codePostal.slice(0, 2);

/** Ce que lit la vue publique : jamais de nom, d'adresse, de téléphone ni d'email. */
export interface ProjetLu {
  numero: number;
  statut: 'brouillon' | 'ouvert' | 'cloture';
  origine: (typeof ORIGINES_PROJET)[number];
  titre: string;
  description: string;
  metier: string;
  metiersSecondaires: readonly string[];
  pointsCles: readonly string[];
  ville: string;
  codePostal: string;
  geo: Point;
  budgetMinCentimes?: number | undefined;
  budgetMaxCentimes?: number | undefined;
  delai: (typeof DELAIS_PROJET)[number];
  surfaceM2?: number | undefined;
  publieLe?: Date | undefined;
  /** Clôture automatique prévue (projet ouvert). */
  clotureAutoLe?: Date | undefined;
  nbPropositions: number;
  /** Fiches présentées par lot (candidatures) ; absent sur les projets plus anciens. */
  fichesParLot?: Record<string, number> | undefined;
  /** Tous les lots ont leurs 5 fiches. */
  complet?: boolean | undefined;
}

export const CHAMPS_PUBLICS_PROJET = [
  'numero',
  'lien',
  'titre',
  'description',
  'metier',
  'metierId',
  'metiersSecondaires',
  'metiersIds',
  'pointsCles',
  'lieu',
  'departement',
  'budget',
  'delai',
  'surface',
  'origine',
  'publie',
  'ouvert',
  'fin',
  'budgetMax',
  'publieMs',
  'lots',
  'complet',
] as const;

export interface VuePubliqueProjet {
  numero: number;
  lien: string;
  titre: string;
  description: string;
  metier: string;
  metierId: string;
  metiersSecondaires: string[];
  /** Tous les métiers du projet (principal puis secondaires) : filtre de la landing. */
  metiersIds: string[];
  pointsCles: string[];
  lieu: string;
  departement: string;
  budget: string;
  delai: string;
  surface: string | null;
  origine: string;
  publie: string | null;
  ouvert: boolean;
  /** Fin des réponses (ms) pour le compte à rebours ; `null` sans échéance ou clôturé. */
  fin: number | null;
  /** Budget haut en centimes (tri et filtre du catalogue) ; `null` sans budget. */
  budgetMax: number | null;
  /** Publication (ms) : tri par date et badge « Nouveau ». */
  publieMs: number | null;
  /** Fiches présentées par lot (un lot = un métier) : chiffres seulement, jamais d'entreprise. */
  lots: { id: string; nom: string; presentees: number; limite: number; complet: boolean }[];
  /** Tous les lots sont complets : plus de candidature (le projet reste affiché). */
  complet: boolean;
}

function texteBudget(min?: number, max?: number): string {
  if (min !== undefined && max !== undefined) return formatFourchette(min, max);
  if (max !== undefined) return `Jusqu’à ${formatEuros(max, { decimales: 'jamais' })}`;
  if (min !== undefined) return `À partir de ${formatEuros(min, { decimales: 'jamais' })}`;
  return 'Budget à définir avec le client';
}

/** Vue publique d'un projet (landing, page projet, emails) : liste blanche de champs. */
export function vuePubliqueProjet(
  p: ProjetLu,
  ctx: { nomMetier: (id: string) => string | undefined; maintenant: number },
): VuePubliqueProjet {
  const nom = (id: string) => ctx.nomMetier(id) ?? id;
  const departement = departementDe(p.codePostal);
  const fin = finProjet(p);
  const lots = etatLots(p, p.fichesParLot);
  const complet = p.complet === true || lots.every((l) => l.complet);
  // Fermé aux candidatures : échéance passée ou tous les lots complets.
  const ouvert = p.statut === 'ouvert' && !complet && (fin === null || fin > ctx.maintenant);
  return {
    numero: p.numero,
    lien: cheminProjet(p.numero),
    titre: p.titre,
    description: p.description,
    metier: nom(p.metier),
    metierId: p.metier,
    metiersSecondaires: p.metiersSecondaires.map(nom),
    metiersIds: [p.metier, ...p.metiersSecondaires],
    pointsCles: [...p.pointsCles],
    lieu: `${p.ville} (${departement})`,
    departement,
    budget: texteBudget(p.budgetMinCentimes, p.budgetMaxCentimes),
    delai: LIBELLES_DELAI[p.delai],
    surface: p.surfaceM2 ? `${p.surfaceM2} m²` : null,
    origine: LIBELLES_ORIGINE[p.origine],
    publie: p.publieLe ? formatRelatif(p.publieLe, ctx.maintenant) : null,
    // Échéance passée : fermé tout de suite, même avant le passage de la tâche de clôture.
    ouvert,
    fin: ouvert ? fin : null,
    budgetMax: p.budgetMaxCentimes ?? p.budgetMinCentimes ?? null,
    publieMs: p.publieLe ? p.publieLe.getTime() : null,
    lots: lots.map((l) => ({
      id: l.lot,
      nom: nom(l.lot),
      presentees: l.presentees,
      limite: l.limite,
      complet: l.complet,
    })),
    complet,
  };
}

export interface FicheCorrespondance {
  metiers: readonly string[];
  zone?: { centre: Point; rayonKm: number } | undefined;
  /** Complétude de la fiche, 0–100 (`completudeFiche`). */
  completude: number;
  noteMoyenne?: number | undefined;
  nbAvis: number;
}

/**
 * Correspondance fiche ↔ projet (0–100), pour le tri des propositions par l'équipe : métier
 * (40, ou 20 pour un métier secondaire du projet), secteur (30), fiche complète (20), avis (10).
 */
export function correspondanceProjet(
  p: Pick<ProjetLu, 'metier' | 'metiersSecondaires' | 'geo'>,
  f: FicheCorrespondance,
): number {
  const metier = f.metiers.includes(p.metier)
    ? 40
    : p.metiersSecondaires.some((m) => f.metiers.includes(m))
      ? 20
      : 0;
  let secteur = 0;
  if (f.zone) {
    const d = distanceKm(f.zone.centre, p.geo);
    secteur = d <= f.zone.rayonKm ? 30 : d <= f.zone.rayonKm * 1.5 ? 15 : 0;
  }
  const fiche = (20 * Math.min(100, Math.max(0, f.completude))) / 100;
  const avis =
    f.nbAvis > 0 && f.noteMoyenne ? 10 * (f.noteMoyenne / 5) * Math.min(1, f.nbAvis / 5) : 0;
  return Math.round(Math.min(100, metier + secteur + fiche + avis));
}

export type EtatPropositionArtisan =
  'en_attente' | 'transmise' | 'retenue' | 'non_retenue' | 'retiree';

const MESSAGE_NON_RETENUE =
  'Votre candidature n’a pas été retenue pour ce projet. Vous pouvez répondre aux autres projets de votre secteur. Pour obtenir plus de réponses, complétez bien votre fiche : c’est elle que nous regardons en premier.';

/** État affiché à l'artisan : sans réponse au bout de 7 jours, « non retenue ». */
export function etatPropositionArtisan(
  p: { statut: (typeof STATUTS_PROPOSITION)[number]; envoyeeLe: Date },
  maintenant: number,
): { etat: EtatPropositionArtisan; libelle: string; message: string | null } {
  const enCours = p.statut === 'envoyee' || p.statut === 'transmise';
  if (enCours && maintenant - p.envoyeeLe.getTime() >= DELAI_SANS_REPONSE_MS)
    return { etat: 'non_retenue', libelle: 'Non retenue', message: MESSAGE_NON_RETENUE };
  switch (p.statut) {
    case 'envoyee':
      return {
        etat: 'en_attente',
        libelle: 'Envoyée',
        message: 'Notre équipe étudie votre proposition avant de la présenter au client.',
      };
    case 'transmise':
      return {
        etat: 'transmise',
        libelle: 'Présentée au client',
        message: 'Le client étudie votre proposition. Nous revenons vers vous dès qu’il a choisi.',
      };
    case 'retenue':
      return {
        etat: 'retenue',
        libelle: 'Retenue',
        message:
          'Le client a retenu votre proposition : ses coordonnées sont disponibles pour fixer le rendez-vous.',
      };
    case 'non_retenue':
      return { etat: 'non_retenue', libelle: 'Non retenue', message: MESSAGE_NON_RETENUE };
    default:
      return { etat: 'retiree', libelle: 'Retirée', message: null };
  }
}

export interface ContenuFicheProjets {
  description: string;
  logo: boolean;
  banniere: boolean;
  nbPhotos: number;
  nbAvis: number;
}

/** Nombre de points vérifiés par `conseilsFicheProjets` (progression de la fiche). */
export const POINTS_FICHE_PROJETS = 5;

/** Ce qui manque à la fiche pour obtenir plus de réponses, du plus important au moins important. */
export function conseilsFicheProjets(f: ContenuFicheProjets) {
  const conseils = [
    {
      cle: 'description',
      libelle: 'Présentez votre entreprise et vos spécialités (300 caractères au moins)',
      fait: f.description.trim().length >= 300,
    },
    { cle: 'logo', libelle: 'Ajoutez votre logo', fait: f.logo },
    { cle: 'photos', libelle: 'Ajoutez au moins 3 photos de vos chantiers', fait: f.nbPhotos >= 3 },
    { cle: 'avis', libelle: 'Demandez un avis à un ancien client', fait: f.nbAvis >= 1 },
    { cle: 'banniere', libelle: 'Ajoutez une bannière', fait: f.banniere },
  ];
  return conseils.filter((c) => !c.fait).map(({ cle, libelle }) => ({ cle, libelle }));
}
export { LANDING_PROJETS } from './landing';
export * from './import';
export * from './candidatures';
