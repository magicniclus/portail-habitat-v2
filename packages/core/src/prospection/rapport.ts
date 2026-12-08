/** Rapports de prospection : totaux et taux sur une période de jours. */
export interface JourRapport {
  jour: string;
  envoyes: number;
  delivres: number;
  ouverts: number;
  clics: number;
  rebonds: number;
  plaintes: number;
}

export interface TotauxRapport {
  envoyes: number;
  delivres: number;
  ouverts: number;
  clics: number;
  rebonds: number;
  plaintes: number;
}

export const PERIODES_RAPPORT = [7, 14, 30, 90] as const;
export type PeriodeRapport = (typeof PERIODES_RAPPORT)[number];

/** Lit `?jours=` : une des périodes proposées, 30 par défaut (jamais une valeur libre). */
export function lirePeriode(brut: string | string[] | undefined): PeriodeRapport {
  const n = Number(Array.isArray(brut) ? brut[0] : brut);
  return (PERIODES_RAPPORT as readonly number[]).includes(n) ? (n as PeriodeRapport) : 30;
}

export function totaux(jours: readonly JourRapport[]): TotauxRapport {
  const t: TotauxRapport = {
    envoyes: 0,
    delivres: 0,
    ouverts: 0,
    clics: 0,
    rebonds: 0,
    plaintes: 0,
  };
  for (const j of jours) {
    t.envoyes += j.envoyes;
    t.delivres += j.delivres;
    t.ouverts += j.ouverts;
    t.clics += j.clics;
    t.rebonds += j.rebonds;
    t.plaintes += j.plaintes;
  }
  return t;
}

/** Pourcentage avec une décimale ; null quand il n'y a rien d'envoyé (on affiche « — »). */
export const tauxPct = (n: number, sur: number): number | null =>
  sur > 0 ? Math.round((n / sur) * 1000) / 10 : null;
