import { euros, ventilation, type DonneesFactureElectronique } from './factureElectronique';

/**
 * Plateforme agréée (D62 : Super PDP) — état d'une facture transmise, lu dans la liste des statuts
 * reçus (ce n'est pas une machine à états : un statut s'ajoute, il ne remplace pas). Le plus
 * avancé l'emporte ; un refus ou une erreur l'emporte sur tout sauf l'encaissement.
 */
export type EtatPlateforme =
  'deposee' | 'transmise' | 'recue' | 'acceptee' | 'litige' | 'refusee' | 'erreur' | 'encaissee';

const PRIORITES: [EtatPlateforme, readonly string[]][] = [
  ['encaissee', ['fr:212']],
  ['erreur', ['api:invalid']],
  ['refusee', ['fr:210', 'fr:213', 'fr:501', 'api:rejected']],
  ['litige', ['fr:207', 'fr:208']],
  ['acceptee', ['fr:205', 'fr:206', 'fr:209', 'fr:211', 'api:accepted']],
  ['recue', ['fr:202', 'fr:203', 'fr:204', 'api:received', 'api:acknowledged']],
  ['transmise', ['fr:201', 'api:sent']],
];

export function etatPlateforme(codes: readonly string[]): EtatPlateforme {
  for (const [etat, liste] of PRIORITES) if (codes.some((c) => liste.includes(c))) return etat;
  return 'deposee';
}

export const LIBELLES_ETAT_PLATEFORME: Record<
  EtatPlateforme,
  { libelle: string; ton: 'neutre' | 'info' | 'succes' | 'attention' | 'danger' }
> = {
  deposee: { libelle: 'Déposée sur la plateforme', ton: 'neutre' },
  transmise: { libelle: 'Transmise au client', ton: 'info' },
  recue: { libelle: 'Reçue par le client', ton: 'info' },
  acceptee: { libelle: 'Acceptée par le client', ton: 'succes' },
  litige: { libelle: 'En litige ou suspendue', ton: 'attention' },
  refusee: { libelle: 'Refusée', ton: 'danger' },
  erreur: { libelle: 'Rejetée par la plateforme', ton: 'danger' },
  encaissee: { libelle: 'Encaissement déclaré', ton: 'succes' },
};

/** Plus rien à suivre : inutile d'interroger la plateforme. */
export const etatFinal = (e: EtatPlateforme) =>
  e === 'encaissee' || e === 'refusee' || e === 'erreur';

/**
 * Statut « Encaissée » (fr:212) d'une facture soldée : montant TTC encaissé par taux de TVA
 * (e-reporting des paiements de prestations), ventilé comme la facture. Franchise : taux 0.
 */
export function encaissementPlateforme(
  facture: Pick<DonneesFactureElectronique, 'lignes' | 'remisePct'>,
  franchiseTva: boolean,
  payeeLe: Date,
) {
  const date = payeeLe.toISOString().slice(0, 10);
  return [
    {
      reported_data: ventilation({ ...facture, vendeur: { franchiseTva } }).map((v) => ({
        type_code: 'MEN',
        amount: euros(v.base + v.tva),
        currency_code: 'EUR',
        value_percent: String(v.c.taux),
        date,
      })),
    },
  ];
}
