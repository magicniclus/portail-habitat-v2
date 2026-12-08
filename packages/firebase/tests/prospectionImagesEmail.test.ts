import { describe, expect, it } from 'vitest';
import { enregistrerImageEmail, type BucketImages } from '../src/serveur/prospection/imagesEmail';

const jpeg = Uint8Array.from({ length: 50 }, (_, i) => [0xff, 0xd8, 0xff, 0xe0][i] ?? 7);

function faux() {
  const ecrits: { chemin: string; type: string }[] = [];
  const bucket: BucketImages = {
    name: 'demo.appspot.com',
    file: (chemin) => ({
      save: async (_o, options) => {
        ecrits.push({ chemin, type: options.contentType });
      },
    }),
  };
  return { bucket, ecrits };
}

describe('images des emails de prospection', () => {
  it('enregistre un JPEG sous un nom tiré du contenu et rend une adresse publique', async () => {
    const { bucket, ecrits } = faux();
    const a = await enregistrerImageEmail(bucket, jpeg);
    const b = await enregistrerImageEmail(bucket, jpeg);
    expect(a.ok && b.ok && a.url === b.url).toBe(true);
    expect(ecrits[0]!.chemin).toMatch(/^prospection\/images\/[0-9a-f]{24}\.jpg$/);
    expect(ecrits[0]!.type).toBe('image/jpeg');
    expect(a.ok && a.url).toContain(
      'https://firebasestorage.googleapis.com/v0/b/demo.appspot.com/o/',
    );
    expect(a.ok && a.url).toContain('?alt=media');
  });
  it('refuse sans rien écrire un fichier qui n’est pas une image acceptée', async () => {
    const { bucket, ecrits } = faux();
    const r = await enregistrerImageEmail(bucket, new TextEncoder().encode('<svg/>'));
    expect(r.ok).toBe(false);
    expect(ecrits).toHaveLength(0);
  });
});
