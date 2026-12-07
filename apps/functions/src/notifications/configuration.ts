import { appAdmin } from '@ph/firebase/admin';
import {
  notifier as notifierFirestore,
  servicesNotifications,
  type Envoi,
} from '@ph/firebase/notifications';
import { autoriserEnvoiProspection } from '@ph/firebase/prospection';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import type { ConfigEnvoi } from './envoyer';
import { brevoSms, mailpit, resend, smsCapture } from './fournisseurs';

/** Seule porte d'entrée des envois pour les Functions (EMAILS §1). */
export const notifier = (e: Envoi) => notifierFirestore(servicesNotifications(), e);

const env = (nom: string, defaut?: string) => {
  const v = process.env[nom] ?? defaut;
  if (v === undefined) throw new Error(`Variable d'environnement manquante : ${nom}`);
  return v;
};

/**
 * Prospection : expéditeur et clé à part (`PROSPECTION_EMAIL_FROM`, `PROSPECTION_RESEND_API_KEY`),
 * sur un domaine d'envoi distinct de celui des emails de service. Sans ces deux réglages, aucun
 * email de prospection ne part, même interrupteur allumé.
 */
function configurationProspection(db: Firestore, capture: boolean): ConfigEnvoi['prospection'] {
  const de = process.env.PROSPECTION_EMAIL_FROM;
  const cle = process.env.PROSPECTION_RESEND_API_KEY;
  if (!capture && (!de || !cle)) return undefined;
  return {
    email: capture ? mailpit(env('MAILPIT_URL', 'http://127.0.0.1:8025')) : resend(cle!),
    de: de ?? 'Portail Travaux <bonjour@prospection.test>',
    ...(process.env.PROSPECTION_REPLY_TO ? { repondreA: process.env.PROSPECTION_REPLY_TO } : {}),
    autoriser: (envoi) => autoriserEnvoiProspection(db, envoi, Date.now()),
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
