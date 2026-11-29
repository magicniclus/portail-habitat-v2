import { ErreurMetier } from '@ph/core/erreurs';
import { completudeFiche, contenuFiche } from '@ph/core/espace-pro';
import { distanceKm } from '@ph/core/matching';
import { correspondanceProjet } from '@ph/core/projets';
import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import { lireProjetsPublies, versProjet, type ProjetDoc } from './lecture';

/**
 * Propositions des artisans sur les projets à chiffrer (D95) : une par entreprise et par projet.
 * Le PDF (devis du module ou fichier déposé) est déjà stocké par la route : ici, la transaction
 * qui l'enregistre, calcule la correspondance et compte les propositions du projet.
 */

type Services = { db: Firestore; horloge: () => number };

export async function enregistrerProposition(
  s: Services,
  e: {
    artisanId: string;
    numero: number;
    mode: 'devis' | 'fichier';
    devisId?: string;
    fichier: { storagePath: string; nom: string; taille: number };
    montantHtCentimes: number;
    message: string;
  },
): Promise<{ projet: ProjetDoc; nomEntreprise: string; nouvelle: boolean }> {
  const trouve = await s.db
    .collection(collections.projets)
    .where('numero', '==', e.numero)
    .limit(1)
    .get();
  const refProjet = trouve.docs[0]?.ref;
  if (!refProjet) throw new ErreurMetier('INTROUVABLE', 'Ce projet n’existe pas.');
  const t0 = Timestamp.fromMillis(s.horloge());
  return s.db.runTransaction(async (t) => {
    const refProp = s.db.doc(chemins.proposition(refProjet.id, e.artisanId));
    const [p, a, avant] = await Promise.all([
      t.get(refProjet),
      t.get(s.db.collection(collections.artisans).doc(e.artisanId)),
      t.get(refProp),
    ]);
    const projet = versProjet(p);
    if (projet.statut !== 'ouvert')
      throw new ErreurMetier(
        'PRECONDITION',
        'Ce projet est clôturé : il ne reçoit plus de proposition.',
      );
    if (!a.exists) throw new ErreurMetier('INTROUVABLE');
    if (projet.deposePar === e.artisanId)
      throw new ErreurMetier(
        'PRECONDITION',
        'Vous avez confié ce projet : vous ne pouvez pas y répondre vous-même.',
      );
    if (avant.exists && avant.get('statut') !== 'envoyee')
      throw new ErreurMetier(
        'PRECONDITION',
        'Votre proposition a déjà été présentée au client : elle ne peut plus être remplacée.',
      );
    const zone = a.get('zoneIntervention') as
      { centre: { latitude: number; longitude: number }; rayonKm: number } | undefined;
    const correspondance = correspondanceProjet(projet, {
      metiers: (a.get('metiers') as string[] | undefined) ?? [],
      zone: zone ? { centre: zone.centre, rayonKm: zone.rayonKm } : undefined,
      completude: completudeFiche(
        contenuFiche({
          description: a.get('description') as string | undefined,
          logoUrl: a.get('logoUrl') as string | undefined,
          bannieres: a.get('bannieres') as string[] | undefined,
        }),
      ).pourcent,
      noteMoyenne: a.get('noteMoyenne') as number | undefined,
      nbAvis: (a.get('nbAvis') as number | undefined) ?? 0,
    });
    const nomEntreprise =
      (a.get('nomCommercial') as string | undefined) ??
      (a.get('raisonSociale') as string | undefined) ??
      'Entreprise';
    t.set(refProp, {
      schemaVersion: 1,
      artisanId: e.artisanId,
      nomEntreprise,
      mode: e.mode,
      ...(e.devisId ? { devisId: e.devisId } : {}),
      fichier: e.fichier,
      montantHtCentimes: e.montantHtCentimes,
      message: e.message,
      statut: 'envoyee',
      correspondance,
      envoyeeLe: t0,
      ...(avant.exists ? { updatedAt: t0 } : {}),
    });
    if (!avant.exists)
      t.update(refProjet, { nbPropositions: FieldValue.increment(1), updatedAt: t0 });
    return { projet, nomEntreprise, nouvelle: !avant.exists };
  });
}

export interface PropositionArtisan {
  projetId: string;
  numero: number;
  titre: string;
  ville: string;
  codePostal: string;
  statut: 'envoyee' | 'transmise' | 'retenue' | 'non_retenue' | 'retiree';
  envoyeeLe: Date;
  montantHtCentimes: number;
  mode: 'devis' | 'fichier';
  projetOuvert: boolean;
}

/**
 * Propositions d'une entreprise, avec le projet concerné, de la plus récente à la plus ancienne.
 * Lecture directe de sa proposition sur chaque projet publié (une seule requête groupée) : aucun
 * index de groupe de collections à déployer.
 */
export async function lirePropositionsArtisan(
  db: Firestore,
  artisanId: string,
): Promise<PropositionArtisan[]> {
  const projets = await lireProjetsPublies(db, 300);
  if (!projets.length) return [];
  const docs = await db.getAll(...projets.map((p) => db.doc(chemins.proposition(p.id, artisanId))));
  return docs
    .flatMap((d, i) => {
      if (!d.exists) return [];
      const p = projets[i]!;
      return [
        {
          projetId: p.id,
          numero: p.numero,
          titre: p.titre,
          ville: p.ville,
          codePostal: p.codePostal,
          statut: d.get('statut') as PropositionArtisan['statut'],
          envoyeeLe: (d.get('envoyeeLe') as Timestamp).toDate(),
          montantHtCentimes: d.get('montantHtCentimes') as number,
          mode: d.get('mode') as 'devis' | 'fichier',
          projetOuvert: p.statut === 'ouvert',
        },
      ];
    })
    .sort((a, b) => b.envoyeeLe.getTime() - a.envoyeeLe.getTime());
}

/** Coordonnées du client, pour l'artisan RETENU seulement (jamais avant). */
export async function lireClientPourArtisanRetenu(
  db: Firestore,
  projetId: string,
  artisanId: string,
): Promise<Record<string, unknown> | null> {
  const prop = await db.doc(chemins.proposition(projetId, artisanId)).get();
  if (!prop.exists || prop.get('statut') !== 'retenue') return null;
  const c = await db.doc(chemins.clientProjet(projetId)).get();
  if (!c.exists) return null;
  const { nom, email, telephone, adresse } = c.data() as Record<string, unknown>;
  return { nom, email, telephone, adresse };
}

/**
 * Entreprises à prévenir d'un nouveau projet : un de ses métiers, dans sa zone d'intervention
 * (marge de 20 %), compte actif. 500 au plus.
 */
export async function entreprisesPourProjet(
  db: Firestore,
  projet: Pick<ProjetDoc, 'metier' | 'metiersSecondaires' | 'geo'>,
): Promise<{ artisanId: string; proprietaireUid: string }[]> {
  const metiers = [projet.metier, ...projet.metiersSecondaires].slice(0, 10);
  const r = await db
    .collection(collections.artisans)
    .where('metiers', 'array-contains-any', metiers)
    .limit(1000)
    .get();
  return r.docs
    .filter((a) => {
      const z = a.get('zoneIntervention') as
        { centre: { latitude: number; longitude: number }; rayonKm: number } | undefined;
      return (
        a.get('statut') === 'actif' &&
        Boolean(a.get('proprietaireUid')) &&
        z !== undefined &&
        distanceKm(z.centre, projet.geo) <= z.rayonKm * 1.2
      );
    })
    .slice(0, 500)
    .map((a) => ({ artisanId: a.id, proprietaireUid: a.get('proprietaireUid') as string }));
}
