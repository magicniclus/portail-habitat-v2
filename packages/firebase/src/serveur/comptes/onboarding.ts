import { DELAI_VERIFICATION_JOURS } from '@ph/core/espace-pro';
import { droitsInitiaux } from '@ph/core/paiements';
import { ErreurMetier } from '@ph/core/erreurs';
import { slugifier } from '@ph/core/format';
import { encoderGeohash } from '@ph/core/geo';
import type { entreeFinaliserOnboarding } from '@ph/core/schemas';
import {
  artisan,
  consentement,
  portefeuille,
  tacheModeration,
  utilisateur,
} from '@ph/core/schemas';
import type { z } from '@ph/core/zod';
import { FieldValue } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import { convertisseur } from '../depot';
import { synchroniserClaims } from './claims';
import { nouveauMembre } from './membres-outils';
import type { ServicesComptes } from './services';
import { nouvelUtilisateur } from './utilisateurs';

type Entree = z.output<typeof entreeFinaliserOnboarding>;

/**
 * `finaliserOnboarding` (COMPTES §3.3), en une transaction : garde-fou `sirenIndex` contre les doubles clics
 * et les inscriptions concurrentes, entreprise, propriétaire, portefeuille, profil, consentement CGV,
 * tâche de modération. Puis claims, suppression du brouillon et email de bienvenue.
 */
export async function finaliserOnboarding(
  s: ServicesComptes,
  uid: string,
  e: Entree,
): Promise<{ artisanId: string; slug: string }> {
  const compte = await s.auth.getUser(uid);
  if (!compte.email)
    throw new ErreurMetier('PRECONDITION', 'Votre compte n’a pas d’adresse email.');
  const maintenant = new Date(s.horloge());
  const artisanId = s.db.collection(collections.artisans).doc().id;
  const refArtisan = s.db.doc(chemins.artisan(artisanId)).withConverter(convertisseur(artisan));
  const refIndex = s.db.collection(collections.sirenIndex).doc(e.entreprise.siren);
  const refUser = s.db.doc(chemins.user(uid));
  const base = slugifier(e.entreprise.nomCommercial, e.entreprise.adresseSiege.ville);
  // Décision du 15/11/2026 : SIREN trouvé au répertoire → fiche en ligne dès la création ;
  // saisi à la main (« Je ne trouve pas mon entreprise ») → hors ligne jusqu'à la vérification.
  const reconnu = e.sirenReconnu;
  const profil = e.profil ?? {};
  const nomAffiche = [profil.prenom, profil.nom].filter(Boolean).join(' ');

  // D105 : fiche pré-remplie avec ce que les listes publiques disent de l'entreprise (téléphone,
  // site, RGE de l'ADEME), en plus de la présentation composée par le serveur.
  const publique = await lireDonneesPubliques(s, e.entreprise.siret, maintenant);

  const slug = await s.db.runTransaction(async (tx) => {
    if ((await tx.get(refIndex)).exists)
      throw new ErreurMetier('CONFLIT', 'Cette entreprise a déjà un compte.');
    const pris = await tx.get(
      s.db.collection(collections.artisans).where('slug', '==', base).limit(1),
    );
    const slug = pris.empty ? base : `${base}-${e.entreprise.siren.slice(-4)}`;
    const user = await tx.get(refUser);

    tx.set(refIndex, { schemaVersion: 1, artisanId, createdAt: maintenant });
    tx.set(refArtisan, {
      schemaVersion: 1,
      createdAt: maintenant,
      updatedAt: maintenant,
      ...e.entreprise,
      slug,
      metiers: e.metiers,
      metierPrincipal: e.metierPrincipal,
      intentions: e.intentions,
      tags: [],
      bannieres: [],
      pitch: e.presentation?.pitch ?? '',
      description: e.presentation?.description ?? '',
      ...(e.presentation ? { presentationAuto: true } : {}),
      ...publique,
      ...(e.entreprise.telephonePublic ? { telephonePublic: e.entreprise.telephonePublic } : {}),
      labels: [],
      labelsVerifies: {},
      zoneIntervention: {
        centre: e.zone.centre,
        geohash: encoderGeohash(e.zone.centre.latitude, e.zone.centre.longitude),
        rayonKm: e.zone.rayonKm,
        communes: [],
        rayonAccepteLe: maintenant,
      },
      source: 'direct',
      acquisition: e.acquisition
        ? { ...e.acquisition, landingAt: new Date(e.acquisition.landingAt) }
        : { source: 'pro', landingAt: maintenant },
      demandeOfferteUtilisee: false,
      ...(e.budgetMin !== undefined ? { budgetMin: e.budgetMin } : {}),
      ...(e.emailContact ? { emailContact: e.emailContact } : {}),
      ...(reconnu ? { sirenReconnu: { par: 'repertoire' as const, le: maintenant } } : {}),
      droits: droitsInitiaux('gratuit', maintenant),
      // D105 : en ligne tout de suite, mais 7 jours pour faire vérifier l'entreprise.
      verification: reconnu
        ? {
            statut: 'en_cours' as const,
            limiteLe: new Date(maintenant.getTime() + DELAI_VERIFICATION_JOURS * 86_400_000),
          }
        : { statut: 'a_faire' as const },
      noteMoyenne: 0,
      nbAvis: 0,
      notesCriteres: {},
      quotaDemandesMois: 0,
      demandesRecuesMois: 0,
      completude: 0,
      enLigne: reconnu,
      avertissements: 0,
      statut: 'actif',
      onboarding: { etape: 3, termineLe: maintenant },
      nbMembres: 1,
      siegesMax: 1,
      proprietaireUid: uid,
      origine: 'onboarding',
      revendiquee: true,
    });
    tx.set(
      s.db.doc(chemins.membre(artisanId, uid)),
      nouveauMembre({ role: 'proprietaire', ajoutePar: uid, maintenant }),
    );
    tx.set(
      s.db.doc(chemins.portefeuille(artisanId)),
      portefeuille.parse({
        schemaVersion: 1,
        soldeCredits: 0,
        creditsInclusMois: 0,
        creditsInclusRestants: 0,
        updatedAt: maintenant,
      }),
    );
    if (user.exists) {
      tx.update(refUser, {
        roles: FieldValue.arrayUnion('artisan'),
        entreprises: FieldValue.arrayUnion(artisanId),
        entrepriseActive: artisanId,
        // Nom de l'étape 1 seulement si le profil n'en a pas encore.
        ...(nomAffiche && !user.get('nomAffiche') ? { ...profil, nomAffiche } : {}),
        updatedAt: maintenant,
      });
    } else {
      const nouveau = nouvelUtilisateur({
        email: compte.email!,
        roles: ['artisan'],
        origine: 'onboarding_pro',
        fournisseurs: compte.providerData.some((p) => p.providerId === 'google.com')
          ? ['google']
          : ['password'],
        emailVerifie: compte.emailVerified,
        maintenant,
      });
      tx.set(
        refUser,
        utilisateur.parse({
          ...nouveau,
          ...profil,
          ...(nomAffiche ? { nomAffiche } : {}),
          entreprises: [artisanId],
          entrepriseActive: artisanId,
        }),
      );
    }
    tx.set(
      s.db.collection(chemins.consentements(uid)).doc(),
      consentement.parse({
        schemaVersion: 1,
        type: 'cgv',
        valeur: true,
        version: e.cgvVersion,
        source: 'onboarding_pro',
        createdAt: maintenant,
      }),
    );
    tx.set(
      s.db.collection(collections.filesModeration).doc(),
      tacheModeration.parse({
        schemaVersion: 1,
        createdAt: maintenant,
        type: 'artisan_nouveau',
        refs: { artisanId },
        // SIREN saisi à la main : à vérifier en premier, la fiche attend hors ligne.
        priorite: reconnu ? 2 : 1,
        statut: 'a_traiter',
        permissionRequise: 'artisans.verifier',
      }),
    );
    return slug;
  });

  await synchroniserClaims(s, uid, artisanId);
  if (e.brouillonId)
    await s.db.collection(collections.brouillonsOnboarding).doc(e.brouillonId).delete();
  await s.notifier({
    modele: 'bienvenue-pro',
    destinataire: { uid, email: compte.email, artisanId },
    refObjet: `artisans/${artisanId}`,
    donnees: {
      nomCommercial: e.entreprise.nomCommercial,
      ...(profil.prenom
        ? { prenom: profil.prenom }
        : compte.displayName
          ? { prenom: compte.displayName.split(' ')[0] }
          : {}),
      enLigne: reconnu ? 'oui' : 'non',
      lien: '/pro',
    },
  });
  return { artisanId, slug };
}

/**
 * Données publiques déjà connues de l'entreprise (`entreprisesProspect`, listes RGE et Sirene) :
 * téléphone, site et RGE encore valide. Rien si l'entreprise n'y figure pas.
 */
async function lireDonneesPubliques(
  s: ServicesComptes,
  siret: string,
  maintenant: Date,
): Promise<{
  telephonePublic?: string;
  siteWeb?: string;
  rge?: { verifie: boolean; domaines: string[]; expireLe: Date };
}> {
  const d = (await s.db.doc(chemins.entrepriseProspect(siret)).get()).data();
  if (!d) return {};
  const rgeFin = typeof d.rge?.valideJusquau === 'string' ? new Date(d.rge.valideJusquau) : null;
  return {
    ...(typeof d.telephone === 'string' ? { telephonePublic: d.telephone } : {}),
    ...(typeof d.siteWeb === 'string' ? { siteWeb: d.siteWeb } : {}),
    ...(rgeFin && rgeFin > maintenant && Array.isArray(d.rge.domaines)
      ? { rge: { verifie: true, domaines: d.rge.domaines as string[], expireLe: rgeFin } }
      : {}),
  };
}
