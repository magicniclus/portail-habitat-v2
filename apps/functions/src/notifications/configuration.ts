import { appAdmin } from '@ph/firebase/admin';
import {
  notifier as notifierFirestore,
  servicesNotifications,
  type Envoi,
} from '@ph/firebase/notifications';
import {
  autoriserEnvoiProspection,
  lireConfigProspection,
  lireDomainesEnvoi,
  noterDomaineEnvoi,
  refuserDepartProspection,
  reserverEnvoiDomaine,
} from '@ph/firebase/prospection';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import type { ConfigEnvoi } from './envoyer';
import { brevoSms, mailpit, resend, serveurEnvoi, smsCapture } from './fournisseurs';

/** Seule porte d'entrée des envois pour les Functions (EMAILS §1). */
export const notifier = (e: Envoi) => notifierFirestore(servicesNotifications(), e);

const env = (nom: string, defaut?: string) => {
  const v = process.env[nom] ?? defaut;
  if (v === undefined) throw new Error(`Variable d'environnement manquante : ${nom}`);
  return v;
};

/**
 * Prospection (D97) : serveur d'envoi maison (`PROSPECTION_ENVOI_URL` et `PROSPECTION_ENVOI_JETON`),
 * jamais le domaine des emails de service. L'expéditeur vient du domaine d'envoi choisi à chaque
 * départ (collection `domainesEnvoi`). Sans serveur configuré, ou sans domaine prêt à envoyer,
 * aucun email de prospection ne part, même interrupteur allumé. En simulation (capture locale),
 * sans aucun domaine configuré, l'expéditeur d'essai sert : jamais de vrai envoi.
 */
function configurationProspection(db: Firestore, capture: boolean): ConfigEnvoi['prospection'] {
  const url = process.env.PROSPECTION_ENVOI_URL;
  const jeton = process.env.PROSPECTION_ENVOI_JETON;
  if (!capture && (!url || !jeton)) return undefined;
  return {
    email: capture
      ? mailpit(env('MAILPIT_URL', 'http://127.0.0.1:8025'))
      : serveurEnvoi(url!, jeton!),
    de: process.env.PROSPECTION_EMAIL_FROM ?? 'Portail Travaux <bonjour@prospection.test>',
    ...(process.env.PROSPECTION_REPLY_TO ? { repondreA: process.env.PROSPECTION_REPLY_TO } : {}),
    autoriser: async (envoi) => {
      const maintenant = Date.now();
      // Une place sur le domaine qui a le plus de marge ; réservée avant le plafond général pour
      // qu'un refus faute de domaine ne consomme rien (un refus plus loin ne fait perdre qu'une
      // place de domaine : on se trompe toujours du côté prudent).
      const domaine = await reserverEnvoiDomaine(db, maintenant, await lireConfigProspection(db));
      if (!domaine && (!capture || (await lireDomainesEnvoi(db)).length > 0)) {
        await refuserDepartProspection(db, envoi, maintenant);
        return null;
      }
      if (!(await autoriserEnvoiProspection(db, envoi, maintenant))) return null;
      if (!domaine) return {};
      await noterDomaineEnvoi(db, envoi.id, domaine.id);
      return { de: domaine.de, domaine: domaine.id };
    },
  };
}

/**
 * Fournisseurs selon l'environnement : EMAIL_CAPTURE=mailpit en local et en staging (aucun envoi réel),
 * Resend et Brevo en production seulement.
 */
export function configurationEnvoi(): ConfigEnvoi {
  const capture =
    process.env.EMAIL_CAPTURE === 'mailpit' || process.env.FUNCTIONS_EMULATOR === 'true';
  const db = getFirestore(appAdmin());
  const prospection = configurationProspection(db, capture);
  return {
    db,
    horloge: Date.now,
    ...(prospection ? { prospection } : {}),
    email: capture
      ? mailpit(env('MAILPIT_URL', 'http://127.0.0.1:8025'))
      : resend(env('RESEND_API_KEY')),
    sms: capture ? smsCapture : brevoSms(env('BREVO_API_KEY'), env('SMS_SENDER', 'PortailTrav')),
    secret: env(
      'NOTIF_SIGNING_SECRET',
      capture ? 'secret-de-developpement-local-uniquement-32' : undefined,
    ),
    urlSite: env('NEXT_PUBLIC_SITE_URL', 'http://localhost:3000').replace(/\/$/, ''),
    expediteurs: {
      defaut: env('EMAIL_FROM', 'Portail Travaux <notifications@portailtravaux.fr>'),
      pro: env('EMAIL_FROM_PRO', 'Portail Travaux Pro <pro@notifications.portailtravaux.fr>'),
    },
    repondreA: process.env.EMAIL_REPLY_TO,
    editeur: env(
      'EDITEUR_MENTION',
      'Portail Travaux · [Raison sociale] · [Adresse postale de l’éditeur]',
    ),
    listeBlanche: process.env.EMAIL_WHITELIST,
  };
}
