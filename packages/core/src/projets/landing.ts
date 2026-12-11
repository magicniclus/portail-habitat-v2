/**
 * Textes des projets publiés (page liste, page projet, emails). Fonctionnement du 10/12/2026 :
 * l'artisan présente sa fiche, gratuitement, 0 % de commission ; le client le contacte directement.
 * Vouvoiement, phrases courtes ; jamais « lead », « lancement » ni chiffre inventé.
 */
export const LANDING_PROJETS = {
  titre: 'Projets de travaux près de chez vous · artisans | Portail Travaux',
  description:
    'Des clients cherchent un artisan près de chez vous. Présentez votre fiche gratuitement, 0 % de commission : le client vous contacte directement.',
  bandeau: 'Présenter votre fiche est gratuit · 0 % de commission',
  h1a: 'Des clients cherchent un artisan',
  h1b: 'près de chez vous',
  arguments: 'Gratuit · 0 % de commission · Le client vous contacte',
  cta: 'Présenter ma fiche',
  ctaClient: 'Présenter ma fiche au client',
  sousBouton: 'Gratuit · 2 minutes · Le client vous contacte directement',
  etapes: [
    {
      titre: 'Choisissez le projet',
      texte: 'Vous voyez le chantier, la ville et le budget estimé avant de vous engager.',
    },
    {
      titre: 'Présentez votre fiche',
      texte:
        'Elle se crée en 2 minutes à partir de votre numéro SIRET. Ajoutez un mot pour le client si vous le souhaitez.',
    },
    {
      titre: 'Le client vous contacte',
      texte: 'Il compare les fiches présentées et appelle directement l’artisan qu’il a choisi.',
    },
    {
      titre: 'Vous fixez la visite et faites votre devis',
      texte: '0 % de commission, même si vous signez.',
    },
  ],
  rendezVous: 'Une visite est toujours faite avec le client avant le devis définitif.',
  alertes: {
    titre: 'Aucun projet pour vous aujourd’hui ?',
    texte:
      'Inscrivez-vous gratuitement : vous recevrez chaque nouveau projet de votre secteur et de votre métier par email, dès sa publication.',
    cta: 'Recevoir les nouveaux projets de mon secteur',
  },
  faq: [
    {
      q: 'Est-ce vraiment gratuit ?',
      r: 'Oui. Vous présentez votre fiche sans carte bancaire et sans abonnement. Aucune commission, même si le client signe avec vous.',
    },
    {
      q: 'Dois-je envoyer un devis ?',
      r: 'Non. Vous présentez votre fiche, avec un mot pour le client si vous le souhaitez. Le devis se fait après la visite, avec l’outil de devis gratuit si vous le voulez.',
    },
    {
      q: 'Comment le client me contacte-t-il ?',
      r: 'Il reçoit les fiches présentées et contacte directement l’artisan qu’il a choisi, depuis sa fiche.',
    },
    {
      q: 'Combien d’artisans par projet ?',
      r: 'Les places sont limitées pour chaque type de travaux. Quand elles sont prises, le projet est complet.',
    },
    {
      q: 'Pourquoi ne voit-on pas le nom ni l’adresse du client ?',
      r: 'Pour protéger le client. C’est lui qui vous contacte, s’il choisit votre fiche.',
    },
    {
      q: 'Comment mettre toutes les chances de mon côté ?',
      r: 'Complétez votre fiche : présentation, logo, photos de chantiers et avis clients. C’est ce que le client regarde pour choisir.',
    },
  ],
} as const;
