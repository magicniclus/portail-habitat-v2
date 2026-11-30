/**
 * Textes de la landing des projets à chiffrer (D95, PROJETS §3). Le vocabulaire du site : projet,
 * devis, proposition, mise en relation ; jamais « lead ». Les 5 % ne concernent que ce canal.
 */
export const LANDING_PROJETS = {
  titre: 'Projets de travaux à chiffrer gratuitement · Portail Travaux Pro',
  description:
    'Des projets de travaux près de chez vous, publiés par notre équipe : proposez votre devis gratuitement. 5 % seulement si le client signe, au premier versement.',
  bandeau: 'Soumettre un devis est gratuit · 5 % seulement si le client signe',
  surtitre: 'Projets à chiffrer',
  h1a: 'Des projets de travaux près de chez vous,',
  h1b: 'à chiffrer gratuitement',
  sousTitre:
    'Des particuliers cherchent **un ou plusieurs artisans** pour leurs travaux. Ces projets viennent de **notre outil de plans** et de **nos artisans partenaires** : notre équipe les vérifie avant de les publier. Vous proposez votre devis **sans rien payer**.',
  points: [
    'Gratuit pour répondre',
    'Projets vérifiés par notre équipe',
    '5 % seulement à la signature',
  ],
  commission: {
    titre: 'Gratuit pour vous, 5 % seulement si le client signe',
    texte:
      'Répondre à un projet ne coûte rien. Si le client signe votre devis, vous nous versez 5 % du montant HT signé, au moment où le client vous fait son premier versement. Pas de signature, rien à payer. Cette commission ne concerne que les projets publiés sur cette page : vos propres clients restent à 0 %.',
  },
  etapes: [
    {
      titre: 'Choisissez un projet',
      texte:
        'Type de travaux, secteur, budget, délai : tout ce qu’il faut pour savoir si le projet est pour vous.',
    },
    {
      titre: 'Créez votre espace en 3 minutes',
      texte:
        'Votre numéro SIRET suffit : nous retrouvons votre entreprise et créons votre fiche. Logo facultatif.',
    },
    {
      titre: 'Envoyez votre devis',
      texte:
        'Rédigez-le avec notre logiciel de devis gratuit, ou déposez votre propre devis en PDF.',
    },
    {
      titre: 'Nous le présentons au client',
      texte:
        'Notre équipe transmet votre proposition. Si le client la retient, vous recevez ses coordonnées pour fixer le rendez-vous.',
    },
  ],
  rendezVous:
    'Un rendez-vous est toujours pris avec le client : votre devis n’est pas définitif tant que le chantier n’a pas été vu.',
  alertes: {
    titre: 'Aucun projet pour vous aujourd’hui ?',
    texte:
      'Inscrivez-vous gratuitement : vous recevrez chaque nouveau projet de votre secteur et de votre métier par email, dès sa publication.',
    cta: 'Recevoir les nouveaux projets de mon secteur',
  },
  faq: [
    {
      q: 'Est-ce vraiment gratuit de proposer un devis ?',
      r: 'Oui. Vous créez votre espace et envoyez votre proposition sans carte bancaire et sans abonnement. Vous ne payez que si le client signe votre devis : 5 % du montant HT signé.',
    },
    {
      q: 'Quand dois-je verser les 5 % ?',
      r: 'Au moment où le client vous fait son premier versement (acompte ou paiement). Tant que vous n’avez rien encaissé, vous ne nous devez rien.',
    },
    {
      q: 'D’où viennent ces projets ?',
      r: 'De particuliers qui ont dessiné leur projet avec notre outil de plans, et d’artisans partenaires qui nous transmettent des projets qu’ils ne peuvent pas prendre. Notre équipe vérifie chaque projet avant de le publier.',
    },
    {
      q: 'Pourquoi ne voit-on pas le nom ni l’adresse du client ?',
      r: 'Pour protéger le client. Notre équipe lui présente les propositions ; s’il retient la vôtre, vous recevez ses coordonnées pour fixer le rendez-vous sur place.',
    },
    {
      q: 'Mon devis m’engage-t-il ?',
      r: 'Non. Un rendez-vous est toujours pris avec le client : votre devis n’est pas définitif tant que vous n’avez pas vu le chantier.',
    },
    {
      q: 'Comment mettre toutes les chances de mon côté ?',
      r: 'Complétez bien votre fiche : présentation, logo, photos de chantiers et avis clients. C’est elle que nous regardons en premier pour choisir les propositions présentées au client.',
    },
  ],
} as const;
