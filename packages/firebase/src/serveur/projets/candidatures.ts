import { ErreurMetier } from '@ph/core/erreurs';
import {
  finProjet,
  LIMITE_FICHES_LOT,
  ordreCandidatures,
  projetComplet,
  repartirLots,
  verifierMessageCandidature,
  type StatutCandidature,
} from '@ph/core/projets';
import { Timestamp, type DocumentReference, type Firestore } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import { auditerAdmin } from '../admin/audit';
import { versProjet, type ProjetDoc } from './lecture';

/**
 * Candidatures sur les projets (10/12/2026, remplace les propositions de devis) : l'entreprise
 * présente sa fiche sur un ou plusieurs lots, avec un mot facultatif. 5 fiches au plus par lot,
 * compteur tenu en transaction sur le projet (`fichesParLot`). Gratuit, aucune commission.
 * L'équipe valide et décide quand et à qui les fiches sont envoyées (`valideeLe`, `envoyeeLe`).
 */

type Services = { db: Firestore; horloge: () => number };

async function refProjetParNumero(db: Firestore, numero: number): Promise<DocumentReference> {
  const trouve = await db
    .collection(collections.projets)
    .where('numero', '==', numero)
    .limit(1)
    .get();
  const ref = trouve.docs[0]?.ref;
  if (!ref) throw new ErreurMetier('INTROUVABLE', 'Ce projet n’existe pas.');
  return ref;
}

const ouvert = (p: ProjetDoc, maintenant: number) => {
  const fin = finProjet(p);
  return p.statut === 'ouvert' && (fin === null || fin > maintenant);
};

/** Compteurs de lots modifiés de `delta` (+1 ou −1), jamais sous zéro ; état « complet » recalculé. */
function majLots(p: ProjetDoc, lots: readonly string[], delta: 1 | -1) {
  const fiches = { ...(p.fichesParLot ?? {}) };
  for (const l of lots) fiches[l] = Math.max(0, (fiches[l] ?? 0) + delta);
  return { fichesParLot: fiches, complet: projetComplet(p, fiches) };
}

export interface ResultatCandidature {
  acceptes: string[];
  complets: string[];
  /** Le projet n'a plus de place sur aucun lot. */
  projetComplet: boolean;
}

/** Métiers d'une fiche au plus (`entreeModifierFiche`, Ma fiche). */
const MAX_METIERS = 10;

/** Présenter sa fiche (artisan) : un seul clic, message facultatif contrôlé ici aussi. */
export async function presenterFiche(
  s: Services,
  e: {
    artisanId: string;
    numero: number;
    lots: string[];
    message: string;
    /** Ajoute à la fiche les métiers des lots choisis qui lui manquent (10 métiers au plus). */
    ajouterMetiers?: boolean;
  },
): Promise<ResultatCandidature> {
  const erreurMessage = verifierMessageCandidature(e.message);
  if (erreurMessage) throw new ErreurMetier('ENTREE_INVALIDE', erreurMessage);
  const refProjet = await refProjetParNumero(s.db, e.numero);
  const maintenant = s.horloge();
  return s.db.runTransaction(async (t) => {
    const refCand = s.db.doc(chemins.candidature(refProjet.id, e.artisanId));
    const [p, a, avant] = await Promise.all([
      t.get(refProjet),
      t.get(s.db.collection(collections.artisans).doc(e.artisanId)),
      t.get(refCand),
    ]);
    const projet = versProjet(p);
    if (!a.exists) throw new ErreurMetier('INTROUVABLE');
    if (!ouvert(projet, maintenant) || projet.complet)
      throw new ErreurMetier('PRECONDITION', 'Les candidatures sont fermées pour ce projet.');
    if (avant.exists && avant.get('statut') !== 'retiree')
      throw new ErreurMetier('CONFLIT', 'Votre fiche est déjà présentée sur ce projet.');
    const actuels = (a.get('metiers') as string[] | undefined) ?? [];
    // Métiers du projet seulement (lot = métier) : jamais un métier pris ailleurs que dans le projet.
    const ajouts = e.ajouterMetiers
      ? e.lots.filter(
          (m) =>
            (m === projet.metier || projet.metiersSecondaires.includes(m)) && !actuels.includes(m),
        )
      : [];
    if (ajouts.length && actuels.length + ajouts.length > MAX_METIERS)
      throw new ErreurMetier(
        'PRECONDITION',
        `Votre fiche a déjà ${actuels.length} métiers (${MAX_METIERS} au plus) : retirez-en un dans Ma fiche.`,
      );
    const metiers = [...actuels, ...ajouts];
    const { acceptes, complets } = repartirLots(projet, e.lots, metiers, projet.fichesParLot);
    if (!acceptes.length)
      throw new ErreurMetier(
        'PRECONDITION',
        complets.length
          ? `Ce lot est complet : ${LIMITE_FICHES_LOT} fiches déjà présentées.`
          : 'Votre métier ne correspond à aucun lot de ce projet.',
      );
    const t0 = Timestamp.fromMillis(maintenant);
    const droits = a.get('droits') as { formule?: string } | undefined;
    t.set(refCand, {
      schemaVersion: 1,
      artisanId: e.artisanId,
      nomEntreprise: (a.get('nomCommercial') as string | undefined) ?? '',
      lots: acceptes,
      message: e.message.trim(),
      statut: 'presentee',
      partenaire: droits?.formule === 'tout_inclus',
      presenteeLe: t0,
      updatedAt: t0,
    });
    if (ajouts.length) t.update(a.ref, { metiers, updatedAt: t0 });
    const maj = majLots(projet, acceptes, 1);
    t.update(refProjet, { ...maj, updatedAt: t0 });
    return { acceptes, complets, projetComplet: maj.complet };
  });
}

/** Tant que la fiche n'a pas été envoyée au client, l'artisan peut changer son mot ou se retirer. */
async function modifiable(s: Services, numero: number, artisanId: string) {
  const refProjet = await refProjetParNumero(s.db, numero);
  return { refProjet, refCand: s.db.doc(chemins.candidature(refProjet.id, artisanId)) };
}

export async function modifierMessageCandidature(
  s: Services,
  e: { artisanId: string; numero: number; message: string },
): Promise<void> {
  const erreurMessage = verifierMessageCandidature(e.message);
  if (erreurMessage) throw new ErreurMetier('ENTREE_INVALIDE', erreurMessage);
  const { refCand } = await modifiable(s, e.numero, e.artisanId);
  await s.db.runTransaction(async (t) => {
    const c = await t.get(refCand);
    if (!c.exists || c.get('statut') !== 'presentee' || c.get('envoyeeLe'))
      throw new ErreurMetier('PRECONDITION', 'Votre fiche a déjà été envoyée au client.');
    t.update(refCand, { message: e.message.trim(), updatedAt: Timestamp.fromMillis(s.horloge()) });
  });
}

/** Retire une candidature et libère sa place sur chaque lot (le projet peut redevenir ouvert). */
async function retirer(
  s: Services,
  refProjet: DocumentReference,
  artisanId: string,
  par: 'artisan' | 'equipe',
): Promise<void> {
  const refCand = s.db.doc(chemins.candidature(refProjet.id, artisanId));
  await s.db.runTransaction(async (t) => {
    const [p, c] = await Promise.all([t.get(refProjet), t.get(refCand)]);
    if (!c.exists || c.get('statut') === 'retiree') return;
    if (par === 'artisan' && (c.get('statut') !== 'presentee' || c.get('envoyeeLe')))
      throw new ErreurMetier('PRECONDITION', 'Votre fiche a déjà été envoyée au client.');
    const t0 = Timestamp.fromMillis(s.horloge());
    t.update(refCand, { statut: 'retiree', retireeLe: t0, updatedAt: t0 });
    t.update(refProjet, {
      ...majLots(versProjet(p), (c.get('lots') as string[]) ?? [], -1),
      updatedAt: t0,
    });
  });
}

export async function retirerCandidature(
  s: Services,
  e: { artisanId: string; numero: number },
): Promise<void> {
  const { refProjet } = await modifiable(s, e.numero, e.artisanId);
  await retirer(s, refProjet, e.artisanId, 'artisan');
}

// ---------- administration ----------

export interface CandidatureEquipe {
  artisanId: string;
  nomEntreprise: string;
  lots: string[];
  message: string;
  statut: StatutCandidature;
  partenaire: boolean;
  presenteeLe: number;
  valideeLe?: number;
  envoyeeLe?: number;
  vueLe?: number;
  contacteLe?: number;
  moderee: boolean;
}

const ms = (v: unknown) => (v instanceof Timestamp ? v.toMillis() : undefined);

/** Candidatures d'un projet, dans l'ordre où le client les verra (par ordre d'arrivée). */
export async function lireCandidaturesEquipe(
  db: Firestore,
  projetId: string,
): Promise<CandidatureEquipe[]> {
  const docs = (await db.collection(chemins.candidatures(projetId)).get()).docs;
  return ordreCandidatures(
    docs.map((d) => ({
      artisanId: d.id,
      nomEntreprise: (d.get('nomEntreprise') as string | undefined) ?? '',
      lots: (d.get('lots') as string[] | undefined) ?? [],
      message: (d.get('message') as string | undefined) ?? '',
      statut: d.get('statut') as StatutCandidature,
      partenaire: d.get('partenaire') === true,
      presenteeLe: ms(d.get('presenteeLe')) ?? 0,
      ...(ms(d.get('valideeLe')) ? { valideeLe: ms(d.get('valideeLe'))! } : {}),
      ...(ms(d.get('envoyeeLe')) ? { envoyeeLe: ms(d.get('envoyeeLe'))! } : {}),
      ...(ms(d.get('vueLe')) ? { vueLe: ms(d.get('vueLe'))! } : {}),
      ...(ms(d.get('contacteLe')) ? { contacteLe: ms(d.get('contacteLe'))! } : {}),
      moderee: d.get('moderee') === true,
    })),
  );
}

export type GesteCandidature = 'valider' | 'envoyer' | 'vue' | 'contacte' | 'retirer';

/**
 * Gestes de l'équipe sur une candidature : valider (SIREN, décennale vus), marquer envoyée au
 * client, vue, client a contacté, ou retirer (la place se libère). Audité.
 */
export async function gererCandidatureEquipe(
  s: Services,
  e: { acteurUid: string; projetId: string; artisanId: string; geste: GesteCandidature },
): Promise<void> {
  const refProjet = s.db.collection(collections.projets).doc(e.projetId);
  if (e.geste === 'retirer') await retirer(s, refProjet, e.artisanId, 'equipe');
  else {
    const refCand = s.db.doc(chemins.candidature(e.projetId, e.artisanId));
    const t0 = Timestamp.fromMillis(s.horloge());
    await s.db.runTransaction(async (t) => {
      const c = await t.get(refCand);
      if (!c.exists || c.get('statut') === 'retiree') throw new ErreurMetier('INTROUVABLE');
      const champs: Record<GesteCandidature, Record<string, unknown>> = {
        valider: { valideeLe: t0 },
        envoyer: { envoyeeLe: t0 },
        vue: { statut: 'vue', vueLe: t0 },
        contacte: { statut: 'contacte', contacteLe: t0 },
        retirer: {},
      };
      if (e.geste === 'envoyer' && !c.get('valideeLe'))
        throw new ErreurMetier('PRECONDITION', 'Validez d’abord cette fiche.');
      t.update(refCand, { ...champs[e.geste], updatedAt: t0 });
    });
  }
  await auditerAdmin(
    s.db,
    {
      acteurUid: e.acteurUid,
      action: 'adminGererCandidature',
      cible: chemins.candidature(e.projetId, e.artisanId),
      apres: { geste: e.geste },
    },
    s.horloge(),
  );
}

/** Modération : message modifié ou effacé par l'équipe (mêmes règles que pour l'artisan). */
export async function modererMessageCandidature(
  s: Services,
  e: { acteurUid: string; projetId: string; artisanId: string; message: string },
): Promise<void> {
  const erreurMessage = verifierMessageCandidature(e.message);
  if (erreurMessage) throw new ErreurMetier('ENTREE_INVALIDE', erreurMessage);
  const refCand = s.db.doc(chemins.candidature(e.projetId, e.artisanId));
  const avant = await refCand.get();
  if (!avant.exists) throw new ErreurMetier('INTROUVABLE');
  const t0 = Timestamp.fromMillis(s.horloge());
  await refCand.update({ message: e.message.trim(), moderee: true, updatedAt: t0 });
  await auditerAdmin(
    s.db,
    {
      acteurUid: e.acteurUid,
      action: 'adminModererCandidature',
      cible: refCand.path,
      avant: { message: avant.get('message') as string },
      apres: { message: e.message.trim() },
    },
    s.horloge(),
  );
}

/** Candidatures d'une entreprise (espace pro « Mes candidatures »), les plus récentes d'abord. */
export async function lireCandidaturesArtisan(db: Firestore, artisanId: string) {
  const docs = await db
    .collectionGroup('candidatures')
    .where('artisanId', '==', artisanId)
    .orderBy('presenteeLe', 'desc')
    .limit(100)
    .get()
    .then((q) => q.docs)
    // Index de groupe pas encore déployé : lecture projet par projet (120 plus récents).
    .catch(async () => {
      const projets = await db
        .collection(collections.projets)
        .orderBy('numero', 'desc')
        .limit(120)
        .get();
      const lus = await Promise.all(
        projets.docs.map((p) => db.doc(chemins.candidature(p.id, artisanId)).get()),
      );
      return lus
        .filter((d) => d.exists)
        .sort((x, y) => (ms(y.get('presenteeLe')) ?? 0) - (ms(x.get('presenteeLe')) ?? 0));
    });
  return Promise.all(
    docs.map(async (d) => {
      const projet = versProjet(await d.ref.parent.parent!.get());
      return {
        projet,
        lots: (d.get('lots') as string[] | undefined) ?? [],
        message: (d.get('message') as string | undefined) ?? '',
        statut: d.get('statut') as StatutCandidature,
        presenteeLe: ms(d.get('presenteeLe')) ?? 0,
        envoyee: Boolean(d.get('envoyeeLe')),
      };
    }),
  );
}

/**
 * Le propriétaire a envoyé les fiches au client (ou l'a relancé), lui-même : la date est notée sur
 * le projet ; à l'envoi, les candidatures validées pas encore envoyées le sont. Audité.
 */
export async function marquerEnvoiClient(
  s: Services,
  e: { acteurUid: string; projetId: string; quoi: 'envoi' | 'relance' },
): Promise<void> {
  const refProjet = s.db.collection(collections.projets).doc(e.projetId);
  const t0 = Timestamp.fromMillis(s.horloge());
  await s.db.runTransaction(async (t) => {
    const [p, cands] = await Promise.all([
      t.get(refProjet),
      t.get(s.db.collection(chemins.candidatures(e.projetId))),
    ]);
    if (!p.exists) throw new ErreurMetier('INTROUVABLE');
    if (e.quoi === 'relance' && !p.get('envoiClient.envoyeLe'))
      throw new ErreurMetier('PRECONDITION', 'Envoyez d’abord les fiches au client.');
    t.update(refProjet, {
      [e.quoi === 'envoi' ? 'envoiClient.envoyeLe' : 'envoiClient.relanceLe']: t0,
      updatedAt: t0,
    });
    if (e.quoi === 'envoi')
      for (const c of cands.docs)
        if (c.get('statut') !== 'retiree' && c.get('valideeLe') && !c.get('envoyeeLe'))
          t.update(c.ref, { envoyeeLe: t0, updatedAt: t0 });
    auditerAdmin(
      s.db,
      {
        acteurUid: e.acteurUid,
        action: e.quoi === 'envoi' ? 'adminEnvoiClientProjet' : 'adminRelanceClientProjet',
        cible: refProjet.path,
      },
      s.horloge(),
      t,
    );
  });
}

export interface SuiviPeriode {
  jours: number;
  projetsPublies: number;
  fichesPresentees: number;
  /** Fiches par projet publié, une décimale ; `null` sans projet. */
  moyenneFiches: number | null;
  /** Part des projets publiés où le client a contacté au moins un artisan (0–100) ; `null` sans projet. */
  partContactes: number | null;
  nouveauxArtisans: number;
}

/** Tableau de suivi de l'admin : 7 et 30 derniers jours (lectures bornées aux projets récents). */
export async function suiviCandidatures(
  db: Firestore,
  maintenant: number,
): Promise<SuiviPeriode[]> {
  const J = 86_400_000;
  const depuis30 = Timestamp.fromMillis(maintenant - 30 * J);
  const [projets, artisans] = await Promise.all([
    db.collection(collections.projets).where('publieLe', '>=', depuis30).get(),
    db.collection(collections.artisans).where('acquisition.source', '==', 'projets').get(),
  ]);
  const candidatures = await Promise.all(
    projets.docs.map(async (p) => ({
      publie: (p.get('publieLe') as Timestamp).toMillis(),
      cands: (await db.collection(chemins.candidatures(p.id)).get()).docs.filter(
        (c) => c.get('statut') !== 'retiree',
      ),
    })),
  );
  const inscrits = artisans.docs
    .map((a) => ms(a.get('acquisition.landingAt')) ?? ms(a.get('createdAt')) ?? 0)
    .filter(Boolean);
  return [7, 30].map((jours) => {
    const debut = maintenant - jours * J;
    const dansPeriode = candidatures.filter((p) => p.publie >= debut);
    const fiches = dansPeriode.reduce((n, p) => n + p.cands.length, 0);
    const contactes = dansPeriode.filter((p) =>
      p.cands.some((c) => c.get('statut') === 'contacte'),
    ).length;
    const n = dansPeriode.length;
    return {
      jours,
      projetsPublies: n,
      fichesPresentees: fiches,
      moyenneFiches: n ? Math.round((fiches / n) * 10) / 10 : null,
      partContactes: n ? Math.round((contactes / n) * 100) : null,
      nouveauxArtisans: inscrits.filter((t) => t >= debut).length,
    };
  });
}
