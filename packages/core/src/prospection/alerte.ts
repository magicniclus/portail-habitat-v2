import { distanceKm } from '../matching/filtres';

/**
 * Alerte « une demande près de chez vous » (demande du propriétaire, 07/12/2026) : à chaque
 * nouveau projet à chiffrer, les entreprises non inscrites du même métier, à moins de 50 km,
 * reçoivent un email, tant qu'elles ne se sont pas désabonnées. Même interrupteur et mêmes
 * garde-fous que le reste de la prospection.
 */
export const RAYON_ALERTE_KM = 50;
/** Au plus une alerte par entreprise sur cette durée : dix projets publiés d'un coup = un email. */
const DELAI_ENTRE_ALERTES_MS = 20 * 3_600_000;
/** Les plus proches d'abord ; au-delà, l'alerte n'apporte rien au client et use la réputation d'envoi. */
export const ALERTES_MAX_PAR_PROJET = 300;

type Point = { latitude: number; longitude: number };

export interface EntrepriseAlertable {
  siret: string;
  email?: string;
  contact?: string;
  artisanId?: string;
  geo?: Point;
  metiers?: readonly string[];
  publication?: { etat?: string };
  sequence?: { projets?: readonly number[] };
  alerte?: { dernierLe?: number; projets?: readonly number[] };
}

export interface ProjetAAlerter {
  numero: number;
  geo: Point;
  metiersIds: readonly string[];
}

/** Entreprises à prévenir pour ce projet, de la plus proche à la plus lointaine. */
export function entreprisesAAlerter<E extends EntrepriseAlertable>(
  entreprises: readonly E[],
  projet: ProjetAAlerter,
  maintenant: number,
): (E & { distanceKm: number })[] {
  return entreprises
    .filter(
      (e) =>
        e.email &&
        e.geo &&
        e.contact === 'contactable' &&
        !e.artisanId &&
        e.publication?.etat === 'publiee' &&
        !e.sequence?.projets?.includes(projet.numero) &&
        !e.alerte?.projets?.includes(projet.numero) &&
        (e.alerte?.dernierLe ?? 0) <= maintenant - DELAI_ENTRE_ALERTES_MS &&
        (e.metiers ?? []).some((m) => projet.metiersIds.includes(m)),
    )
    .map((e) => ({ ...e, distance: distanceKm(e.geo!, projet.geo) }))
    .filter((e) => e.distance <= RAYON_ALERTE_KM)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, ALERTES_MAX_PAR_PROJET)
    .map(({ distance, ...e }) => ({
      ...(e as unknown as E),
      distanceKm: Math.max(1, Math.round(distance)),
    }));
}
