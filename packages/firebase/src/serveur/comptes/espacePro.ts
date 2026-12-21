import type { Formule } from '@ph/core/paiements';
import { ErreurMetier } from '@ph/core/erreurs';
import {
  completudeFiche,
  contenuFiche,
  espaceNeuf,
  etatAssurance,
  peutRallumer,
  type EtatDecennale,
} from '@ph/core/espace-pro';
import type { Membre } from '@ph/core/equipe';
import type { Firestore } from 'firebase-admin/firestore';
import { chemins, GROUPE_ATTRIBUTIONS } from '../../chemins';
import { etatMiseEnLigne } from '../pro/fiche';

export interface ResumeArtisan {
  nomCommercial: string;
  /** Adresse de la fiche publique (lien de demande d'avis). */
  slug: string;
  /** SIREN reconnu, ni refusé ni expiré, entreprise active : l'interrupteur peut rallumer la fiche. */
  peutEtreEnLigne: boolean;
  logoUrl?: string;
  enLigne: boolean;
  /** Formule active (`droits.formule`, PAIEMENTS §5) : affichage seulement. */
  formule: Formule;
  ville: string;
  rayonKm: number;
}

export interface EspacePro {
  nomAffiche: string;
  /** Entreprises de la personne, pour le sélecteur (COMPTES §4.5). */
  entreprises: { artisanId: string; nomCommercial: string }[];
  /** Entreprise active, seulement si la personne en est membre actif. */
  active: { artisanId: string; membre: Membre; artisan: ResumeArtisan } | null;
}

const resume = (d: FirebaseFirestore.DocumentData): ResumeArtisan => ({
  nomCommercial: d.nomCommercial ?? '',
  slug: d.slug ?? '',
  peutEtreEnLigne: peutRallumer(etatMiseEnLigne(d)),
  ...(d.logoUrl ? { logoUrl: d.logoUrl as string } : {}),
  enLigne: d.enLigne === true,
  formule: (d.droits?.formule as Formule | undefined) ?? 'gratuit',
  ville: d.adresseSiege?.ville ?? '',
  rayonKm: d.zoneIntervention?.rayonKm ?? 0,
});

/** Cadre de l'espace pro : entreprise active, rôle, liste des entreprises (Admin SDK). */
export async function lireEspacePro(db: Firestore, uid: string): Promise<EspacePro> {
  const user = (await db.doc(chemins.user(uid)).get()).data() ?? {};
  const ids = (user.entreprises as string[] | undefined) ?? [];
  const activeId = (user.entrepriseActive as string | undefined) ?? ids[0];
  const [fiches, membre] = await Promise.all([
    ids.length ? db.getAll(...ids.map((id) => db.doc(chemins.artisan(id)))) : [],
    activeId ? db.doc(chemins.membre(activeId, uid)).get() : null,
  ]);
  const actif = membre?.exists && membre.get('statut') === 'actif';
  const ficheActive = fiches.find((f) => f.id === activeId);
  return {
    nomAffiche: (user.nomAffiche as string | undefined) ?? '',
    entreprises: fiches
      .filter((f) => f.exists)
      .map((f) => ({ artisanId: f.id, nomCommercial: f.get('nomCommercial') as string })),
    active:
      actif && activeId && ficheActive?.exists
        ? {
            artisanId: activeId,
            membre: membre!.data() as Membre,
            artisan: resume(ficheActive.data()!),
          }
        : null,
  };
}

/** Bascule d'entreprise (COMPTES §4.5) : l'appartenance active est vérifiée avant l'écriture. */
export async function choisirEntrepriseActive(
  db: Firestore,
  uid: string,
  artisanId: string,
): Promise<void> {
  const m = await db.doc(chemins.membre(artisanId, uid)).get();
  if (!m.exists || m.get('statut') !== 'actif') throw new ErreurMetier('PERMISSION_REFUSEE');
  await db.doc(chemins.user(uid)).update({ entrepriseActive: artisanId });
}

const ETATS: Record<string, EtatDecennale> = {
  en_attente: 'envoyee',
  valide: 'validee',
  refuse: 'refusee',
};

/**
 * Tableau de bord (maquette Espace Artisan Dashboard) : indicateurs, complétude, assurance et, pour
 * un espace tout neuf (ni présentation, ni demande, ni avis), l'accueil de bienvenue (15/11/2026).
 */
export async function tableauDeBordPro(db: Firestore, artisanId: string) {
  const [artisan, decennales, demandes] = await Promise.all([
    db.doc(chemins.artisan(artisanId)).get(),
    db.collection(chemins.documents(artisanId)).where('type', '==', 'decennale').get(),
    db
      .collectionGroup(GROUPE_ATTRIBUTIONS)
      .where('artisanId', '==', artisanId)
      .orderBy('proposeeLe')
      .limit(1)
      .get(),
  ]);
  const a = artisan.data() ?? {};
  const derniere = decennales.docs
    .map((d) => d.data())
    .sort((x, y) => y.createdAt.toMillis() - x.createdAt.toMillis())[0];
  const nbAvis = (a.nbAvis as number | undefined) ?? 0;
  return {
    enLigne: a.enLigne === true,
    indicateurs: {
      demandesMois: (a.demandesRecuesMois as number | undefined) ?? 0,
      noteMoyenne: (a.noteMoyenne as number | undefined) ?? 0,
      nbAvis,
      ...(typeof a.tauxReponse === 'number' ? { tauxReponse: a.tauxReponse } : {}),
    },
    completude: completudeFiche(contenuFiche(a)),
    assurance: etatAssurance(
      derniere ? (ETATS[derniere.statut as string] ?? 'absente') : 'absente',
    ),
    // D105 : délai de vérification en cours, ou fiche masquée faute de vérification.
    verification: {
      ...(a.verification?.limiteLe
        ? { limiteLe: (a.verification.limiteLe as { toMillis(): number }).toMillis() }
        : {}),
      masquee: a.masqueeVerification !== undefined && a.verification?.statut !== 'verifie',
    },
    neuf: espaceNeuf({
      description: (a.description as string | undefined) ?? '',
      nbDemandes: demandes.size,
      presentationAuto: a.presentationAuto === true,
      nbAvis,
    }),
  };
}
