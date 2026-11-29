import 'server-only';
import { formatEuros } from '@ph/core/format';
import type { EntreeSaisieProjet } from '@ph/core/schemas';
import { chemins } from '@ph/firebase/chemins';
import { choisirPartenaire, enregistrerProjet } from '@ph/firebase/projets';
import { notifier, servicesNotifications } from '@ph/firebase/notifications';
import { ErreurMetier } from '@ph/core/erreurs';
import { entrepriseAutorisee } from './demandesPro';
import { annoncerDecision } from './notificationsProjets';
import { centreCommune, dbProjets, servicesProjets } from './projets';

/**
 * Projets confiés par une entreprise (PROJETS §7) : dépôt (brouillon relu par l'équipe), choix du
 * partenaire parmi les réponses présentées, email quand l'équipe présente une réponse.
 */

export const ROUTE_CONFIES = '/pro/projets-a-chiffrer/confies';

export async function confierProjet(
  uid: string,
  e: Omit<
    EntreeSaisieProjet,
    'origine' | 'projetId' | 'demandeId' | 'metiersSecondaires' | 'pointsCles'
  >,
) {
  const artisanId = await entrepriseAutorisee(uid, 'demandes.repondre');
  const centre = await centreCommune(e.codePostal, e.ville);
  if (!centre)
    throw new ErreurMetier('ENTREE_INVALIDE', 'Commune introuvable pour ce code postal.');
  const a = await dbProjets().doc(chemins.artisan(artisanId)).get();
  const nom =
    (a.get('nomCommercial') as string | undefined) ??
    (a.get('raisonSociale') as string | undefined) ??
    'Entreprise';
  return enregistrerProjet(servicesProjets(), {
    acteurUid: uid,
    centre,
    deposant: { artisanId, nom },
    saisie: { ...e, origine: 'partenaire', metiersSecondaires: [], pointsCles: [] },
  });
}

export async function choisirLePartenaire(uid: string, e: { projetId: string; artisanId: string }) {
  const deposantId = await entrepriseAutorisee(uid, 'demandes.repondre');
  const r = await choisirPartenaire(servicesProjets(), { acteurUid: uid, deposantId, ...e });
  await annoncerDecision(e.projetId, e.artisanId, 'retenue');
  return { numero: r.numero };
}

/** L'équipe présente une réponse sur un projet confié : l'entreprise qui l'a confié est prévenue. */
export async function annoncerReponseConfiee(projetId: string, artisanId: string): Promise<void> {
  const db = dbProjets();
  const [p, prop] = await Promise.all([
    db.doc(chemins.projet(projetId)).get(),
    db.doc(chemins.proposition(projetId, artisanId)).get(),
  ]);
  const deposant = p.get('deposePar') as string | undefined;
  if (!deposant || !prop.exists) return;
  const a = await db.doc(chemins.artisan(deposant)).get();
  const uid = a.get('proprietaireUid') as string | undefined;
  if (!uid) return;
  const numero = p.get('numero') as number;
  await notifier(servicesNotifications(db), {
    modele: 'projet-confie-reponse',
    destinataire: { uid, artisanId: deposant },
    refObjet: chemins.proposition(projetId, artisanId),
    donnees: {
      numero,
      titre: p.get('titre') as string,
      entreprise: prop.get('nomEntreprise') as string,
      montant: formatEuros(prop.get('montantHtCentimes') as number),
      lien: ROUTE_CONFIES,
      resumeInApp: `Projet n°${numero} : ${prop.get('nomEntreprise') as string} vous est proposée`,
      lienInApp: ROUTE_CONFIES,
    },
    titreInApp: 'Une entreprise vous est proposée',
  });
}
