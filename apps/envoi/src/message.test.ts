import { describe, expect, it } from 'vitest';
import {
  adresseRetour,
  analyserRetour,
  domaineExpediteur,
  jetonValide,
  validerDemande,
} from './message';

const demande = {
  from: 'Portail Travaux <bonjour@portailtravaux-pro.fr>',
  to: 'contact@entreprise.fr',
  subject: 'Votre fiche',
  html: '<p>Bonjour</p>',
  text: 'Bonjour',
};

describe('demande d’envoi', () => {
  it('accepte une demande complète, en-têtes et réponse facultatifs', () => {
    expect(validerDemande(demande)).toEqual({ ok: true, demande });
    const complete = {
      ...demande,
      replyTo: 'nicolas@portailtravaux.fr',
      headers: { 'List-Unsubscribe': '<https://x.fr/d>' },
    };
    expect(validerDemande(complete)).toEqual({ ok: true, demande: complete });
  });

  it('refuse un champ manquant, une adresse invalide ou des en-têtes interdits', () => {
    expect(validerDemande({ ...demande, to: 'pas-une-adresse' }).ok).toBe(false);
    expect(validerDemande({ ...demande, subject: '' }).ok).toBe(false);
    expect(validerDemande({ ...demande, to: 'a@b.fr\r\nBcc: x@y.fr' }).ok).toBe(false);
    expect(validerDemande({ ...demande, headers: { From: 'pirate@x.fr' } }).ok).toBe(false);
    expect(validerDemande({ ...demande, headers: { 'X-A': 'a\r\nBcc: x' } }).ok).toBe(false);
    expect(validerDemande(null).ok).toBe(false);
  });

  it('domaine de l’expéditeur, en minuscules', () => {
    expect(domaineExpediteur(demande.from)).toBe('portailtravaux-pro.fr');
    expect(domaineExpediteur('bonjour@Portailtravaux-Pro.FR')).toBe('portailtravaux-pro.fr');
    expect(domaineExpediteur('sans arobase')).toBeNull();
  });

  it('adresse de retour propre à chaque email (les rebonds y reviennent)', () => {
    expect(adresseRetour('a1b2c3', 'portailtravaux-pro.fr')).toBe(
      'rebond+a1b2c3@portailtravaux-pro.fr',
    );
  });

  it('jeton comparé en temps constant, jamais vide', () => {
    expect(jetonValide('Bearer secret-123', 'secret-123')).toBe(true);
    expect(jetonValide('Bearer secret-124', 'secret-123')).toBe(false);
    expect(jetonValide('secret-123', 'secret-123')).toBe(false);
    expect(jetonValide(null, 'secret-123')).toBe(false);
    expect(jetonValide('Bearer ', '')).toBe(false);
  });
});

describe('retours (rebonds et plaintes)', () => {
  const dsn = (action: string, statut: string) =>
    [
      'Content-Type: multipart/report; report-type=delivery-status; boundary="b"',
      '',
      '--b',
      'Content-Type: message/delivery-status',
      '',
      'Final-Recipient: rfc822; contact@entreprise.fr',
      `Action: ${action}`,
      `Status: ${statut}`,
      '',
      '--b--',
    ].join('\n');

  it('adresse inexistante (échec définitif) : rebond, identifiant tiré de l’adresse de retour', () => {
    expect(analyserRetour(dsn('failed', '5.1.1'), 'a1b2c3')).toEqual({
      id: 'a1b2c3',
      type: 'rebond',
    });
  });

  it('abandon après plusieurs jours d’échecs temporaires : rebond aussi', () => {
    expect(analyserRetour(dsn('failed', '4.4.1'), 'a1b2c3')).toEqual({
      id: 'a1b2c3',
      type: 'rebond',
    });
  });

  it('simple retard ou avis sans échec : ignoré', () => {
    expect(analyserRetour(dsn('delayed', '4.4.1'), 'a1b2c3')).toBeNull();
    expect(analyserRetour('Bonjour, je suis absent.', 'a1b2c3')).toBeNull();
  });

  it('signalement de spam (rapport ARF) : plainte, identifiant tiré du message d’origine', () => {
    const arf = [
      'Content-Type: multipart/report; report-type=feedback-report; boundary="b"',
      '',
      '--b',
      'Content-Type: message/feedback-report',
      '',
      'Feedback-Type: abuse',
      '',
      '--b',
      'Content-Type: message/rfc822',
      '',
      'X-Envoi-Id: d4e5f6',
      'Subject: Votre fiche',
      '--b--',
    ].join('\n');
    expect(analyserRetour(arf, undefined)).toEqual({ id: 'd4e5f6', type: 'plainte' });
  });

  it('identifiant invalide : ignoré', () => {
    expect(analyserRetour(dsn('failed', '5.1.1'), '../etc')).toBeNull();
    expect(analyserRetour(dsn('failed', '5.1.1'), undefined)).toBeNull();
  });
});
