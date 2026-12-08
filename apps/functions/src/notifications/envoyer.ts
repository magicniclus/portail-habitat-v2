import { definition, estModele, type NomModele } from '@ph/core/notifications';
import { rendreEmail } from '@ph/emails';
import {
  annulerEnvoi,
  empreinteEmail,
  lireEnvoi,
  marquerEnvoye,
  noterEchec,
  signerJeton,
  type EnvoiEnFile,
} from '@ph/firebase/notifications';
import { varianteSujet } from '@ph/core/prospection';
import { lireModeleEmailProspection } from '@ph/firebase/prospection';
import type { Firestore } from 'firebase-admin/firestore';
import { encoreValable } from './conditions';
import { estAutorise, type EnvoiEmail, type EnvoiSms } from './fournisseurs';

/**
 * Réponse de la dernière porte : `null` = l'email est annulé. Sinon, `de` est l'expéditeur du
 * domaine d'envoi choisi (absent : expéditeur par défaut de la configuration).
 */
interface AutorisationProspection {
  de?: string;
  /** Identifiant du domaine d'envoi choisi (pour compter ses retours). */
  domaine?: string;
}

export interface ConfigEnvoi {
  db: Firestore;
  horloge: () => number;
  email: EnvoiEmail;
  sms: EnvoiSms;
  /** NOTIF_SIGNING_SECRET : jetons des liens de préférences et de désabonnement. */
  secret: string;
  /** Adresse publique du site, sans barre finale (liens absolus). */
  urlSite: string;
  expediteurs: { defaut: string; pro: string };
  repondreA?: string;
  editeur: string;
  listeBlanche?: string;
  /**
   * Prospection : expéditeur et fournisseur à part (jamais le domaine des emails de service), et
   * dernière porte avant le départ. Absent = aucun email de prospection ne part.
   */
  prospection?: {
    email: EnvoiEmail;
    de: string;
    repondreA?: string;
    /** Interrupteur, plafond du jour, taux de rebond, entreprise toujours contactable. */
    autoriser: (envoi: EnvoiEnFile) => Promise<AutorisationProspection | null>;
  };
}

export type IssueEnvoi = 'envoye' | 'ignore' | 'annule' | 'hors_liste_blanche';
const JOUR = 86_400_000;

/** Lien absolu avec suivi de campagne (EMAILS §3 : `lien(route, { utm_campaign })`). */
export function lienAbsolu(urlSite: string, route: string, modele: string): string {
  const url = new URL(route, `${urlSite}/`);
  if (url.origin === new URL(urlSite).origin) {
    url.searchParams.set('utm_source', 'email');
    url.searchParams.set('utm_campaign', modele);
  }
  return url.toString();
}

function absolutiser(c: ConfigEnvoi, modele: string, d: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(d).map(([k, v]) =>
      typeof v === 'string' && (k === 'lien' || k.startsWith('lien')) && v.startsWith('/')
        ? [k, lienAbsolu(c.urlSite, v, modele)]
        : [k, v],
    ),
  );
}

/**
 * Tâche `envoyerEnvoi` : relit l'envoi, annule une relance devenue inutile, rend le modèle, envoie,
 * puis note le résultat. Lève une erreur pour que Cloud Tasks réessaie (5 fois au plus).
 */
export async function traiterEnvoi(
  c: ConfigEnvoi,
  envoiId: string,
  secrets: Record<string, string> = {},
): Promise<IssueEnvoi> {
  const s = { db: c.db, horloge: c.horloge };
  const envoi = await lireEnvoi(s, envoiId);
  if (!envoi || !estModele(envoi.modele)) return 'ignore';
  const nom = envoi.modele as NomModele;
  if (definition(nom).differe && !(await encoreValable(c.db, envoi))) {
    await annulerEnvoi(s, envoiId);
    return 'annule';
  }
  if (!estAutorise(envoi.destinataire, c.listeBlanche)) {
    await annulerEnvoi(s, envoiId);
    return 'hors_liste_blanche';
  }
  // Prospection : relue au départ. Interrupteur sur arrêt, plafond atteint, entreprise inscrite ou
  // opposée entre-temps, expéditeur non configuré : l'email est annulé, jamais envoyé.
  const prospection = definition(nom).categorie === 'prospection';
  const autorisation =
    prospection && envoi.canal === 'email' ? await c.prospection?.autoriser(envoi) : undefined;
  if (prospection && !autorisation) {
    await annulerEnvoi(s, envoiId);
    return 'annule';
  }

  const sujet = envoi.uid ? `u:${envoi.uid}` : `e:${empreinteEmail(envoi.destinataire)}`;
  const expireLe = c.horloge() + 90 * JOUR;
  const preferences = `${c.urlSite}/preferences?t=${signerJeton({ sujet, expireLe }, c.secret)}`;
  const desabonnement = `${c.urlSite}/api/desabonnement?t=${signerJeton({ sujet, categorie: envoi.categorie, expireLe }, c.secret)}`;
  const donnees = absolutiser(c, nom, { ...envoi.donnees, ...secrets });
  const def = definition(nom);

  try {
    // Prospection : version modifiée dans l'admin si elle existe et reste valide, sinon le modèle du code.
    // Une lecture impossible ne bloque jamais l'envoi : on retombe sur le modèle du code.
    const surcharge = prospection
      ? await lireModeleEmailProspection(c.db, nom).catch(() => null)
      : null;
    const rendu = await rendreEmail(nom, donnees, {
      ...(surcharge ? { surcharge } : {}),
      // Test A/B de l'objet : choix stable par entreprise, seulement si un objet B existe.
      ...(surcharge?.sujetB ? { variante: varianteSujet(envoi.refObjet, nom) } : {}),
      espace: envoi.artisanId ? 'pro' : 'particulier',
      pied: { preferences, desabonnement, aide: `${c.urlSite}/aide`, editeur: c.editeur },
    });
    let id: string;
    if (envoi.canal === 'sms') {
      id = (await c.sms.envoyer({ a: envoi.destinataire, texte: rendu.sms ?? rendu.sujet })).id;
    } else {
      const desabonnable = [
        'activite',
        'relance',
        'offres_pro',
        'marketing',
        'prospection',
      ].includes(def.categorie);
      const repondreA = prospection ? c.prospection!.repondreA : c.repondreA;
      id = (
        await (prospection ? c.prospection!.email : c.email).envoyer({
          de: prospection
            ? (autorisation?.de ?? c.prospection!.de)
            : def.charte === 'pro' || envoi.artisanId
              ? c.expediteurs.pro
              : c.expediteurs.defaut,
          a: envoi.destinataire,
          sujet: rendu.sujet,
          html: rendu.html,
          texte: rendu.texte,
          ...(repondreA ? { repondreA } : {}),
          ...(desabonnable
            ? {
                entetes: {
                  'List-Unsubscribe': `<${desabonnement}>`,
                  'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
                },
              }
            : {}),
        })
      ).id;
    }
    await marquerEnvoye(s, envoiId, id);
    return 'envoye';
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (await noterEchec(s, envoiId, message)) throw e;
    return 'ignore';
  }
}
