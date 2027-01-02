import { bouton, note, para, recap, sousTitre, titre, type Bloc } from '../blocs';
import { modele } from '../modele';

/**
 * Prospection des entreprises des listes publiques : un email, puis deux relances. Textes courts,
 * sans chiffre non sourcé ni promesse : d'où vient l'adresse, ce qu'est la fiche, comment la
 * reprendre ou la faire supprimer. Rien ne part tant que l'interrupteur de l'admin est sur arrêt.
 *
 * Quand un vrai projet est ouvert dans le département de l'entreprise et pour son métier, il passe
 * en premier : c'est la raison la plus concrète de s'inscrire. Sans projet réel, l'email n'en
 * évoque aucun. Présenter sa fiche est gratuit, 0 % de commission (10/12/2026), et le mot
 * « abonnement » n'apparaît pas (PAIEMENTS §1).
 */
interface Fiche {
  nom: string;
  metier: string;
  ville: string;
  /** Fiche publique de l'entreprise (reprise et suppression s'y trouvent). */
  lien: string;
  /** Qualification RGE en cours de validité. */
  rge?: boolean;
  /** L'adresse vient des listes RGE publiées par l'ADEME (en cours ou passées). */
  sourceAdeme?: boolean;
  /** L'adresse a été relevée sur le site internet de l'entreprise. */
  sourceSite?: boolean;
  /** L'adresse vient de l'annuaire public des diagnostiqueurs immobiliers certifiés. */
  sourceDiagnostiqueurs?: boolean;
  /** Vrai projet à chiffrer, ouvert, du département et du métier de l'entreprise (jamais inventé). */
  projet?: { titre: string; lieu: string; budget: string; delai: string };
  /** Page publique du projet (aucune donnée du client). */
  lienProjet?: string;
  /** Alerte : distance à vol d'oiseau entre l'entreprise et le chantier, en km. */
  distanceKm?: number;
  /** Vraies demandes de travaux des 7 derniers jours dans le département (seuil atteint). */
  demandesSemaine?: number;
  /** Département de l'entreprise (« 33 »), avec `demandesSemaine`. */
  departement?: string;
}

const EX: Fiche = {
  nom: 'Bertrand Rénovation',
  metier: 'plombier',
  ville: 'Bordeaux',
  lien: 'https://portailtravaux.fr/entreprises/bertrand-renovation-bordeaux-55210055400013',
  rge: true,
  sourceAdeme: true,
  projet: {
    titre: 'Rénovation d’une salle de bain',
    lieu: 'Bordeaux (33)',
    budget: 'De 8 000 € à 12 000 €',
    delai: 'Sous 1 mois',
  },
  lienProjet: 'https://portailtravaux.fr/pro/projets/1750',
};

/** Mention d'origine de l'adresse : toujours ajoutée, même aux emails modifiés dans l'éditeur. */
export const origineProspection = (d: Fiche): Bloc => origine(d);

const origine = (d: Fiche): Bloc =>
  note(
    `Pourquoi ce message : ${d.nom} figure dans ${d.sourceAdeme ? 'les listes publiques des entreprises RGE (ADEME) et ' : ''}le répertoire public des entreprises (Insee). ${d.sourceSite ? 'Portail Travaux a relevé cette adresse professionnelle sur le site internet de l’entreprise.' : d.sourceDiagnostiqueurs ? 'Cette adresse professionnelle figure dans l’annuaire public des diagnostiqueurs immobiliers certifiés.' : 'Portail Travaux y a trouvé cette adresse professionnelle.'} Pour ne plus rien recevoir, utilisez le lien de désabonnement ci-dessous ; pour faire supprimer la fiche, le lien « Faire supprimer cette fiche » se trouve sur la page.`,
  );

/** « 47 demandes de travaux ces 7 derniers jours dans le 33 » : seulement avec un vrai chiffre. */
const phraseDemandes = (d: Fiche) =>
  d.demandesSemaine && d.departement
    ? `${d.demandesSemaine} demandes de travaux ces 7 derniers jours dans le ${d.departement}`
    : undefined;

const blocDemandes = (d: Fiche): Bloc[] => {
  const p = phraseDemandes(d);
  return p
    ? [
        para(
          `${p} sur Portail Travaux. Avec votre fiche, les particuliers de votre secteur vous trouvent et vous envoient leur demande directement.`,
        ),
      ]
    : [];
};

const GRATUIT_PROJET =
  'Vous proposer pour ce chantier est gratuit, 0 % de commission : le client reçoit votre fiche et vous appelle. Inscription gratuite, sans engagement.';

const carteProjet = (p: NonNullable<Fiche['projet']>): Bloc =>
  recap([
    ['Projet', p.titre, true],
    ['Lieu', p.lieu],
    ['Budget du client', p.budget],
    ['Délai souhaité', p.delai],
  ]);

/** Rappel de la fiche sous un projet : elle existe, elle est gratuite, on peut la supprimer. */
const rappelFiche = (d: Fiche): Bloc[] => [
  sousTitre(`La fiche de ${d.nom}`),
  para(
    'Votre entreprise a aussi une fiche sur Portail Travaux, créée à partir des répertoires publics, sans téléphone ni adresse. Vous pouvez la reprendre gratuitement ou la faire supprimer.',
  ),
  bouton('Voir ma fiche', d.lien),
];

const avecProjet = (d: Fiche): d is Fiche & Required<Pick<Fiche, 'projet' | 'lienProjet'>> =>
  Boolean(d.projet && d.lienProjet);

export const modelesProspection = {
  'prospection-fiche': modele<Fiche>({
    sujet: (d) =>
      (d.projet
        ? `Projet à chiffrer à ${d.projet.lieu}`
        : (phraseDemandes(d) ?? `La fiche de ${d.nom} sur Portail Travaux`)
      ).slice(0, 59),
    preheader: (d) =>
      d.projet
        ? `${d.projet.titre}. Vous proposer pour ce chantier est gratuit.`
        : 'Elle est gratuite. Vous pouvez la reprendre ou la faire supprimer.',
    blocs: (d) =>
      avecProjet(d)
        ? [
            titre(`Un client cherche un professionnel à ${d.projet.lieu}`),
            para(
              `Bonjour, Portail Travaux met en relation des particuliers qui ont un projet de travaux avec des entreprises de leur secteur. Ce projet est ouvert aux devis, et il correspond à l’activité de ${d.nom} (${d.metier}).`,
            ),
            carteProjet(d.projet),
            para(GRATUIT_PROJET),
            bouton('Voir le projet et envoyer mon devis', d.lienProjet),
            ...rappelFiche(d),
            origine(d),
          ]
        : [
            titre(`${d.nom} a une fiche sur Portail Travaux`),
            para(
              `Bonjour, Portail Travaux met en relation des particuliers qui ont un projet de travaux avec des artisans de leur secteur. Nous avons créé une fiche pour votre entreprise à partir des répertoires publics.`,
            ),
            ...blocDemandes(d),
            recap([
              ['Entreprise', d.nom],
              ['Activité', d.metier],
              ['Commune', d.ville],
              ...(d.rge ? [['Qualification', 'RGE'] as [string, string]] : []),
            ]),
            para(
              'Elle n’affiche ni téléphone ni adresse. En la reprenant, vous choisissez ce qui s’affiche, vous ajoutez vos réalisations et vous recevez les demandes de devis que les particuliers envoient depuis votre fiche. Inscription gratuite, sans engagement.',
            ),
            bouton('Voir ma fiche', d.lien),
            origine(d),
          ],
    exemple: EX,
  }),
  'prospection-demande': modele<Fiche>({
    sujet: (d) => `Nouvelle demande à ${d.projet?.lieu ?? d.ville}`.slice(0, 59),
    preheader: (d) =>
      `${d.projet?.titre ?? 'Un projet ouvert aux artisans'}. Vous proposer pour ce chantier est gratuit.`,
    blocs: (d) => [
      titre(
        d.distanceKm
          ? `Une demande à ${d.distanceKm} km de ${d.ville}`
          : 'Une demande près de chez vous',
      ),
      para(
        `Bonjour, un client vient de déposer un projet qui correspond à l’activité de ${d.nom} (${d.metier}). Il est ouvert aux devis dès maintenant.`,
      ),
      ...(avecProjet(d)
        ? [
            carteProjet(d.projet),
            para(GRATUIT_PROJET),
            bouton('Voir le projet et envoyer mon devis', d.lienProjet),
          ]
        : []),
      note(
        'Vous recevez ce message à chaque nouvelle demande à moins de 50 km de votre entreprise, une fois par jour au plus. Pour ne plus en recevoir, utilisez le lien de désabonnement ci-dessous.',
      ),
      origine(d),
    ],
    exemple: { ...EX, distanceKm: 12 },
  }),
  'prospection-relance-1': modele<Fiche>({
    sujet: (d) =>
      (d.projet
        ? `Ouvert aux devis : projet à ${d.projet.lieu}`
        : `${d.nom} : votre fiche attend votre accord`
      ).slice(0, 59),
    preheader: (d) =>
      d.projet
        ? `${d.projet.titre}. Ouvert aux devis.`
        : 'Trois minutes pour la reprendre, un clic pour la supprimer.',
    blocs: (d) =>
      avecProjet(d)
        ? [
            titre('Un projet ouvert aux devis près de chez vous'),
            para(
              `Bonjour, un projet est ouvert aux devis dans votre secteur en ce moment. Il correspond à l’activité de ${d.nom} (${d.metier}).`,
            ),
            carteProjet(d.projet),
            para(GRATUIT_PROJET),
            bouton('Voir le projet et envoyer mon devis', d.lienProjet),
            ...rappelFiche(d),
            origine(d),
          ]
        : [
            titre('Votre fiche est toujours sans propriétaire'),
            para(
              `Bonjour, la fiche de ${d.nom} (${d.metier} à ${d.ville}) est en ligne sur Portail Travaux, mais personne de votre entreprise ne l’a encore reprise.`,
            ),
            ...blocDemandes(d),
            para(
              'La reprendre prend trois minutes : votre numéro SIREN, votre zone d’intervention, vos métiers. Vous recevez ensuite les demandes de devis envoyées depuis votre fiche. Inscription gratuite, sans engagement.',
            ),
            bouton('Reprendre ma fiche gratuitement', d.lien),
            origine(d),
          ],
    exemple: EX,
  }),
  'prospection-essai': modele<Fiche & { sujet?: string }>({
    sujet: (d) => `[Essai] ${d.sujet ?? 'Aperçu'}`.slice(0, 59),
    preheader: () => 'Essai envoyé depuis l’admin : rien n’est parti vers une entreprise.',
    blocs: () => [note('Essai envoyé depuis l’admin. Rien n’est parti vers une entreprise.')],
    exemple: EX,
  }),
  'prospection-site': modele<Fiche>({
    sujet: (d) => `Un site internet gratuit pour ${d.nom}`.slice(0, 59),
    preheader: () => 'Une adresse en portailtravaux.fr, sans rien payer.',
    blocs: (d) => [
      titre(`Un site internet pour ${d.nom}`),
      para(
        'Bonjour, une fois votre fiche reprise, vous pouvez aussi créer le site internet de votre entreprise, gratuitement : une adresse en portailtravaux.fr, toutes vos pages, un éditeur simple et des modèles prêts à l’emploi.',
      ),
      para(
        'Les demandes envoyées depuis votre site arrivent directement chez vous. Une petite ligne « Propulsé par Portail Travaux » figure en bas du site.',
      ),
      bouton('Voir ma fiche', d.lien),
      origine(d),
    ],
    exemple: EX,
  }),
  'prospection-devis': modele<Fiche>({
    sujet: (d) => `Devis et factures gratuits pour ${d.nom}`.slice(0, 59),
    preheader: () => 'Les mentions obligatoires sont vérifiées pour vous.',
    blocs: (d) => [
      titre('Vos devis et vos factures, gratuitement'),
      para(
        'Bonjour, avec un compte Portail Travaux, vous créez vos devis et vos factures sans frais : les mentions obligatoires sont vérifiées avant l’envoi et vous téléchargez le PDF.',
      ),
      para('Cela vaut pour toutes les entreprises inscrites, même sans offre payante.'),
      bouton('Voir ma fiche', d.lien),
      origine(d),
    ],
    exemple: EX,
  }),
  'prospection-relance-2': modele<Fiche>({
    sujet: () => 'Dernier message au sujet de votre fiche',
    preheader: () => 'Nous ne vous écrirons plus ensuite.',
    blocs: (d) => [
      titre('Dernier message de notre part'),
      para(
        `Bonjour, c’est notre dernier message au sujet de la fiche de ${d.nom}. Nous ne vous écrirons plus ensuite.`,
      ),
      ...(avecProjet(d)
        ? [
            para('Un projet est ouvert aux devis dans votre secteur en ce moment :'),
            carteProjet(d.projet),
            para(GRATUIT_PROJET),
            bouton('Voir le projet et envoyer mon devis', d.lienProjet),
          ]
        : []),
      para(
        'Votre fiche reste en ligne, sans coordonnées. Vous pouvez la reprendre quand vous voulez, ou la faire supprimer depuis la page.',
      ),
      bouton('Voir ma fiche', d.lien),
      origine(d),
    ],
    exemple: EX,
  }),
};
