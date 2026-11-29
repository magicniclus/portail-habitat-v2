import { appAdmin, bucketFichiers } from '@ph/firebase/admin';
import { fichierPourDeposant } from '@ph/firebase/projets';
import { getFirestore } from 'firebase-admin/firestore';
import { pdfPro } from '@/server/devisPdf';

export const dynamic = 'force-dynamic';

/** PDF d'une réponse présentée par l'équipe, pour l'entreprise qui a confié le projet. */
export const GET = (_: Request, { params }: { params: Promise<{ id: string; aid: string }> }) =>
  pdfPro(['demandes.repondre'], async (deposantId) => {
    const { id, aid } = await params;
    const f = await fichierPourDeposant(getFirestore(appAdmin()), {
      projetId: id,
      artisanId: aid,
      deposantId,
    });
    if (!f) return null;
    const [pdf] = await bucketFichiers().file(f.storagePath).download();
    return { pdf, nom: f.nom.replace(/\.pdf$/i, '') };
  });
