/** Images des emails de prospection : contrôle des octets reçus (jamais le type annoncé). */
export const IMAGE_EMAIL_MAX_OCTETS = 600 * 1024;
export const IMAGE_EMAIL_LARGEUR_MAX = 1200;

export type TypeImageEmail = 'image/jpeg' | 'image/png';

/** Type réel d'après les premiers octets ; null si ce n'est ni un JPEG ni un PNG (pas de SVG). */
export function typeImageEmail(o: Uint8Array): TypeImageEmail | null {
  if (o.length > 3 && o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff) return 'image/jpeg';
  if (o.length > 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => o[i] === v))
    return 'image/png';
  return null;
}

export function controlerImageEmail(
  o: Uint8Array,
): { ok: true; type: TypeImageEmail } | { ok: false; message: string } {
  if (o.length === 0) return { ok: false, message: 'Le fichier est vide.' };
  if (o.length > IMAGE_EMAIL_MAX_OCTETS)
    return { ok: false, message: 'Image trop lourde : 600 Ko au plus.' };
  const type = typeImageEmail(o);
  return type
    ? { ok: true, type }
    : { ok: false, message: 'Seuls les JPEG et les PNG sont acceptés.' };
}
