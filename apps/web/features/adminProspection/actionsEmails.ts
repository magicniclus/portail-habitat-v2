'use server';

import {
  controlerModeleEmail,
  MODELES_DE_DEPART,
  VARIABLES_EMAIL,
  type BlocEdite,
  type ModeleEmailEdite,
} from '@ph/core/prospection';
import {
  contenuEmailProspection,
  entreeModeleEmailProspection,
  entreeReinitModeleEmail,
} from '@ph/core/schemas';
import { z } from '@ph/core/zod';
import { MODELES_EMAIL, rendreEmail } from '@ph/emails';
import { appAdmin, bucketFichiers } from '@ph/firebase/admin';
import { clientAnthropic } from '@ph/firebase/ia';
import {
  enregistrerImageEmail,
  enregistrerModeleEmailAdmin,
  reinitialiserModeleEmailAdmin,
} from '@ph/firebase/prospection';
import { getFirestore } from 'firebase-admin/firestore';
import { revalidatePath } from 'next/cache';
import { actionAdmin } from '@/server/actionAdmin';
import { servicesComptes } from '@/server/espace';
import { lireSessionAdmin } from '@/server/sessionAdmin';

/** Back-office › Prospection › Emails : modifier un email, l'aperçu et l'aide de l'IA (rien n'est envoyé). */
const services = () => ({ db: getFirestore(appAdmin()), horloge: Date.now });
const fini = () => {
  revalidatePath('/admin/prospection', 'layout');
  return null;
};

const enregistrer = actionAdmin(
  {
    schema: entreeModeleEmailProspection,
    nom: 'adminModeleEmailProspection',
    permission: 'conversion.configurer',
  },
  async ({ nom, contenu, motif }, ctx) => {
    const r = await enregistrerModeleEmailAdmin(services(), {
      acteurUid: ctx.uid!,
      nom,
      contenu: contenu as ModeleEmailEdite,
      motif,
    });
    if (!r.ok) throw new Error(r.message);
  },
);
const reinitialiser = actionAdmin(
  {
    schema: entreeReinitModeleEmail,
    nom: 'adminReinitModeleEmailProspection',
    permission: 'conversion.configurer',
  },
  async ({ nom, motif }, ctx) => {
    await reinitialiserModeleEmailAdmin(services(), { acteurUid: ctx.uid!, nom, motif });
  },
);

/** Renvoie `null` si tout va bien, sinon le message à afficher (règle de contenu ou erreur). */
export async function enregistrerEmailProspection(e: z.input<typeof entreeModeleEmailProspection>) {
  const v = controlerModeleEmail(e.contenu as ModeleEmailEdite);
  if (!v.ok) return v.message;
  const r = await enregistrer(e);
  return r.ok ? fini() : (r.message ?? 'Erreur');
}
export async function reinitialiserEmailProspection(e: z.input<typeof entreeReinitModeleEmail>) {
  const r = await reinitialiser(e);
  return r.ok ? fini() : (r.message ?? 'Erreur');
}

const PIED = {
  preferences: '#',
  desabonnement: '#',
  aide: '#',
  editeur: 'Portail Travaux · adresse de l’éditeur (aperçu)',
};

/** Aperçu HTML avec les données d'exemple du modèle : jamais d'envoi, jamais de donnée réelle. */
export async function apercuEmailProspection(
  nom: string,
  contenu: unknown,
): Promise<{ html: string; sujet: string } | { erreur: string }> {
  const l = await lireSessionAdmin();
  if (l.etat !== 'ok' || !(l.session.permissions as readonly string[]).includes('conversion.lire'))
    return { erreur: 'Accès refusé.' };
  const p = contenuEmailProspection.safeParse(contenu);
  const modele = MODELES_EMAIL[nom as keyof typeof MODELES_EMAIL];
  if (!p.success || !nom.startsWith('prospection-') || !modele)
    return { erreur: 'Contenu invalide.' };
  const r = await rendreEmail(nom as never, modele.exemple as Record<string, unknown>, {
    pied: PIED,
    surcharge: p.data as ModeleEmailEdite,
  });
  return { html: r.html, sujet: r.sujet };
}

const SYSTEME_IA = `Tu rédiges des emails de prospection pour Portail Travaux, une plateforme qui met en relation des particuliers et des artisans du bâtiment. Le destinataire est une entreprise dont nous avons créé une fiche à partir de répertoires publics ; il peut la reprendre ou la faire supprimer.
Règles : français simple, ton sobre et respectueux, phrases courtes, aucune promesse ni chiffre inventé. Jamais le mot « lead » (dis « demande »), jamais « abonnement », aucun prix ni symbole €. Sur les projets, l'artisan présente sa fiche : c'est gratuit, 0 % de commission ; n'écris jamais « 5 % » ni « envoyer un devis » à propos d'un projet. Un bouton vers {{lien}} est obligatoire (reprise et suppression de la fiche). Variables autorisées dans les textes : ${VARIABLES_EMAIL.map((v) => `{{${v}}}`).join(', ')}. Pas de HTML. 4 à 8 blocs. Le sujet fait 70 caractères au plus. Tu réponds uniquement par le JSON demandé ; les champs inutilisés restent une chaîne vide.`;

const SCHEMA_IA = {
  type: 'object',
  additionalProperties: false,
  required: ['sujet', 'preheader', 'blocs'],
  properties: {
    sujet: { type: 'string' },
    preheader: { type: 'string' },
    blocs: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['type', 'texte', 'url', 'alt'],
        properties: {
          type: {
            type: 'string',
            enum: ['titre', 'sousTitre', 'paragraphe', 'bouton', 'note', 'separateur'],
          },
          texte: { type: 'string' },
          url: { type: 'string' },
          alt: { type: 'string' },
        },
      },
    },
  },
} as const;

type BrutIa = {
  sujet: string;
  preheader: string;
  blocs: { type: string; texte: string; url: string }[];
};

function versBloc(b: BrutIa['blocs'][number]): BlocEdite | null {
  switch (b.type) {
    case 'titre':
    case 'sousTitre':
    case 'paragraphe':
    case 'note':
      return { type: b.type, texte: b.texte };
    case 'bouton':
      return { type: 'bouton', texte: b.texte, url: b.url || '{{lien}}' };
    case 'separateur':
      return { type: 'separateur' };
    default:
      return null;
  }
}

/**
 * Propose une nouvelle version de l'email à partir d'une consigne (« plus court », « insiste sur la
 * suppression »…). Le résultat est contrôlé par les mêmes règles que l'enregistrement ; il n'est
 * jamais enregistré ni envoyé : la personne le relit, le modifie, puis l'enregistre.
 */
export async function proposerEmailProspection(
  nom: string,
  actuel: unknown,
  consigne: string,
): Promise<{ contenu: ModeleEmailEdite } | { erreur: string }> {
  const l = await lireSessionAdmin();
  if (
    l.etat !== 'ok' ||
    !(l.session.permissions as readonly string[]).includes('conversion.configurer')
  )
    return { erreur: 'Accès refusé.' };
  const cle = process.env.ANTHROPIC_API_KEY;
  if (!cle) return { erreur: 'L’IA n’est pas configurée (clé absente).' };
  const courant = contenuEmailProspection.safeParse(actuel);
  const depart = MODELES_DE_DEPART[nom];
  if (!courant.success || !depart || consigne.trim().length < 3 || consigne.length > 500)
    return { erreur: 'Consigne ou contenu invalide.' };
  try {
    const r = await clientAnthropic(cle)({
      modele: 'claude-haiku-5-5',
      systeme: SYSTEME_IA,
      contexte: `Email actuel (JSON) :\n${JSON.stringify(courant.data)}`,
      demande: consigne.trim(),
      schema: SCHEMA_IA as unknown as Record<string, unknown>,
      maxTokens: 2000,
    });
    if (r.refus) return { erreur: 'L’IA a décliné cette demande.' };
    const brut = JSON.parse(r.texte) as BrutIa;
    const propose: ModeleEmailEdite = {
      sujet: brut.sujet,
      preheader: brut.preheader,
      style: courant.data.style,
      blocs: brut.blocs.map(versBloc).filter((b): b is BlocEdite => b !== null),
    };
    const v = controlerModeleEmail(propose);
    return v.ok ? { contenu: propose } : { erreur: `Proposition hors règles : ${v.message}` };
  } catch {
    return { erreur: 'L’IA n’a pas pu répondre. Réessayez.' };
  }
}

const entreeEssai = z.strictObject({
  nom: z.string().min(3).max(60),
  contenu: contenuEmailProspection,
});

const essai = actionAdmin(
  {
    schema: entreeEssai,
    nom: 'adminEssaiEmailProspection',
    permission: 'conversion.configurer',
    rateLimit: { cle: 'admin-essai-email-prospection', max: 20, fenetre: '1h' },
  },
  async ({ nom, contenu }, ctx) => {
    const l = await lireSessionAdmin();
    if (l.etat !== 'ok') throw new Error('Session expirée.');
    const modele = MODELES_EMAIL[nom as keyof typeof MODELES_EMAIL];
    if (!nom.startsWith('prospection-') || !modele) throw new Error('Email inconnu.');
    // Toujours et seulement à l'adresse de la personne connectée : jamais à une entreprise.
    await servicesComptes().notifier({
      modele: 'prospection-essai',
      destinataire: { email: l.session.email },
      refObjet: `admins/${ctx.uid}`,
      variante: `essai:${Date.now()}`,
      donnees: { ...(modele.exemple as Record<string, unknown>), contenu },
    });
  },
);

/** Envoie l'email tel qu'il est à l'écran à l'adresse de la personne connectée, pour le relire dans sa boîte. */
export async function envoyerEssaiEmailProspection(
  nom: string,
  contenu: unknown,
): Promise<string | null> {
  const p = contenuEmailProspection.safeParse(contenu);
  if (!p.success) return 'Contenu invalide.';
  const v = controlerModeleEmail(p.data as ModeleEmailEdite);
  if (!v.ok) return v.message;
  const r = await essai({ nom, contenu: p.data });
  return r.ok ? null : (r.message ?? 'Erreur');
}

const televerserImage = actionAdmin(
  {
    // ~600 Ko d'image en base64 : reste sous la limite de 1 Mo d'une action serveur.
    schema: z.strictObject({ base64: z.string().min(10).max(900_000) }),
    nom: 'adminImageEmailProspection',
    permission: 'conversion.configurer',
  },
  async ({ base64 }) => {
    const r = await enregistrerImageEmail(bucketFichiers(), Buffer.from(base64, 'base64'));
    return r.ok ? { url: r.url } : { erreur: r.message };
  },
);

/** Dépose une image dans la médiathèque des emails ; rend son adresse publique. */
export async function envoyerImageEmailProspection(base64: string) {
  const r = await televerserImage({ base64 });
  if (!r.ok) return { erreur: r.message };
  return 'erreur' in r.data ? { erreur: r.data.erreur } : { url: r.data.url };
}
