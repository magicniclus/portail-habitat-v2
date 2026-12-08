import { encoderGeohash } from '@ph/core/geo';
import {
  contactApresVerification,
  sansFiche,
  prioritePublication,
  type EntrepriseListe,
  type EtatContact,
  type VerificationRepertoire,
} from '@ph/core/prospection';
import { SCHEMA_VERSION } from '@ph/core/schemas';
import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins } from '../../chemins';
import { rangPremierContact, repartition } from './rang';

export interface BilanImportProspection {
  creees: number;
  misesAJour: number;
  inchangees: number;
  parContact: Partial<Record<EtatContact, number>>;
}

const LOT = 300;

/** Champs issus des listes publiques : les seuls qu'un import (ré)écrit. */
function champsImportes(e: EntrepriseListe, v: VerificationRepertoire | undefined) {
  return {
    siret: e.siret,
    siren: e.siren,
    nom: e.nom,
    ...(e.adresse ? { adresse: e.adresse } : {}),
    codePostal: e.codePostal,
    commune: e.commune,
    departement: e.departement,
    ...(e.geo ? { geo: e.geo, geohash: encoderGeohash(e.geo.latitude, e.geo.longitude) } : {}),
    ...(e.telephone ? { telephone: e.telephone } : {}),
    ...(e.email ? { email: e.email } : {}),
    ...(e.siteWeb ? { siteWeb: e.siteWeb } : {}),
    metiers: e.metiers,
    metierPrincipal: e.metierPrincipal,
    ...(e.rge ? { rge: e.rge } : {}),
    ...((e.codeNaf ?? v?.codeNaf) ? { codeNaf: e.codeNaf ?? v?.codeNaf } : {}),
    ...((e.codeNaf25 ?? v?.codeNaf25) ? { codeNaf25: e.codeNaf25 ?? v?.codeNaf25 } : {}),
    ...((e.entrepreneurIndividuel ?? v?.entrepreneurIndividuel) !== undefined
      ? { entrepreneurIndividuel: e.entrepreneurIndividuel ?? v?.entrepreneurIndividuel }
      : {}),
  };
}

/**
 * Charge les entreprises des listes publiques dans `entreprisesProspect/{siret}`. Rejouable :
 * un SIRET = un document ; une désinscription, un rebond ou une fiche déjà validée ne sont jamais
 * effacés ; un document identique n'est pas réécrit (COUTS.md, règle 5). N'envoie rien.
 */
export async function importerEntreprisesProspect(
  db: Firestore,
  entreprises: readonly EntrepriseListe[],
  verifications: ReadonlyMap<string, VerificationRepertoire>,
  maintenant: number,
  suivre?: (faites: number) => void,
): Promise<BilanImportProspection> {
  const bilan: BilanImportProspection = { creees: 0, misesAJour: 0, inchangees: 0, parContact: {} };
  const date = Timestamp.fromMillis(maintenant);
  for (let i = 0; i < entreprises.length; i += LOT) {
    const lot = entreprises.slice(i, i + LOT);
    const refs = lot.map((e) => db.doc(chemins.entrepriseProspect(e.siret)));
    const existants = await db.getAll(...refs);
    const ecritures = db.batch();
    let aEcrire = 0;
    const nouvelles: EntrepriseListe[] = [];
    lot.forEach((e, j) => {
      const avant = existants[j]!;
      const v = verifications.get(e.siret);
      const contact = contactApresVerification(
        e.contact,
        v?.verdict,
        avant.get('contact') as EtatContact | undefined,
      );
      bilan.parContact[contact] = (bilan.parContact[contact] ?? 0) + 1;
      const champs = { ...champsImportes(e, v), contact };
      if (!avant.exists) {
        ecritures.set(refs[j]!, {
          schemaVersion: SCHEMA_VERSION,
          createdAt: date,
          sources: e.sources,
          ...champs,
          publication: {
            // Fermée, diffusion partielle, introuvable : jamais de fiche.
            etat: sansFiche(contact) ? 'retiree' : 'attente',
            priorite: prioritePublication(e, new Date(maintenant).toISOString().slice(0, 10)),
          },
          ...(v ? { verifieLe: date } : {}),
        });
        bilan.creees += 1;
        aEcrire += 1;
        nouvelles.push(e);
        return;
      }
      const d = avant.data()!;
      const change = Object.entries(champs).some(
        ([k, val]) => JSON.stringify(d[k]) !== JSON.stringify(val),
      );
      const sources = [...new Set([...((d.sources as string[]) ?? []), ...e.sources])];
      const dejaRetiree =
        !sansFiche(contact) || (d.publication as { etat?: string })?.etat === 'retiree';
      if (!change && dejaRetiree && sources.length === ((d.sources as string[]) ?? []).length) {
        bilan.inchangees += 1;
        return;
      }
      const pub = d.publication as { etat?: string; sitemap?: number } | undefined;
      const publiee = pub?.etat === 'publiee';
      const aRetirer = sansFiche(contact) && pub?.etat !== 'retiree';
      if (aRetirer && pub?.sitemap !== undefined) {
        ecritures.update(db.doc(chemins.sitemapEntreprises(pub.sitemap)), {
          [`urls.${e.siret}`]: FieldValue.delete(),
          updatedAt: date,
        });
      }
      ecritures.update(refs[j]!, {
        ...champs,
        // Fermée ou passée en diffusion partielle depuis : la fiche sort du site et des plans.
        ...(aRetirer ? { 'publication.etat': 'retiree', 'publication.indexable': false } : {}),
        // File du premier contact : on en sort dès que l'entreprise n'est plus contactable, on y
        // entre si elle le devient alors que sa fiche est déjà en ligne.
        ...(contact !== 'contactable' && d.aContacterLe
          ? { aContacterLe: FieldValue.delete() }
          : {}),
        ...(contact === 'contactable' &&
        d.contact !== 'contactable' &&
        publiee &&
        champs.email &&
        !d.sequence &&
        !d.artisanId
          ? {
              aContacterLe: rangPremierContact(
                prioritePublication(e, new Date(maintenant).toISOString().slice(0, 10)),
              ),
            }
          : {}),
        sources,
        updatedAt: date,
        ...(v ? { verifieLe: date } : {}),
      });
      bilan.misesAJour += 1;
      aEcrire += 1;
    });
    if (nouvelles.length > 0) {
      ecritures.set(
        db.doc(chemins.statsProspection('total')),
        { schemaVersion: SCHEMA_VERSION, ...repartition('importees', nouvelles), updatedAt: date },
        { merge: true },
      );
    }
    if (aEcrire > 0) await ecritures.commit();
    suivre?.(Math.min(i + LOT, entreprises.length));
  }
  return bilan;
}
