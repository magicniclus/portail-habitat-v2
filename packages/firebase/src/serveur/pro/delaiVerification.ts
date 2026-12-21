import { gesteDelaiVerification, type StatutVerification } from '@ph/core/espace-pro';
import { formatDate } from '@ph/core/format';
import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import type { Notifier } from '../comptes/services';

const J = 86_400_000;
const LIEN_DOCUMENTS = '/pro/fiche#documents';

/**
 * Chaque nuit (D105, 21/12/2026) : fiches en ligne dès l'inscription dont l'entreprise n'est pas
 * encore vérifiée. Rappel 2 jours avant la limite (`verification-rappel`), puis fiche masquée
 * (`fiche-masquee`) jusqu'à la vérification par l'équipe (`verifierArtisanAdmin` lève le masque).
 */
export async function verifierDelaisVerification(s: {
  db: Firestore;
  horloge: () => number;
  notifier: Notifier;
}): Promise<{ rappels: number; masquees: number }> {
  const maintenant = s.horloge();
  const r = await s.db
    .collection(collections.artisans)
    .where('verification.limiteLe', '<=', Timestamp.fromMillis(maintenant + 2 * J))
    .limit(500)
    .get();
  let rappels = 0;
  let masquees = 0;
  for (const a of r.docs) {
    const limiteLe = (a.get('verification.limiteLe') as Timestamp).toMillis();
    const etat = {
      limiteLe,
      verification: (a.get('verification.statut') ?? 'a_faire') as StatutVerification,
      statut: String(a.get('statut') ?? ''),
      rappelEnvoye: a.get('verification.rappelLe') !== undefined,
      documentsEnAttente: false,
    };
    let geste = gesteDelaiVerification(etat, maintenant);
    if (geste === 'masquer') {
      const attente = await s.db
        .collection(chemins.documents(a.id))
        .where('statut', '==', 'en_attente')
        .limit(1)
        .get();
      geste = gesteDelaiVerification({ ...etat, documentsEnAttente: !attente.empty }, maintenant);
    }
    if (!geste) continue;
    const t = Timestamp.fromMillis(maintenant);
    await a.ref.update(
      geste === 'rappel'
        ? { 'verification.rappelLe': t }
        : {
            masqueeVerification: t,
            enLigne: false,
            'verification.limiteLe': FieldValue.delete(),
            updatedAt: t,
          },
    );
    const proprietaire = a.get('proprietaireUid') as string | undefined;
    if (proprietaire)
      await s.notifier({
        modele: geste === 'rappel' ? 'verification-rappel' : 'fiche-masquee',
        destinataire: { uid: proprietaire, artisanId: a.id },
        refObjet: `${collections.artisans}/${a.id}/verification/${geste}`,
        donnees: {
          nomCommercial: String(a.get('nomCommercial') ?? ''),
          limite: formatDate(limiteLe, 'long'),
          lien: LIEN_DOCUMENTS,
        },
      });
    if (geste === 'rappel') rappels++;
    else masquees++;
  }
  return { rappels, masquees };
}
