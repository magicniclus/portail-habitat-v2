import { IMAGE_EMAIL_LARGEUR_MAX, IMAGE_EMAIL_MAX_OCTETS } from '@ph/core/prospection';

/**
 * Réduit une image avant l'envoi : 1 200 px de large au plus (deux fois la largeur d'un email),
 * JPEG, qualité abaissée jusqu'à tenir dans la limite. Rend le contenu en base64 (sans préfixe).
 */
export async function reduireImage(fichier: File): Promise<string> {
  const image = await createImageBitmap(fichier);
  const echelle = Math.min(1, IMAGE_EMAIL_LARGEUR_MAX / image.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * echelle);
  canvas.height = Math.round(image.height * echelle);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  // Fond blanc : un PNG transparent ne devient pas noir en JPEG.
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const qualite of [0.88, 0.78, 0.68, 0.55, 0.4]) {
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', qualite));
    if (blob && blob.size <= IMAGE_EMAIL_MAX_OCTETS) {
      const octets = new Uint8Array(await blob.arrayBuffer());
      let texte = '';
      for (let i = 0; i < octets.length; i += 8192)
        texte += String.fromCharCode(...octets.subarray(i, i + 8192));
      return btoa(texte);
    }
  }
  throw new Error('trop lourde');
}
