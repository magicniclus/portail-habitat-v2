import {
  PUBLICATION_DEFAUT,
  ficheEntreprisePublique,
  quotaPublication,
  sansFiche,
  siretDuSlug,
  slugEntreprise,
  type ConfigPublication,
  type EntreprisePubliable,
  type FicheEntreprisePublique,
} from '@ph/core/prospection';
import { SCHEMA_VERSION } from '@ph/core/schemas';
import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import { rangPremierContact } from './rang';

/** Adresses par plan de site : bien en dessous de la limite (50 000) et du mébioctet par document. */
export const PLACES_PAR_SITEMAP = 5000;
const LOT = 400;
const TOTAL = 'total';

const jourDe = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export async function lireConfigPublication(db: Firestore): Promise<ConfigPublication> {
  const d = (await db.doc(chemins.configProspection()).get()).get('publication') as
    Partial<ConfigPublication> | undefined;
  // Fermée tant que l'admin n'a pas écrit `actif: true` : aucune valeur par défaut n'ouvre.
  return { ...PUBLICATION_DEFAUT, ...(d ?? {}), actif: d?.actif === true };
}

export interface BilanPublication {
  publiees: number;
  indexables: number;
  /** Pourquoi rien (ou moins que le quota) n'a été mis en ligne. */
  raison?: 'fermee' | 'quota_atteint' | 'plus_rien';
}

/**
 * Met en ligne la vague du jour : au plus le quota restant, les fiches les plus riches d'abord,
 * dans les départements ouverts. Les fiches indexables sont ajoutées aux plans de site.
 * Rejouable : une seconde exécution le même jour ne dépasse jamais le quota.
 */
export async function publierEntreprises(
  db: Firestore,
  maintenant: number,
): Promise<BilanPublication> {
  const config = await lireConfigPublication(db);
  const jour = jourDe(maintenant);
  const refJour = db.doc(chemins.statsProspection(jour));
  const refTotal = db.doc(chemins.statsProspection(TOTAL));
  const [statsJour, total] = await Promise.all([refJour.get(), refTotal.get()]);
  let quota = quotaPublication(config, (statsJour.get('publiees') as number | undefined) ?? 0);
  const bilan: BilanPublication = { publiees: 0, indexables: 0 };
  if (!config.actif) return { ...bilan, raison: 'fermee' };
  if (quota === 0) return { ...bilan, raison: 'quota_atteint' };

  let sitemap = (total.get('sitemapCourant') as number | undefined) ?? 0;
  let places = (total.get('sitemapPlaces') as number | undefined) ?? 0;
  const date = Timestamp.fromMillis(maintenant);

  while (quota > 0) {
    let requete = db
      .collection(collections.entreprisesProspect)
      .where('publication.etat', '==', 'attente');
    if (config.departements.length > 0) {
      requete = requete.where('departement', 'in', config.departements.slice(0, 30));
    }
    const lot = await requete.orderBy('publication.priorite').limit(Math.min(quota, LOT)).get();
    if (lot.empty) {
      bilan.raison = 'plus_rien';
      break;
    }
    const ecritures = db.batch();
    const parSitemap = new Map<number, Record<string, string>>();
    let indexables = 0;
    let ecartees = 0;
    const enLigne = new Map<string, Record<string, number>>();
    for (const d of lot.docs) {
      const e = d.data() as EntreprisePubliable & { publication: { priorite: number } };
      if (sansFiche(e.contact)) {
        ecritures.update(d.ref, { 'publication.etat': 'retiree', updatedAt: date });
        ecartees += 1;
        continue;
      }
      const indexable = e.publication.priorite <= config.indexerJusqua;
      const duDepartement = enLigne.get(e.departement) ?? {};
      for (const m of e.metiers) duDepartement[m] = (duDepartement[m] ?? 0) + 1;
      enLigne.set(e.departement, duDepartement);
      if (indexable) {
        if (places >= PLACES_PAR_SITEMAP) {
          sitemap += 1;
          places = 0;
        }
        const slug = slugEntreprise(e);
        const urls = parSitemap.get(sitemap) ?? {};
        urls[e.siret] = `${slug.slice(0, -15)}|${jour}`;
        parSitemap.set(sitemap, urls);
        places += 1;
        indexables += 1;
      }
      ecritures.update(d.ref, {
        'publication.etat': 'publiee',
        'publication.le': date,
        'publication.indexable': indexable,
        ...(indexable ? { 'publication.sitemap': sitemap } : {}),
        // Fiche en ligne et entreprise contactable : elle entre dans la file du premier contact
        // (rien ne part tant que l'interrupteur des envois est sur arrêt).
        ...(d.get('contact') === 'contactable' && d.get('email') && !d.get('sequence')
          ? { aContacterLe: rangPremierContact(e.publication.priorite) }
          : {}),
        updatedAt: date,
      });
    }
    for (const [n, urls] of parSitemap) {
      ecritures.set(
        db.doc(chemins.sitemapEntreprises(n)),
        { schemaVersion: SCHEMA_VERSION, urls, updatedAt: date },
        { merge: true },
      );
    }
    // Fiches en ligne par département et par métier : lues par le plan de site des grandes villes.
    for (const [departement, parMetier] of enLigne) {
      ecritures.set(
        db.doc(chemins.secteurProspection(departement)),
        {
          schemaVersion: SCHEMA_VERSION,
          enLigne: Object.fromEntries(
            Object.entries(parMetier).map(([m, n]) => [m, FieldValue.increment(n)]),
          ),
          updatedAt: date,
        },
        { merge: true },
      );
    }
    const compteurs = {
      schemaVersion: SCHEMA_VERSION,
      publiees: FieldValue.increment(lot.size - ecartees),
      indexables: FieldValue.increment(indexables),
      updatedAt: date,
    };
    ecritures.set(refJour, compteurs, { merge: true });
    ecritures.set(
      refTotal,
      { ...compteurs, sitemapCourant: sitemap, sitemapPlaces: places },
      { merge: true },
    );
    await ecritures.commit();
    bilan.publiees += lot.size - ecartees;
    bilan.indexables += indexables;
    quota -= lot.size;
  }
  return bilan;
}

/** Fiche publique par son adresse : une lecture, par identifiant. `null` si elle n'est pas en ligne. */
export async function lireFicheEntreprise(
  db: Firestore,
  slug: string,
  maintenant: number,
): Promise<
  { fiche: FicheEntreprisePublique; artisanId?: undefined } | { artisanId: string } | null
> {
  const siret = siretDuSlug(slug);
  if (!siret) return null;
  const d = await db.doc(chemins.entrepriseProspect(siret)).get();
  if (!d.exists) return null;
  const e = d.data() as EntreprisePubliable;
  // Entreprise inscrite depuis : la page renvoie vers sa vraie fiche.
  if (e.artisanId) return { artisanId: e.artisanId };
  const fiche = ficheEntreprisePublique(e, jourDe(maintenant));
  return fiche ? { fiche } : null;
}

/**
 * Retire une fiche à la demande de l'entreprise : hors ligne tout de suite, hors des plans de
 * site, et plus jamais contactée. Un nouvel import ne la remet pas en ligne.
 */
/** Retraits par jour, tous visiteurs confondus : au-delà, c'est un robot, on bloque et on regarde. */
const PLAFOND_RETRAITS_JOUR = 300;

export type IssueRetrait =
  { issue: 'retiree' | 'deja'; slug: string } | { issue: 'absente' | 'inscrite' | 'plafond' };

export async function retirerFicheEntreprise(
  db: Firestore,
  siret: string,
  maintenant: number,
  origine: 'formulaire' | 'admin' = 'formulaire',
): Promise<IssueRetrait> {
  const ref = db.doc(chemins.entrepriseProspect(siret));
  const refJour = db.doc(chemins.statsProspection(new Date(maintenant).toISOString().slice(0, 10)));
  return db.runTransaction(async (t): Promise<IssueRetrait> => {
    const d = await t.get(ref);
    if (!d.exists) return { issue: 'absente' };
    // Entreprise inscrite : la fiche est la sienne, elle se gère depuis son compte.
    if (d.get('artisanId')) return { issue: 'inscrite' };
    const slug = slugEntreprise(d.data() as { siret: string; nom: string; commune: string });
    if (d.get('publication.etat') === 'retiree') return { issue: 'deja', slug };
    const duJour = ((await t.get(refJour)).get('retirees') as number | undefined) ?? 0;
    if (origine === 'formulaire' && duJour >= PLAFOND_RETRAITS_JOUR) return { issue: 'plafond' };
    const date = Timestamp.fromMillis(maintenant);
    const etaitEnLigne = d.get('publication.etat') === 'publiee';
    const n = d.get('publication.sitemap') as number | undefined;
    t.update(ref, {
      'publication.etat': 'retiree',
      'publication.le': date,
      'publication.indexable': false,
      contact: 'desinscrit',
      retrait: { le: date, origine },
      aContacterLe: FieldValue.delete(),
      updatedAt: date,
    });
    t.set(
      refJour,
      { schemaVersion: SCHEMA_VERSION, retirees: FieldValue.increment(1), updatedAt: date },
      { merge: true },
    );
    if (n !== undefined) {
      t.update(db.doc(chemins.sitemapEntreprises(n)), {
        [`urls.${siret}`]: FieldValue.delete(),
        updatedAt: date,
      });
    }
    if (etaitEnLigne) {
      const metiers = (d.get('metiers') as string[] | undefined) ?? [];
      t.set(
        db.doc(chemins.secteurProspection(d.get('departement') as string)),
        {
          schemaVersion: SCHEMA_VERSION,
          enLigne: Object.fromEntries(metiers.map((m) => [m, FieldValue.increment(-1)])),
          updatedAt: date,
        },
        { merge: true },
      );
      t.set(
        db.doc(chemins.statsProspection(TOTAL)),
        { schemaVersion: SCHEMA_VERSION, retirees: FieldValue.increment(1), updatedAt: date },
        { merge: true },
      );
    }
    return { issue: 'retiree', slug };
  });
}

/** Adresses d'un plan de site (une lecture). */
export async function lireSitemapEntreprises(
  db: Firestore,
  n: number,
): Promise<{ slug: string; jour: string }[]> {
  const urls = ((await db.doc(chemins.sitemapEntreprises(n)).get()).get('urls') ?? {}) as Record<
    string,
    string
  >;
  return Object.entries(urls).map(([siret, v]) => {
    const [debut, jour] = v.split('|');
    return { slug: `${debut}-${siret}`, jour: jour ?? '' };
  });
}

/** Nombre de plans de site entamés (0 tant que rien n'est indexable). */
export async function nombreSitemapsEntreprises(db: Firestore): Promise<number> {
  const total = await db.doc(chemins.statsProspection(TOTAL)).get();
  return (total.get('indexables') as number | undefined)
    ? ((total.get('sitemapCourant') as number | undefined) ?? 0) + 1
    : 0;
}

/** Adresse de la fiche d'un artisan inscrit et en ligne (`null` sinon). */
export async function slugFicheArtisan(db: Firestore, artisanId: string): Promise<string | null> {
  const d = await db.doc(chemins.artisanPublic(artisanId)).get();
  return d.get('enLigne') === true ? ((d.get('slug') as string | undefined) ?? null) : null;
}

/** Fiches en ligne par métier dans chaque département demandé (une lecture par département). */
export async function lireEntreprisesEnLigne(
  db: Firestore,
  departements: readonly string[],
): Promise<Record<string, Record<string, number>>> {
  if (!departements.length) return {};
  const docs = await db.getAll(...departements.map((d) => db.doc(chemins.secteurProspection(d))));
  return Object.fromEntries(
    docs.map((d, i) => [departements[i]!, (d.get('enLigne') ?? {}) as Record<string, number>]),
  );
}
