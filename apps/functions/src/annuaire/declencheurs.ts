import { appAdmin } from '@ph/firebase/admin';
import { publierFiche } from '@ph/firebase/annuaire';
import { getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { REGION } from '../callable';
import { clientTypesense } from '../recherche/typesense';
import { cheminsPublics, demanderRevalidation } from './revalidation';

/**
 * Toute écriture de `artisans/{id}` recalcule sa fiche publique (DATABASE §3), puis l'index de
 * l'annuaire dans Typesense s'il est configuré (D4). Les champs privés ne quittent jamais `artisans`.
 */
export const projeterArtisan = onDocumentWritten(
  { document: 'artisans/{artisanId}', region: REGION },
  async (evenement) => {
    const id = evenement.params.artisanId;
    const r = await publierFiche({ db: getFirestore(appAdmin()), horloge: Date.now }, id);
    if (r.statut === 'invalide')
      return logger.error('Fiche privée invalide : fiche publique inchangée', {
        id,
        erreur: r.erreur,
      });
    const typesense = clientTypesense();
    if (typesense)
      await typesense
        .artisan(id, r.statut === 'publiee' ? r.fiche : null)
        .catch((e: unknown) =>
          logger.warn('Index de recherche non mis à jour', { id, erreur: String(e) }),
        );
    // Visibilité changée (en ligne, masquée, suspendue, retirée) : la page publique en cache est
    // rafraîchie tout de suite (31/12/2026). Pas à chaque écriture : coût du cache.
    const avant = evenement.data?.before;
    const apres = evenement.data?.after;
    const visibilite = (d: typeof avant) =>
      d?.exists ? `${d.get('enLigne') === true}|${String(d.get('statut'))}` : 'absente';
    const doc = apres?.exists ? apres : avant;
    const slug = doc?.get('slug') as string | undefined;
    if (slug && visibilite(avant) !== visibilite(apres))
      await demanderRevalidation(cheminsPublics(slug, doc!.data() ?? {})).catch((e: unknown) =>
        logger.warn('Page publique non rafraîchie', { id, erreur: String(e) }),
      );
  },
);
