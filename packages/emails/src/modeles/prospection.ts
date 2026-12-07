import { bouton, note, para, recap, titre, type Bloc } from '../blocs';
import { modele } from '../modele';

/**
 * Prospection des entreprises des listes publiques : un email, puis deux relances. Textes courts,
 * sans chiffre non sourcé ni promesse : d'où vient l'adresse, ce qu'est la fiche, comment la
 * reprendre ou la faire supprimer. Rien ne part tant que l'interrupteur de l'admin est sur arrêt.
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
}

const EX: Fiche = {
  nom: 'Bertrand Rénovation',
  metier: 'plombier',
  ville: 'Bordeaux',
  lien: 'https://portailtravaux.fr/entreprises/bertrand-renovation-bordeaux-55210055400013',
  rge: true,
  sourceAdeme: true,
};

const origine = (d: Fiche): Bloc =>
  note(
    `Pourquoi ce message : ${d.nom} figure dans ${d.sourceAdeme ? 'les listes publiques des entreprises RGE (ADEME) et ' : ''}le répertoire public des entreprises (Insee). ${d.sourceSite ? 'Portail Travaux a relevé cette adresse professionnelle sur le site internet de l’entreprise.' : 'Portail Travaux y a trouvé cette adresse professionnelle.'} Pour ne plus rien recevoir, utilisez le lien de désabonnement ci-dessous ; pour faire supprimer la fiche, le lien « Faire supprimer cette fiche » se trouve sur la page.`,
  );

export const modelesProspection = {
  'prospection-fiche': modele<Fiche>({
    sujet: (d) => `La fiche de ${d.nom} sur Portail Travaux`.slice(0, 59),
    preheader: () => 'Elle est gratuite. Vous pouvez la reprendre ou la faire supprimer.',
    blocs: (d) => [
      titre(`${d.nom} a une fiche sur Portail Travaux`),
      para(
        `Bonjour, Portail Travaux met en relation des particuliers qui ont un projet de travaux avec des artisans de leur secteur. Nous avons créé une fiche pour votre entreprise à partir des répertoires publics.`,
      ),
      recap([
        ['Entreprise', d.nom],
        ['Activité', d.metier],
        ['Commune', d.ville],
        ...(d.rge ? [['Qualification', 'RGE'] as [string, string]] : []),
      ]),
      para(
        'Elle n’affiche ni téléphone ni adresse. En la reprenant, vous choisissez ce qui s’affiche, vous ajoutez vos réalisations et vous recevez les demandes de particuliers de votre secteur. C’est gratuit.',
      ),
      bouton('Voir ma fiche', d.lien),
      origine(d),
    ],
    exemple: EX,
  }),
  'prospection-relance-1': modele<Fiche>({
    sujet: (d) => `${d.nom} : votre fiche attend votre accord`.slice(0, 59),
    preheader: () => 'Trois minutes pour la reprendre, un clic pour la supprimer.',
    blocs: (d) => [
      titre('Votre fiche est toujours sans propriétaire'),
      para(
        `Bonjour, la fiche de ${d.nom} (${d.metier} à ${d.ville}) est en ligne sur Portail Travaux, mais personne de votre entreprise ne l’a encore reprise.`,
      ),
      para(
        'La reprendre prend trois minutes : votre numéro SIREN, votre zone d’intervention, vos métiers. Vous recevez ensuite les demandes de particuliers près de chez vous, sans abonnement.',
      ),
      bouton('Reprendre ma fiche gratuitement', d.lien),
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
      para(
        'Elle reste en ligne, sans coordonnées. Vous pouvez la reprendre quand vous voulez, ou la faire supprimer depuis la page.',
      ),
      bouton('Voir ma fiche', d.lien),
      origine(d),
    ],
    exemple: EX,
  }),
};
