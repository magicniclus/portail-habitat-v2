import { describe, expect, it } from 'vitest';
import {
  autoriseScriptsEditeur,
  enTetesSecurite,
  espaceStrict,
  politiqueContenu,
  politiqueSite,
} from './securite';

const directive = (csp: string, nom: string) =>
  csp
    .split(';')
    .map((d) => d.trim())
    .find((d) => d.startsWith(`${nom} `));

describe('en-têtes de sécurité (INTEGRATIONS §5)', () => {
  it('pages publiques : sans nonce (cache conservé), sources limitées, objets et base bloqués', () => {
    const csp = politiqueContenu({ production: true });
    expect(directive(csp, 'default-src')).toBe("default-src 'self'");
    expect(directive(csp, 'script-src')).toContain("'unsafe-inline'");
    expect(directive(csp, 'script-src')).not.toContain('nonce');
    expect(directive(csp, 'object-src')).toBe("object-src 'none'");
    expect(directive(csp, 'base-uri')).toBe("base-uri 'self'");
    expect(directive(csp, 'frame-ancestors')).toBe("frame-ancestors 'self'");
    expect(csp).toContain('upgrade-insecure-requests');
    expect(directive(csp, 'img-src')).toContain('https://www.google.com');
    expect(directive(csp, 'img-src')).toContain('https://tile.openstreetmap.org');
    expect(directive(csp, 'media-src')).toContain('https://firebasestorage.googleapis.com');
  });
  it('espaces connectés : nonce et strict-dynamic, script du bandeau autorisé par son empreinte', () => {
    const csp = politiqueContenu({ production: true, nonce: 'abc', empreintes: ['sha256-xyz'] });
    const s = directive(csp, 'script-src')!;
    expect(s).toContain("'nonce-abc'");
    expect(s).toContain("'strict-dynamic'");
    expect(s).toContain("'sha256-xyz'");
    expect(s).not.toContain("'unsafe-inline'");
  });
  it('émulateurs : leurs adresses sont autorisées, jamais en production', () => {
    const csp = politiqueContenu({ production: false, emulateurs: ['127.0.0.1:8080'] });
    expect(directive(csp, 'connect-src')).toContain('http://127.0.0.1:8080');
    expect(directive(csp, 'connect-src')).toContain('ws://127.0.0.1:8080');
    // Textures des modèles 3D de Plans (glb) : lues depuis des blob: créés par la page.
    expect(directive(csp, 'connect-src')).toContain('blob:');
    expect(csp).not.toContain('upgrade-insecure-requests');
    expect(politiqueContenu({ production: true, emulateurs: ['127.0.0.1:8080'] })).not.toContain(
      '127.0.0.1',
    );
  });
  it('HSTS en production, cadre limité au site, référent et permissions restreints', () => {
    const h = enTetesSecurite({ production: true, csp: 'x' });
    expect(h['Strict-Transport-Security']).toBe('max-age=63072000; includeSubDomains; preload');
    expect(h['X-Frame-Options']).toBe('SAMEORIGIN');
    expect(h['X-Content-Type-Options']).toBe('nosniff');
    expect(h['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(h['Permissions-Policy']).toContain('camera=()');
    expect(enTetesSecurite({ production: false, csp: 'x' })['Strict-Transport-Security']).toBe(
      undefined,
    );
  });
  it('espaces stricts : pro connecté, admin, Mon espace ; jamais les pages publiques', () => {
    expect(espaceStrict('/admin/ia')).toBe(true);
    expect(espaceStrict('/pro/demandes')).toBe(true);
    expect(espaceStrict('/mon-espace')).toBe(true);
    expect(espaceStrict('/pro')).toBe(false);
    expect(espaceStrict('/pro/trouver-des-chantiers')).toBe(false);
    expect(espaceStrict('/pro/site-internet-artisan')).toBe(false);
    expect(espaceStrict('/pro/logiciel-devis-factures')).toBe(false);
    expect(espaceStrict('/pro/projets')).toBe(false);
    expect(espaceStrict('/pro/projets/1750')).toBe(false);
    expect(espaceStrict('/pro/projets-a-chiffrer/1750')).toBe(true);
    expect(espaceStrict('/artisans/x')).toBe(false);
  });
});

describe('sites artisans', () => {
  it('n’autorise que le script fixe de la page et Turnstile', () => {
    const csp = politiqueSite({
      production: true,
      empreinte: 'sha256-abc',
      empreinteSuivi: 'sha256-def',
    });
    // Scripts fixes par empreinte ; Google et Meta seulement par leurs domaines (après consentement).
    expect(directive(csp, 'script-src')).toBe(
      "script-src 'sha256-abc' 'sha256-def' https://challenges.cloudflare.com https://www.googletagmanager.com https://connect.facebook.net",
    );
    expect(directive(csp, 'script-src')).not.toContain('unsafe-inline');
    expect(csp).not.toContain('unsafe-eval');
    expect(directive(csp, 'connect-src')).toContain("'self'");
  });

  it('images du Storage local (émulateur) autorisées hors production seulement', () => {
    const local = politiqueSite({
      production: false,
      empreinte: 'sha256-abc',
      emulateurs: ['127.0.0.1:9199'],
    });
    expect(directive(local, 'img-src')).toContain('http://127.0.0.1:9199');
    const prod = politiqueSite({
      production: true,
      empreinte: 'sha256-abc',
      emulateurs: ['127.0.0.1:9199'],
    });
    expect(prod).not.toContain('127.0.0.1');
  });

  it('HSTS sans sous-domaines sur le domaine de l’artisan, cadre autorisé pour l’aperçu', () => {
    const h = enTetesSecurite({ production: true, csp: 'x', site: true });
    expect(h['Strict-Transport-Security']).toBe('max-age=31536000');
    expect(h['X-Frame-Options']).toBeUndefined();
  });
});

describe('aperçu de l’éditeur de site', () => {
  it('scripts autorisés dans tout l’espace pro (arrivée sans rechargement)', () => {
    expect(autoriseScriptsEditeur('/pro/site')).toBe(true);
    expect(autoriseScriptsEditeur('/pro/tableau-de-bord')).toBe(true);
    expect(autoriseScriptsEditeur('/pro/site/editeur')).toBe(true);
    expect(autoriseScriptsEditeur('/admin')).toBe(false);
    expect(autoriseScriptsEditeur('/mon-espace')).toBe(false);
  });
});
