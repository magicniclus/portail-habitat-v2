/** SIREN de la fiche à revendiquer d'où vient l'artisan (sessionStorage, effacé à la lecture). */
export const CLE_SIREN_FICHE = 'ph:siren-fiche';

export function lireSirenFiche(): string | null {
  try {
    const v = sessionStorage.getItem(CLE_SIREN_FICHE);
    sessionStorage.removeItem(CLE_SIREN_FICHE);
    return v && /^\d{9}$/.test(v) ? v : null;
  } catch {
    return null;
  }
}
