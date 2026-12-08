import { describe, expect, it } from 'vitest';
import { controlerImageEmail, IMAGE_EMAIL_MAX_OCTETS } from './imageEmail';

const jpeg = (n = 100) =>
  Uint8Array.from({ length: n }, (_, i) => [0xff, 0xd8, 0xff, 0xe0][i] ?? 1);
const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);

describe('image d’email', () => {
  it('accepte un JPEG et un PNG selon leurs octets', () => {
    expect(controlerImageEmail(jpeg())).toEqual({ ok: true, type: 'image/jpeg' });
    expect(controlerImageEmail(png)).toEqual({ ok: true, type: 'image/png' });
  });
  it('refuse le vide, le trop lourd, le SVG et tout autre contenu', () => {
    expect(controlerImageEmail(new Uint8Array()).ok).toBe(false);
    expect(controlerImageEmail(jpeg(IMAGE_EMAIL_MAX_OCTETS + 1)).ok).toBe(false);
    expect(controlerImageEmail(new TextEncoder().encode('<svg onload="x()"/>')).ok).toBe(false);
    expect(controlerImageEmail(new TextEncoder().encode('MZ exécutable')).ok).toBe(false);
  });
});
