import { createHash } from 'node:crypto';
import { controlerImageEmail } from '@ph/core/prospection';

/** Ce dont on a besoin d'un bucket : écrire un fichier (le vrai bucket et le faux des tests). */
export interface BucketImages {
  name: string;
  file(chemin: string): {
    save(
      octets: Uint8Array,
      options: { contentType: string; resumable: false; metadata: { cacheControl: string } },
    ): Promise<unknown>;
  };
}

/**
 * Enregistre une image d'email de prospection : octets contrôlés (JPEG ou PNG, 600 Ko), nom tiré
 * du contenu (la même image envoyée deux fois donne la même adresse). Lecture publique par les
 * règles Storage, écriture par le serveur seulement.
 */
export async function enregistrerImageEmail(
  bucket: BucketImages,
  octets: Uint8Array,
): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  const v = controlerImageEmail(octets);
  if (!v.ok) return v;
  const empreinte = createHash('sha256').update(octets).digest('hex').slice(0, 24);
  const chemin = `prospection/images/${empreinte}.${v.type === 'image/png' ? 'png' : 'jpg'}`;
  await bucket.file(chemin).save(octets, {
    contentType: v.type,
    resumable: false,
    metadata: { cacheControl: 'public, max-age=31536000, immutable' },
  });
  return {
    ok: true,
    url: `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(chemin)}?alt=media`,
  };
}
