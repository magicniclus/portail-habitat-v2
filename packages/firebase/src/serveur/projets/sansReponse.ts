import { conseilsFicheProjets, DELAI_SANS_REPONSE_MS } from '@ph/core/projets';
import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins } from '../../chemins';
import type { Notifier } from '../comptes/services';
import { compterRealisations, lireProjetsPublies } from './lecture';

/**
 * Sans réponse de l'équipe 7 jours après l'envoi (D95, PRJ-07) : l'artisan est prévenu une seule
 * fois que sa candidature n'est pas retenue, avec ce qui manque à sa fiche. L'état « non retenue »
 * affiché dans l'espace est calculé, il ne dépend pas de cet envoi.
 */
export async function prevenirPropositionsSansReponse(s: {
  db: Firestore;
  horloge: () => number;
  notifier: Notifier;
}): Promise<{ prevenues: number }> {
  const limite = s.horloge() - DELAI_SANS_REPONSE_MS;
  // Projet par projet (requêtes sur un seul champ, index automatiques) : aucun index à déployer.
  const projets = await lireProjetsPublies(s.db, 300);
  const enAttente = (
    await Promise.all(
      projets.map((p) =>
        s.db
          .collection(chemins.propositions(p.id))
          .where('statut', 'in', ['envoyee', 'transmise'])
          .get(),
      ),
    )
  )
    .flatMap((r) => r.docs)
    .filter((d) => (d.get('envoyeeLe') as Timestamp).toMillis() <= limite);
  let prevenues = 0;
  for (const d of enAttente) {
    if (d.get('sansReponsePrevenuLe')) continue;
    const projet = await d.ref.parent.parent!.get();
    const artisanId = d.get('artisanId') as string;
    const a = await s.db.doc(chemins.artisan(artisanId)).get();
    const uid = a.get('proprietaireUid') as string | undefined;
    if (uid) {
      const conseils = conseilsFicheProjets({
        description: (a.get('description') as string | undefined) ?? '',
        logo: Boolean(a.get('logoUrl')),
        banniere: ((a.get('bannieres') as string[] | undefined) ?? []).length > 0,
        nbPhotos: await compterRealisations(s.db, artisanId),
        nbAvis: (a.get('nbAvis') as number | undefined) ?? 0,
      });
      await s.notifier({
        modele: 'projet-sans-reponse',
        destinataire: { uid, artisanId },
        refObjet: d.ref.path,
        donnees: {
          numero: projet.get('numero') as number,
          titre: projet.get('titre') as string,
          conseils: conseils.map((c) => c.libelle),
          lienProjets: '/pro/projets-a-chiffrer',
          lienFiche: '/pro/fiche',
          resumeInApp: `Projet n°${projet.get('numero') as number} : candidature non retenue`,
          lienInApp: '/pro/projets-a-chiffrer',
        },
        titreInApp: 'Candidature non retenue',
      });
      prevenues++;
    }
    await d.ref.update({ sansReponsePrevenuLe: Timestamp.fromMillis(s.horloge()) });
  }
  return { prevenues };
}
