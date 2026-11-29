import { alerte, bouton, etapes, note, para, recap, titre } from '../blocs';
import { modele } from '../modele';

/** Projets à chiffrer (D95, PROJETS §5) : emails aux artisans. */

interface NouveauProjet {
  numero: number;
  titre: string;
  metier: string;
  lieu: string;
  budget: string;
  delai: string;
  lien: string;
}

interface PropositionRecue {
  numero: number;
  titre: string;
  montant: string;
  lien: string;
}

interface PropositionRetenue {
  numero: number;
  titre: string;
  lien: string;
}

interface ConfieReponse {
  numero: number;
  titre: string;
  entreprise: string;
  montant: string;
  lien: string;
}

interface SansReponse {
  numero: number;
  titre: string;
  /** Ce qui manque à la fiche, du plus important au moins important (peut être vide). */
  conseils: string[];
  lienProjets: string;
  lienFiche: string;
}

const RDV =
  'Un rendez-vous est toujours pris avec le client : votre devis n’est pas définitif tant que le chantier n’a pas été vu.';

export const modelesProjets = {
  'projet-nouveau-secteur': modele<NouveauProjet>({
    sujet: (d) => `Projet n°${d.numero} à chiffrer : ${d.metier}`.slice(0, 59),
    preheader: (d) => `${d.lieu} · ${d.budget} · gratuit`,
    blocs: (d) => [
      titre('Un nouveau projet près de chez vous'),
      para(`${d.titre}. Proposer votre devis est gratuit.`),
      recap([
        ['Projet', `n°${d.numero}`],
        ['Travaux', d.metier],
        ['Secteur', d.lieu],
        ['Budget', d.budget],
        ['Délai', d.delai],
      ]),
      bouton('Voir le projet et proposer mon devis', d.lien),
      note('Les premiers devis sont souvent les plus regardés par le client.'),
    ],
    exemple: {
      numero: 1750,
      titre: 'Rénovation complète d’une salle de bains de 8 m²',
      metier: 'Plombier',
      lieu: 'Lyon (69)',
      budget: '8 000 – 12 000 €',
      delai: 'Dans 1 à 3 mois',
      lien: 'https://portailtravaux.fr/pro/projets/1750',
    },
  }),

  'projet-proposition-recue': modele<PropositionRecue>({
    sujet: (d) => `Proposition envoyée pour le projet n°${d.numero}`,
    preheader: (d) => `${d.montant} HT · étudiée par notre équipe`,
    blocs: (d) => [
      titre('Votre proposition est bien envoyée'),
      para(
        `Votre proposition de ${d.montant} HT pour « ${d.titre} » est arrivée. Notre équipe l’étudie puis la présente au client.`,
      ),
      etapes([
        ['Proposition envoyée', true],
        ['Présentée au client par notre équipe', false],
        ['Rendez-vous sur place avec le client', false],
      ]),
      alerte(RDV),
      bouton('Suivre ma proposition', d.lien),
    ],
    exemple: {
      numero: 1750,
      titre: 'Rénovation complète d’une salle de bains de 8 m²',
      montant: '9 800 €',
      lien: 'https://portailtravaux.fr/pro/projets-a-chiffrer',
    },
  }),

  'projet-proposition-retenue': modele<PropositionRetenue>({
    sujet: (d) => `Projet n°${d.numero} : votre proposition est retenue`,
    preheader: () => 'Les coordonnées du client sont dans votre espace',
    blocs: (d) => [
      titre('Le client a retenu votre proposition'),
      para(
        `Pour « ${d.titre} », le client a choisi votre proposition. Ses coordonnées sont dans votre espace : appelez-le pour fixer le rendez-vous sur place.`,
      ),
      alerte(RDV),
      note(
        'À la signature, 5 % du montant HT signé sont dus à la plateforme, à verser au premier paiement du client.',
      ),
      bouton('Voir les coordonnées du client', d.lien),
    ],
    exemple: {
      numero: 1750,
      titre: 'Rénovation complète d’une salle de bains de 8 m²',
      lien: 'https://portailtravaux.fr/pro/projets-a-chiffrer',
    },
  }),

  'projet-confie-reponse': modele<ConfieReponse>({
    sujet: (d) => `Projet n°${d.numero} : une entreprise vous est proposée`,
    preheader: (d) => `${d.entreprise} · ${d.montant} HT`,
    blocs: (d) => [
      titre('Une entreprise partenaire vous est proposée'),
      para(
        `Pour le projet « ${d.titre} » que vous nous avez confié, nous avons sélectionné la réponse de ${d.entreprise}. Comparez-la dans votre espace : c’est vous qui choisissez votre partenaire.`,
      ),
      recap([
        ['Entreprise', d.entreprise],
        ['Montant HT', d.montant],
      ]),
      note(
        'Ce service est gratuit pour vous : seule l’entreprise que vous choisissez verse 5 % du montant HT signé.',
      ),
      bouton('Voir la proposition', d.lien),
    ],
    exemple: {
      numero: 1750,
      titre: 'Installation électrique d’une extension de 30 m²',
      entreprise: 'Élec Rhône',
      montant: '6 400 €',
      lien: 'https://portailtravaux.fr/pro/projets-a-chiffrer/confies',
    },
  }),

  'projet-sans-reponse': modele<SansReponse>({
    sujet: (d) => `Projet n°${d.numero} : candidature non retenue`,
    preheader: () => 'D’autres projets vous attendent',
    blocs: (d) => [
      titre('Votre candidature n’a pas été retenue'),
      para(
        `Pour « ${d.titre} », le client n’a pas retenu votre proposition. D’autres projets de votre secteur attendent un devis : vous pouvez y répondre dès maintenant.`,
      ),
      ...(d.conseils.length
        ? [
            para(
              'Pour obtenir plus de réponses, complétez votre fiche : c’est elle que nous regardons en premier.',
            ),
            etapes(d.conseils.map((c) => [c, false] as [string, boolean])),
            bouton('Compléter ma fiche', d.lienFiche),
          ]
        : [bouton('Voir les autres projets', d.lienProjets)]),
    ],
    exemple: {
      numero: 1750,
      titre: 'Rénovation complète d’une salle de bains de 8 m²',
      conseils: ['Ajoutez votre logo', 'Ajoutez au moins 3 photos de vos chantiers'],
      lienProjets: 'https://portailtravaux.fr/pro/projets-a-chiffrer',
      lienFiche: 'https://portailtravaux.fr/pro/fiche',
    },
  }),
};
