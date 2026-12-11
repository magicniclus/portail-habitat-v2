import { ErreurMetier } from '@ph/core/erreurs';
import { encoderGeohash } from '@ph/core/geo';
import { commissionCentimes, DUREE_PROJET_MS, finProjet, numeroSuivant } from '@ph/core/projets';
import type { EntreeSaisieProjet } from '@ph/core/schemas';
import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import { auditerAdmin } from '../admin/audit';
import { lireCandidaturesEquipe } from './candidatures';
import { versProjet, type ProjetDoc } from './lecture';

/**
 * Projets à chiffrer côté équipe (D95) : saisie, publication, clôture, décisions sur les
 * propositions et suivi de la commission. Chaque écriture est auditée dans sa transaction.
 */

type Services = { db: Firestore; horloge: () => number };
type Point = { latitude: number; longitude: number };

const enCentimes = (euros: number | undefined) => (euros === undefined ? undefined : euros * 100);
const sansIndefini = <T extends Record<string, unknown>>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

/** Téléphone saisi (« 06 12 34 56 78 ») → E.164 (« +33612345678 »). */
const versE164 = (t: string | undefined) =>
  t ? `+33${t.replace(/\s/g, '').replace(/^(\+33|0)/, '')}` : undefined;

/**
 * Crée (numéro suivant du compteur, à partir de 1750) ou modifie un projet. Le centre de la
 * commune vient du serveur (`centre`) : jamais du navigateur.
 */
export async function enregistrerProjet(
  s: Services,
  e: {
    acteurUid: string;
    saisie: EntreeSaisieProjet;
    centre: Point;
    datePrevueMs?: number;
    /** Projet confié par une entreprise depuis son espace (et non saisi par l'équipe). */
    deposant?: { artisanId: string; nom: string };
  },
): Promise<{ id: string; numero: number }> {
  const { saisie: x } = e;
  const t0 = Timestamp.fromMillis(s.horloge());
  const champs = sansIndefini({
    origine: x.origine,
    demandeId: x.demandeId,
    titre: x.titre,
    description: x.description,
    metier: x.metier,
    metiersSecondaires: x.metiersSecondaires,
    pointsCles: x.pointsCles,
    ville: x.ville,
    codePostal: x.codePostal,
    geo: e.centre,
    geohash: encoderGeohash(e.centre.latitude, e.centre.longitude, 9),
    budgetMinCentimes: enCentimes(x.budgetMinEuros),
    budgetMaxCentimes: enCentimes(x.budgetMaxEuros),
    delai: x.delai,
    surfaceM2: x.surfaceM2,
  });
  const client = sansIndefini({
    schemaVersion: 1,
    nom: x.client.nom,
    email: x.client.email,
    telephone: versE164(x.client.telephone),
    adresse: x.client.adresse,
    notes: x.client.notes,
    updatedAt: t0,
  });
  return s.db.runTransaction(async (t) => {
    if (x.projetId) {
      const ref = s.db.doc(chemins.projet(x.projetId));
      const avant = await t.get(ref);
      if (!avant.exists) throw new ErreurMetier('INTROUVABLE');
      // Champs facultatifs vidés : supprimés du document.
      const vides = ['budgetMinCentimes', 'budgetMaxCentimes', 'surfaceM2', 'demandeId']
        .filter((c) => !(c in champs))
        .reduce<Record<string, unknown>>((o, c) => ({ ...o, [c]: FieldValue.delete() }), {});
      t.update(ref, { ...champs, ...vides, updatedAt: t0 });
      t.set(s.db.doc(chemins.clientProjet(x.projetId)), client);
      auditerAdmin(
        s.db,
        { acteurUid: e.acteurUid, action: 'adminModifierProjet', cible: ref.path, apres: champs },
        s.horloge(),
        t,
      );
      return { id: ref.id, numero: avant.get('numero') as number };
    }
    const compteur = s.db.doc(chemins.compteurProjets());
    const c = await t.get(compteur);
    const numero = numeroSuivant(c.exists ? (c.get('dernier') as number) : undefined);
    const ref = s.db.collection(collections.projets).doc();
    t.set(compteur, { schemaVersion: 1, dernier: numero });
    t.create(ref, {
      schemaVersion: 1,
      createdAt: t0,
      numero,
      statut: 'brouillon',
      nbPropositions: 0,
      creePar: e.acteurUid,
      ...(e.datePrevueMs ? { datePrevue: Timestamp.fromMillis(e.datePrevueMs) } : {}),
      ...champs,
      ...(e.deposant
        ? { origine: 'partenaire', deposePar: e.deposant.artisanId, nomDeposant: e.deposant.nom }
        : {}),
    });
    t.create(s.db.doc(chemins.clientProjet(ref.id)), client);
    auditerAdmin(
      s.db,
      {
        acteurUid: e.acteurUid,
        action: e.deposant ? 'proConfierProjet' : 'adminCreerProjet',
        cible: ref.path,
        apres: { numero, ...(e.deposant ? { deposePar: e.deposant.artisanId } : {}) },
      },
      s.horloge(),
      t,
    );
    return { id: ref.id, numero };
  });
}

/** Publier (ouvert) ou clôturer. Renvoie le projet tel qu'il était avant (première publication). */
export async function changerStatutProjet(
  s: Services,
  e: { acteurUid: string; projetId: string; statut: 'ouvert' | 'cloture' },
): Promise<{ avant: ProjetDoc; premierePublication: boolean }> {
  const ref = s.db.doc(chemins.projet(e.projetId));
  const t0 = Timestamp.fromMillis(s.horloge());
  return s.db.runTransaction(async (t) => {
    const d = await t.get(ref);
    if (!d.exists) throw new ErreurMetier('INTROUVABLE');
    const avant = versProjet(d);
    const premierePublication = e.statut === 'ouvert' && !d.get('publieLe');
    // Date choisie sur le brouillon (import, modification groupée), jamais dans le futur.
    const prevue = d.get('datePrevue') as Timestamp | undefined;
    const publieLe = prevue && prevue.toMillis() < t0.toMillis() ? prevue : t0;
    t.update(ref, {
      statut: e.statut,
      updatedAt: t0,
      ...(premierePublication ? { publieLe, datePrevue: FieldValue.delete() } : {}),
      // Ouvert (ou rouvert) : 7 jours de réponses à partir de maintenant.
      ...(e.statut === 'ouvert'
        ? { clotureAutoLe: Timestamp.fromMillis(t0.toMillis() + DUREE_PROJET_MS) }
        : {}),
      ...(e.statut === 'cloture' ? { clotureLe: t0 } : { clotureLe: FieldValue.delete() }),
    });
    auditerAdmin(
      s.db,
      {
        acteurUid: e.acteurUid,
        action: e.statut === 'ouvert' ? 'adminPublierProjet' : 'adminCloturerProjet',
        cible: ref.path,
        avant: { statut: avant.statut },
        apres: { statut: e.statut },
      },
      s.horloge(),
      t,
    );
    return { avant, premierePublication };
  });
}

/**
 * Date de publication de plusieurs brouillons d'un coup (avant leur publication). Les projets déjà
 * publiés gardent la leur : refus de toute la sélection si elle en contient.
 */
export async function daterProjets(
  s: Services,
  e: { acteurUid: string; projetIds: string[]; dateMs: number },
): Promise<number> {
  const refs = [...new Set(e.projetIds)].map((id) => s.db.doc(chemins.projet(id)));
  const t0 = Timestamp.fromMillis(s.horloge());
  const datePrevue = Timestamp.fromMillis(e.dateMs);
  return s.db.runTransaction(async (t) => {
    const docs = await t.getAll(...refs);
    for (const d of docs) {
      if (!d.exists) throw new ErreurMetier('INTROUVABLE');
      if (d.get('statut') !== 'brouillon')
        throw new ErreurMetier(
          'PRECONDITION',
          `Le projet n°${d.get('numero') as number} est déjà publié : sa date ne change plus.`,
        );
    }
    for (const d of docs) {
      t.update(d.ref, { datePrevue, updatedAt: t0 });
      auditerAdmin(
        s.db,
        {
          acteurUid: e.acteurUid,
          action: 'adminDaterProjet',
          cible: d.ref.path,
          apres: { datePrevue: e.dateMs },
        },
        s.horloge(),
        t,
      );
    }
    return docs.length;
  });
}

/**
 * Suppression de projets (brouillons, ouverts ou clôturés) avec leurs coordonnées client et les
 * réponses des artisans. Refusée pour un projet dont une signature est suivie (commission de 5 %) :
 * toute la sélection est alors refusée. Renvoie les fichiers PDF à effacer du stockage.
 */
export async function supprimerProjets(
  s: Services,
  e: { acteurUid: string; projetIds: string[] },
): Promise<{ supprimes: number; fichiers: string[] }> {
  const refs = [...new Set(e.projetIds)].map((id) => s.db.doc(chemins.projet(id)));
  return s.db.runTransaction(async (t) => {
    const docs = await t.getAll(...refs);
    if (docs.some((d) => !d.exists)) throw new ErreurMetier('INTROUVABLE');
    const reponses = await Promise.all(
      docs.map((d) => t.get(s.db.collection(chemins.propositions(d.id)))),
    );
    docs.forEach((d, i) => {
      if (reponses[i]!.docs.some((r) => r.get('signature')))
        throw new ErreurMetier(
          'PRECONDITION',
          `Le projet n°${d.get('numero') as number} a une signature suivie (commission) : clôturez-le au lieu de le supprimer.`,
        );
    });
    const fichiers: string[] = [];
    docs.forEach((d, i) => {
      for (const r of reponses[i]!.docs) {
        const f = r.get('fichier') as { storagePath?: string } | undefined;
        if (f?.storagePath) fichiers.push(f.storagePath);
        t.delete(r.ref);
      }
      t.delete(s.db.doc(chemins.clientProjet(d.id)));
      t.delete(d.ref);
      auditerAdmin(
        s.db,
        {
          acteurUid: e.acteurUid,
          action: 'adminSupprimerProjet',
          cible: d.ref.path,
          avant: {
            numero: d.get('numero') as number,
            titre: d.get('titre') as string,
            statut: d.get('statut') as string,
            reponses: reponses[i]!.size,
          },
        },
        s.horloge(),
        t,
      );
    });
    return { supprimes: docs.length, fichiers };
  });
}

/**
 * Prolonge de `jours` la période de réponse de projets ouverts (à partir de l'échéance prévue, ou
 * de maintenant si elle est passée ou absente). Un brouillon ou un projet clôturé est refusé.
 */
export async function prolongerProjets(
  s: Services,
  e: { acteurUid: string; projetIds: string[]; jours: number },
): Promise<number> {
  const refs = [...new Set(e.projetIds)].map((id) => s.db.doc(chemins.projet(id)));
  const maintenant = s.horloge();
  return s.db.runTransaction(async (t) => {
    const docs = await t.getAll(...refs);
    for (const d of docs) {
      if (!d.exists) throw new ErreurMetier('INTROUVABLE');
      if (d.get('statut') !== 'ouvert')
        throw new ErreurMetier(
          'PRECONDITION',
          `Le projet n°${d.get('numero') as number} n’est pas ouvert : publiez-le ou rouvrez-le d’abord.`,
        );
    }
    for (const d of docs) {
      const avant = finProjet(versProjet(d)) ?? 0;
      const fin = Math.max(avant, maintenant) + e.jours * 24 * 3600 * 1000;
      t.update(d.ref, {
        clotureAutoLe: Timestamp.fromMillis(fin),
        updatedAt: Timestamp.fromMillis(maintenant),
      });
      auditerAdmin(
        s.db,
        {
          acteurUid: e.acteurUid,
          action: 'adminProlongerProjet',
          cible: d.ref.path,
          apres: { clotureAutoLe: fin },
        },
        maintenant,
        t,
      );
    }
    return docs.length;
  });
}

/**
 * Tâche planifiée : les projets ouverts dont l'échéance est passée sont clôturés (date de clôture =
 * l'échéance). Lecture sur le seul statut, filtre en mémoire : aucun index à déployer.
 */
export async function cloturerProjetsEchus(s: Services): Promise<number> {
  const r = await s.db.collection(collections.projets).where('statut', '==', 'ouvert').get();
  return (await cloturerSiEchus(s, r.docs.map(versProjet))).length;
}

/**
 * Clôture, parmi des projets déjà lus, ceux dont l'échéance est passée (statut `cloture`, date =
 * l'échéance) et les marque clôturés dans la liste reçue. Appelée à chaque lecture des pages
 * (clôture immédiate, même sans la tâche planifiée). Renvoie les identifiants clôturés.
 */
export async function cloturerSiEchus(s: Services, projets: ProjetDoc[]): Promise<string[]> {
  const maintenant = s.horloge();
  const echus = projets.filter((p) => {
    const fin = finProjet(p);
    return p.statut === 'ouvert' && fin !== null && fin <= maintenant;
  });
  for (const p of echus) {
    const fin = finProjet(p)!;
    await s.db.doc(chemins.projet(p.id)).update({
      statut: 'cloture',
      clotureLe: Timestamp.fromMillis(fin),
      updatedAt: Timestamp.fromMillis(maintenant),
    });
    p.statut = 'cloture';
    p.clotureLe = new Date(fin);
  }
  return echus.map((p) => p.id);
}

/**
 * Textes et budget recalculés (import, grille de prix actuelle) : `calculer` reçoit la description
 * et la ville de chaque projet et renvoie la mise à jour, ou `null` pour le laisser tel quel.
 */
export async function recalculerProjets(
  s: Services,
  e: {
    acteurUid: string;
    projetIds: string[];
    calculer: (
      description: string,
      ville: string,
    ) => { description: string; budget: { minCentimes: number; maxCentimes: number } } | null;
  },
): Promise<{ maj: number; ignores: number[] }> {
  const refs = [...new Set(e.projetIds)].map((id) => s.db.doc(chemins.projet(id)));
  const t0 = Timestamp.fromMillis(s.horloge());
  return s.db.runTransaction(async (t) => {
    const docs = await t.getAll(...refs);
    const ignores: number[] = [];
    let maj = 0;
    for (const d of docs) {
      if (!d.exists) throw new ErreurMetier('INTROUVABLE');
      const r = e.calculer(d.get('description') as string, d.get('ville') as string);
      if (!r) {
        ignores.push(d.get('numero') as number);
        continue;
      }
      t.update(d.ref, {
        description: r.description,
        budgetMinCentimes: r.budget.minCentimes,
        budgetMaxCentimes: r.budget.maxCentimes,
        updatedAt: t0,
      });
      auditerAdmin(
        s.db,
        {
          acteurUid: e.acteurUid,
          action: 'adminRecalculerProjet',
          cible: d.ref.path,
          apres: r.budget,
        },
        s.horloge(),
        t,
      );
      maj += 1;
    }
    return { maj, ignores };
  });
}

export interface PropositionEquipe {
  artisanId: string;
  nomEntreprise: string;
  mode: 'devis' | 'fichier';
  devisId?: string;
  fichier?: { storagePath: string; nom: string; taille: number };
  montantHtCentimes: number;
  message: string;
  statut: string;
  correspondance: number;
  envoyeeLe: number;
  signature?: {
    signeLe: number;
    montantSigneHtCentimes: number;
    commissionCentimes: number;
    commissionStatut: string;
  };
}

/** Projet complet pour l'équipe : coordonnées du client et propositions triées par correspondance. */
export async function lireProjetEquipe(db: Firestore, projetId: string) {
  const [d, client, props] = await Promise.all([
    db.doc(chemins.projet(projetId)).get(),
    db.doc(chemins.clientProjet(projetId)).get(),
    db.collection(chemins.propositions(projetId)).get(),
  ]);
  if (!d.exists) return null;
  const propositions: PropositionEquipe[] = props.docs
    .map((p) => {
      const sig = p.get('signature') as Record<string, unknown> | undefined;
      return {
        artisanId: p.id,
        nomEntreprise: p.get('nomEntreprise') as string,
        mode: p.get('mode') as 'devis' | 'fichier',
        ...(p.get('devisId') ? { devisId: p.get('devisId') as string } : {}),
        ...(p.get('fichier') ? { fichier: p.get('fichier') as PropositionEquipe['fichier'] } : {}),
        montantHtCentimes: p.get('montantHtCentimes') as number,
        message: (p.get('message') as string | undefined) ?? '',
        statut: p.get('statut') as string,
        correspondance: p.get('correspondance') as number,
        envoyeeLe: (p.get('envoyeeLe') as Timestamp).toMillis(),
        ...(sig
          ? {
              signature: {
                signeLe: (sig.signeLe as Timestamp).toMillis(),
                montantSigneHtCentimes: sig.montantSigneHtCentimes as number,
                commissionCentimes: sig.commissionCentimes as number,
                commissionStatut: sig.commissionStatut as string,
              },
            }
          : {}),
      };
    })
    .sort((a, b) => b.correspondance - a.correspondance || a.envoyeeLe - b.envoyeeLe);
  return {
    projet: versProjet(d),
    client: client.exists ? (client.data() as Record<string, unknown>) : null,
    /** Anciennes propositions de devis (avant le 10/12/2026), en lecture seule. */
    propositions,
    candidatures: await lireCandidaturesEquipe(db, projetId),
  };
}

/** Décision de l'équipe : présentée au client, retenue ou non retenue. */
export async function deciderProposition(
  s: Services,
  e: {
    acteurUid: string;
    projetId: string;
    artisanId: string;
    decision: 'transmise' | 'retenue' | 'non_retenue';
  },
): Promise<{ numero: number; titre: string; statutAvant: string }> {
  const ref = s.db.doc(chemins.proposition(e.projetId, e.artisanId));
  const t0 = Timestamp.fromMillis(s.horloge());
  return s.db.runTransaction(async (t) => {
    const [d, p] = await Promise.all([t.get(ref), t.get(s.db.doc(chemins.projet(e.projetId)))]);
    if (!d.exists || !p.exists) throw new ErreurMetier('INTROUVABLE');
    const statutAvant = d.get('statut') as string;
    if (statutAvant === 'retiree')
      throw new ErreurMetier('PRECONDITION', 'L’artisan a retiré cette proposition.');
    t.update(ref, {
      statut: e.decision,
      updatedAt: t0,
      ...(e.decision === 'transmise' ? { transmiseLe: t0 } : { decisionLe: t0 }),
    });
    auditerAdmin(
      s.db,
      {
        acteurUid: e.acteurUid,
        action: 'adminDeciderProposition',
        cible: ref.path,
        avant: { statut: statutAvant },
        apres: { statut: e.decision },
      },
      s.horloge(),
      t,
    );
    return {
      numero: p.get('numero') as number,
      titre: p.get('titre') as string,
      statutAvant,
    };
  });
}

/**
 * Signature (commission de 5 % du montant HT signé, à venir), premier versement du client
 * (commission due) puis commission versée par l'artisan.
 */
export async function suivreSignature(
  s: Services,
  e: {
    acteurUid: string;
    projetId: string;
    artisanId: string;
    etape: 'signee' | 'premier_versement' | 'commission_versee';
    montantSigneHtEuros?: number;
  },
): Promise<void> {
  const ref = s.db.doc(chemins.proposition(e.projetId, e.artisanId));
  const t0 = Timestamp.fromMillis(s.horloge());
  await s.db.runTransaction(async (t) => {
    const d = await t.get(ref);
    if (!d.exists) throw new ErreurMetier('INTROUVABLE');
    const sig = d.get('signature') as Record<string, unknown> | undefined;
    let suite: Record<string, unknown>;
    if (e.etape === 'signee') {
      const montant =
        e.montantSigneHtEuros !== undefined
          ? e.montantSigneHtEuros * 100
          : (d.get('montantHtCentimes') as number);
      suite = {
        signeLe: t0,
        montantSigneHtCentimes: montant,
        commissionCentimes: commissionCentimes(montant),
        commissionStatut: 'a_venir',
      };
    } else {
      if (!sig) throw new ErreurMetier('PRECONDITION', 'Indiquez d’abord la signature.');
      suite =
        e.etape === 'premier_versement'
          ? { ...sig, premierVersementLe: t0, commissionStatut: 'due' }
          : { ...sig, commissionVerseeLe: t0, commissionStatut: 'versee' };
    }
    t.update(ref, {
      signature: suite,
      updatedAt: t0,
      ...(e.etape === 'signee' ? { statut: 'retenue', decisionLe: t0 } : {}),
    });
    auditerAdmin(
      s.db,
      {
        acteurUid: e.acteurUid,
        action: 'adminSuivreSignatureProjet',
        cible: ref.path,
        avant: sig ?? null,
        apres: { etape: e.etape, commissionCentimes: suite.commissionCentimes },
      },
      s.horloge(),
      t,
    );
  });
}
