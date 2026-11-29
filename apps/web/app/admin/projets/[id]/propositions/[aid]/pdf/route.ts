import { appAdmin, bucketFichiers } from '@ph/firebase/admin';
import { auditerAdmin } from '@ph/firebase/admin-serveur';
import { chemins } from '@ph/firebase/chemins';
import { getFirestore } from 'firebase-admin/firestore';
import { lireSessionAdmin, mfaAdminDesactivee } from '@/server/sessionAdmin';

export const dynamic = 'force-dynamic';

/**
 * PDF d'une proposition sur un projet à chiffrer (D95) : réservé à l'équipe des projets, double
 * authentification comprise ; chaque téléchargement est journalisé. Jamais mis en cache.
 */
export async function GET(
  _requete: Request,
  { params }: { params: Promise<{ id: string; aid: string }> },
) {
  const { id, aid } = await params;
  const r = await lireSessionAdmin();
  if (
    r.etat !== 'ok' ||
    (!r.session.secondFacteur && !mfaAdminDesactivee()) ||
    !r.session.permissions.includes('projets.lire')
  )
    return new Response('Accès refusé', { status: 403 });
  const db = getFirestore(appAdmin());
  const ref = db.doc(chemins.proposition(id, aid));
  const d = await ref.get();
  const chemin = (d.get('fichier') as { storagePath?: string } | undefined)?.storagePath;
  if (!d.exists || !chemin) return new Response('Introuvable', { status: 404 });
  const [contenu] = await bucketFichiers().file(chemin).download();
  await auditerAdmin(
    db,
    { acteurUid: r.session.uid, action: 'projet.propositionConsulter', cible: ref.path },
    Date.now(),
  );
  const numero = (await db.doc(chemins.projet(id)).get()).get('numero') as number | undefined;
  return new Response(new Uint8Array(contenu), {
    headers: {
      'content-type': 'application/pdf',
      'cache-control': 'private, no-store',
      'content-disposition': `inline; filename="projet-${numero ?? id}-${aid}.pdf"`,
      'x-content-type-options': 'nosniff',
    },
  });
}
