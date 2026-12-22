import { z } from '../zod';
import { MESSAGE_CANDIDATURE_MAX, verifierMessageCandidature } from '../projets/candidatures';
import { codePostal, email, id, telephoneFr } from './commun';
import { DELAIS_PROJET, ORIGINES_PROJET } from './projets';

/**
 * Entrées des actions « Projets à chiffrer » (D95). Les montants arrivent en euros entiers (champs
 * de saisie) et sont convertis en centimes par le serveur : jamais de flottant (règle 1).
 */
const euros = z.number().int().nonnegative().max(10_000_000);

/** Création ou modification d'un projet par l'équipe. */
export const entreeSaisieProjet = z
  .strictObject({
    projetId: id.optional(),
    origine: z.enum(ORIGINES_PROJET),
    demandeId: id.optional(),
    titre: z.string().trim().min(5, 'Un titre d’au moins 5 caractères').max(120),
    description: z.string().trim().min(20, 'Une description d’au moins 20 caractères').max(2000),
    metier: id,
    metiersSecondaires: z.array(id).max(10).default([]),
    pointsCles: z.array(z.string().trim().min(1).max(120)).max(8).default([]),
    ville: z.string().trim().min(1, 'La ville est obligatoire').max(80),
    codePostal,
    budgetMinEuros: euros.optional(),
    budgetMaxEuros: euros.optional(),
    delai: z.enum(DELAIS_PROJET),
    surfaceM2: z.number().int().positive().max(100_000).optional(),
    /** Coordonnées du client : jamais publiées, données à l'artisan retenu seulement. */
    client: z.strictObject({
      nom: z.string().trim().min(1, 'Le nom du client est obligatoire').max(120),
      email: email.optional(),
      telephone: telephoneFr.optional(),
      adresse: z.string().trim().max(200).optional(),
      notes: z.string().trim().max(2000).optional(),
    }),
  })
  .refine(
    (p) =>
      p.budgetMinEuros === undefined ||
      p.budgetMaxEuros === undefined ||
      p.budgetMinEuros <= p.budgetMaxEuros,
    { message: 'Le budget minimum dépasse le maximum', path: ['budgetMaxEuros'] },
  );
export type EntreeSaisieProjet = z.infer<typeof entreeSaisieProjet>;

export const entreeStatutProjet = z.strictObject({
  projetId: id,
  statut: z.enum(['ouvert', 'cloture']),
});

/**
 * Projet confié par une entreprise depuis son espace, pour qu'on lui trouve un partenaire
 * (gratuit pour elle ; 5 % pour le partenaire retenu). Relu et publié par l'équipe.
 */
export const entreeDeposerProjet = z
  .strictObject({
    titre: z.string().trim().min(5, 'Un titre d’au moins 5 caractères').max(120),
    description: z
      .string()
      .trim()
      .min(20, 'Décrivez les travaux (20 caractères au moins)')
      .max(2000),
    metier: id,
    ville: z.string().trim().min(1, 'La ville est obligatoire').max(80),
    codePostal,
    budgetMinEuros: euros.optional(),
    budgetMaxEuros: euros.optional(),
    delai: z.enum(DELAIS_PROJET),
    surfaceM2: z.number().int().positive().max(100_000).optional(),
    client: z.strictObject({
      nom: z.string().trim().min(1, 'Le nom du client est obligatoire').max(120),
      email: email.optional(),
      telephone: telephoneFr.optional(),
      adresse: z.string().trim().max(200).optional(),
      notes: z.string().trim().max(2000).optional(),
    }),
  })
  .refine(
    (p) =>
      p.budgetMinEuros === undefined ||
      p.budgetMaxEuros === undefined ||
      p.budgetMinEuros <= p.budgetMaxEuros,
    { message: 'Le budget minimum dépasse le maximum', path: ['budgetMaxEuros'] },
  );

/** Choix du partenaire par l'entreprise qui a confié le projet, parmi ceux présentés par l'équipe. */
export const entreeChoixPartenaire = z.strictObject({ projetId: id, artisanId: id });

/** Jour « AAAA-MM-JJ » (champ date natif), aujourd'hui ou dans le passé (contrôlé au serveur). */
const jour = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date invalide');

/** Import de lignes collées depuis un tableur : brouillons créés le jour choisi. */
export const entreeImportProjets = z.strictObject({
  texte: z.string().min(1, 'Collez au moins une ligne').max(100_000),
  date: jour,
});

const selection = z.array(id).min(1, 'Sélectionnez au moins un projet').max(100);

/** Date de publication de plusieurs brouillons d'un coup. */
export const entreeDateProjets = z.strictObject({ projetIds: selection, date: jour });

/** Suppression de plusieurs brouillons d'un coup (jamais un projet publié). */
export const entreeSupprimerProjets = z.strictObject({ projetIds: selection });

/** Recalculer textes et prix de projets importés plus tôt. */
export const entreeRecalculerProjets = z.strictObject({ projetIds: selection });

/** Prolonger la période de réponse de plusieurs projets ouverts. */
export const entreeProlongerProjets = z.strictObject({
  projetIds: selection,
  jours: z.number().int().min(1).max(60),
});

/** Publication de plusieurs brouillons d'un coup. */
export const entreePublierProjets = z.strictObject({ projetIds: selection });

/** Proposition d'un artisan : un devis de son espace ; le fichier PDF passe par une route dédiée. */
export const entreeProposerDevis = z.strictObject({
  numero: z.number().int().min(1750),
  devisId: id,
  message: z.string().trim().max(2000).default(''),
});

export const entreeProposerFichier = z.strictObject({
  numero: z.number().int().min(1750),
  montantHtEuros: euros.refine((v) => v > 0, 'Indiquez le montant HT de votre devis'),
  message: z.string().trim().max(2000).default(''),
});

/** Décision de l'équipe sur une proposition. */
export const entreeDecisionProposition = z.strictObject({
  projetId: id,
  artisanId: id,
  decision: z.enum(['transmise', 'retenue', 'non_retenue']),
});

/** Signature puis premier versement du client : la commission devient due, puis versée. */
export const entreeSignatureProposition = z.strictObject({
  projetId: id,
  artisanId: id,
  etape: z.enum(['signee', 'premier_versement', 'commission_versee']),
  montantSigneHtEuros: euros.optional(),
});

/** PDF déposé : 10 Mo au plus, vérifié par sa signature (« %PDF »), jamais par son seul nom. */
export const TAILLE_MAX_PROPOSITION = 10 * 1024 * 1024;
export const entreeDepotProposition = entreeProposerFichier.extend({
  contenu: z
    .instanceof(Uint8Array)
    .refine((c) => c.byteLength > 0 && c.byteLength <= TAILLE_MAX_PROPOSITION, {
      message: 'Le fichier doit faire 10 Mo au plus.',
    })
    .refine((c) => c[0] === 0x25 && c[1] === 0x50 && c[2] === 0x44 && c[3] === 0x46, {
      message: 'Déposez votre devis au format PDF.',
    }),
  nom: z.string().trim().min(1).max(200),
});

/** Message de candidature : facultatif, 300 caractères, sans téléphone, email ni lien. */
const messageCandidature = z
  .string()
  .trim()
  .max(MESSAGE_CANDIDATURE_MAX)
  .default('')
  .superRefine((m, ctx) => {
    const erreur = verifierMessageCandidature(m);
    if (erreur) ctx.addIssue({ code: 'custom', message: erreur });
  });

/** Espace pro : présenter sa fiche sur un projet (un ou plusieurs lots de ses métiers). */
export const entreePresenterFiche = z.strictObject({
  numero: z.number().int().min(1750),
  lots: z
    .array(z.string().regex(/^[a-z0-9-]{1,40}$/))
    .min(1)
    .max(10),
  message: messageCandidature,
  /** Inscription depuis un projet, métier différent : le métier du lot est ajouté à la fiche. */
  ajouterMetiers: z.boolean().optional(),
});

/** Espace pro : changer son mot pour le client (avant l'envoi au client). */
export const entreeMessageCandidature = z.strictObject({
  numero: z.number().int().min(1750),
  message: messageCandidature,
});

/** Espace pro : retirer sa candidature (avant l'envoi au client), la place se libère. */
export const entreeRetirerCandidature = z.strictObject({ numero: z.number().int().min(1750) });

/** Administration : geste sur une candidature, ou modération de son message. */
export const entreeGesteCandidature = z.strictObject({
  projetId: z.string().min(1).max(128),
  artisanId: z.string().min(1).max(128),
  geste: z.enum(['valider', 'envoyer', 'vue', 'contacte', 'retirer']),
});
export const entreeModererCandidature = z.strictObject({
  projetId: z.string().min(1).max(128),
  artisanId: z.string().min(1).max(128),
  message: messageCandidature,
});

/** Administration : fiches envoyées au client, ou client relancé (noté à la main par l'équipe). */
export const entreeEnvoiClientProjet = z.strictObject({
  projetId: z.string().min(1).max(128),
  quoi: z.enum(['envoi', 'relance']),
});
