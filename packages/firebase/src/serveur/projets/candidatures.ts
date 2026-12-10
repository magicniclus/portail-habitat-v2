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

/** Présenter sa fiche (artisan) : un seul clic, message facultatif contrôlé ici aussi. */
export async function presenterFiche(
  s: Services,
  e: { artisanId: string; numero: number; lots: string[]; message: string },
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
    const metiers = (a.get('metiers') as string[] | undefined) ?? [];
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

/** Candidatures d'un projet, dans l'ordre où le client les verra (partenaires d'abord). */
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
  const q = await db
    .collectionGroup('candidatures')
    .where('artisanId', '==', artisanId)
    .orderBy('presenteeLe', 'desc')
    .limit(100)
    .get();
  return Promise.all(
    q.docs.map(async (d) => {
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
