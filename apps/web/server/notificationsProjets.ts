import 'server-only';
import { cheminProjet } from '@ph/core/projets';
import { chemins } from '@ph/firebase/chemins';
import { notifier, servicesNotifications } from '@ph/firebase/notifications';
import { entreprisesPourProjet, versProjet } from '@ph/firebase/projets';
import { dbProjets, vuePublique } from './projets';

/**
 * Emails des projets aux artisans, tous par `notifier()` (préférences, idempotence : un même projet
 * n'est jamais annoncé deux fois à la même personne). Aucun email au client (choix du propriétaire).
 */

/** Première publication : chaque entreprise du métier et du secteur est prévenue. */
export async function annoncerNouveauProjet(projetId: string): Promise<void> {
  const db = dbProjets();
  const d = await db.doc(chemins.projet(projetId)).get();
  if (!d.exists) return;
  const p = versProjet(d);
  const v = vuePublique(p);
  for (const e of await entreprisesPourProjet(db, p))
    await notifier(servicesNotifications(db), {
      modele: 'projet-nouveau-secteur',
      destinataire: { uid: e.proprietaireUid, artisanId: e.artisanId },
      refObjet: chemins.projet(projetId),
      donnees: {
        numero: p.numero,
        titre: p.titre,
        // Tous les métiers demandés (« Chauffagiste, Électricien »).
        metier: [v.metier, ...v.metiersSecondaires].join(', '),
        lieu: v.lieu,
        budget: v.budget,
        delai: v.delai,
        lien: cheminProjet(p.numero),
        resumeInApp: `Projet n°${p.numero} · ${[v.metier, ...v.metiersSecondaires].join(', ')} · ${v.lieu}`,
        lienInApp: cheminProjet(p.numero),
      },
      titreInApp: 'Nouveau projet dans votre secteur',
    });
}
