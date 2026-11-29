import type { PagePro } from '@ph/core/espace-pro';
import type { Route } from 'next';
import { routes } from '@/lib/routes';

/** Adresse de chaque page de l'espace pro (utilisable côté serveur, sans icônes). */
export const ADRESSES_PRO: Record<PagePro, Route> = {
  tableauDeBord: routes.proTableauDeBord,
  fiche: routes.proFiche,
  demandes: routes.proDemandes,
  site: routes.proSite,
  devis: routes.proDevis,
  appelsOffres: routes.proAppelsOffres,
  projets: routes.proProjets,
  avis: routes.proAvis,
  statistiques: routes.proStatistiques,
  dessin: routes.proPlans,
  equipe: routes.proEquipe,
  facturation: routes.proFacturation,
  compte: routes.proCompte,
  aide: routes.proAide,
};
