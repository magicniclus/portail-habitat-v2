import { z } from '../zod';

/**
 * Ce que le répertoire public (API Recherche d'entreprises : Insee + registre national) dit
 * d'une entreprise. Seul `contactable` autorise un email de prospection.
 */
export type VerdictRepertoire =
  | 'contactable'
  | 'fermee'
  /** A demandé que ses données ne servent pas à la prospection commerciale. */
  | 'opposition'
  /** Le registre ne dit ni oui ni non : décision à valider avant tout contact. */
  | 'opposition_inconnue'
  /** A demandé la diffusion partielle de ses données (Insee). */
  | 'diffusion_partielle'
  | 'introuvable';

export interface VerificationRepertoire {
  verdict: VerdictRepertoire;
  codeNaf?: string;
  /** Nomenclature NAF 2025 (remplace l'ancienne en janvier 2027). */
  codeNaf25?: string;
  entrepreneurIndividuel?: boolean;
  dateCreation?: string;
}

const reponse = z.object({
  results: z.array(
    z.object({
      siren: z.string(),
      activite_principale: z.string().nullish(),
      activite_principale_naf25: z.string().nullish(),
      date_creation: z.string().nullish(),
      etat_administratif: z.string().nullish(),
      statut_diffusion: z.string().nullish(),
      opposition_diffusion_commerciale: z.boolean().nullish(),
      complements: z.object({ est_entrepreneur_individuel: z.boolean().nullish() }).nullish(),
      matching_etablissements: z
        .array(
          z.object({
            siret: z.string(),
            etat_administratif: z.string().nullish(),
            statut_diffusion_etablissement: z.string().nullish(),
          }),
        )
        .nullish(),
    }),
  ),
});

/** Lit la réponse de l'API pour une recherche par SIRET. Fonction pure. */
export function verifierAuRepertoire(brut: unknown, siret: string): VerificationRepertoire {
  const lu = reponse.safeParse(brut);
  const entreprise = lu.success
    ? lu.data.results.find((r) => r.siren === siret.slice(0, 9))
    : undefined;
  const etablissement = entreprise?.matching_etablissements?.find((e) => e.siret === siret);
  if (!entreprise || !etablissement) return { verdict: 'introuvable' };

  let verdict: VerdictRepertoire = 'contactable';
  if (entreprise.etat_administratif !== 'A' || etablissement.etat_administratif !== 'A') {
    verdict = 'fermee';
  } else if (entreprise.opposition_diffusion_commerciale === true) {
    verdict = 'opposition';
  } else if (
    entreprise.statut_diffusion === 'P' ||
    etablissement.statut_diffusion_etablissement === 'P'
  ) {
    verdict = 'diffusion_partielle';
  } else if (entreprise.opposition_diffusion_commerciale !== false) {
    verdict = 'opposition_inconnue';
  }

  const ei = entreprise.complements?.est_entrepreneur_individuel;
  return {
    verdict,
    ...(entreprise.activite_principale ? { codeNaf: entreprise.activite_principale } : {}),
    ...(entreprise.activite_principale_naf25
      ? { codeNaf25: entreprise.activite_principale_naf25 }
      : {}),
    ...(typeof ei === 'boolean' ? { entrepreneurIndividuel: ei } : {}),
    ...(entreprise.date_creation ? { dateCreation: entreprise.date_creation } : {}),
  };
}

const uniteLegale = reponse.shape.results.element;

/**
 * Lit un résultat d'une recherche en liste (25 entreprises par page) : même verdict, à la maille
 * de l'entreprise (le drapeau d'opposition est porté par l'unité légale). `null` si illisible.
 */
export function verifierUniteLegale(
  brut: unknown,
): ({ siren: string } & VerificationRepertoire) | null {
  const lu = uniteLegale.safeParse(brut);
  if (!lu.success) return null;
  const siret = `${lu.data.siren}00000`;
  const v = verifierAuRepertoire(
    {
      results: [
        {
          ...lu.data,
          matching_etablissements: [
            { siret, etat_administratif: 'A', statut_diffusion_etablissement: 'O' },
          ],
        },
      ],
    },
    siret,
  );
  return { siren: lu.data.siren, ...v };
}
