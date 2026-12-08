import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as Notifications from '@ph/firebase/notifications';
import type { EnvoiEnFile } from '@ph/firebase/notifications';

const stockage = vi.hoisted(() => ({
  envoi: null as EnvoiEnFile | null,
  envoyes: [] as [string, string][],
  annules: [] as string[],
  echecs: [] as string[],
  reessayer: true,
}));
vi.mock('@ph/firebase/notifications', async (original) => ({
  ...(await original<typeof Notifications>()),
  lireEnvoi: async () => stockage.envoi,
  marquerEnvoye: async (_s: unknown, id: string, f: string) => void stockage.envoyes.push([id, f]),
  annulerEnvoi: async (_s: unknown, id: string) => void stockage.annules.push(id),
  noterEchec: async (_s: unknown, id: string) => (stockage.echecs.push(id), stockage.reessayer),
}));
vi.mock('./conditions', () => ({
  encoreValable: async (_db: unknown, e: EnvoiEnFile) => e.donnees.valable !== false,
}));

const { traiterEnvoi, lienAbsolu } = await import('./envoyer');
const { brevoSms, estAutorise, mailpit, resend, serveurEnvoi } = await import('./fournisseurs');

const faux = (reponse: object, ok = true) => {
  const appels: { url: string; corps: Record<string, unknown>; entetes: Record<string, string> }[] =
    [];
  const f = (async (url: string, init: RequestInit) => {
    appels.push({
      url,
      corps: JSON.parse(String(init.body)),
      entetes: init.headers as Record<string, string>,
    });
    return {
      ok,
      status: ok ? 200 : 500,
      json: async () => reponse,
      text: async () => 'erreur',
    } as Response;
  }) as unknown as typeof fetch;
  return { appels, f };
};

describe('fournisseurs', () => {
  it('Resend : clé en en-tête, en-têtes de désabonnement transmis', async () => {
    const { appels, f } = faux({ id: 're_1' });
    const r = await resend('cle', f).envoyer({
      de: 'A <a@x.fr>',
      a: 'b@x.fr',
      sujet: 'S',
      html: '<p>h</p>',
      texte: 't',
      entetes: { 'List-Unsubscribe': '<u>' },
    });
    expect(r).toEqual({ id: 're_1' });
    expect(appels[0]!.entetes.authorization).toBe('Bearer cle');
    expect(appels[0]!.corps).toMatchObject({
      to: ['b@x.fr'],
      headers: { 'List-Unsubscribe': '<u>' },
    });
  });
  it('serveur d’envoi maison : jeton en en-tête, message complet transmis, identifiant rendu', async () => {
    const { appels, f } = faux({ id: 'mx_1' });
    const r = await serveurEnvoi('https://envoi.exemple.fr/', 'jeton', f).envoyer({
      de: 'A <a@x.fr>',
      a: 'b@x.fr',
      sujet: 'S',
      html: '<p>h</p>',
      texte: 't',
      repondreA: 'r@x.fr',
      entetes: { 'List-Unsubscribe': '<u>' },
    });
    expect(r).toEqual({ id: 'mx_1' });
    expect(appels[0]!.url).toBe('https://envoi.exemple.fr/envoyer');
    expect(appels[0]!.entetes.authorization).toBe('Bearer jeton');
    expect(appels[0]!.corps).toEqual({
      from: 'A <a@x.fr>',
      to: 'b@x.fr',
      subject: 'S',
      html: '<p>h</p>',
      text: 't',
      replyTo: 'r@x.fr',
      headers: { 'List-Unsubscribe': '<u>' },
    });
  });
  it('serveur d’envoi maison : erreur levée, sans jamais citer le jeton', async () => {
    await expect(
      serveurEnvoi('https://envoi.exemple.fr', 'jeton', faux({}, false).f).envoyer({
        de: 'a',
        a: 'b',
        sujet: 's',
        html: 'h',
        texte: 't',
      }),
    ).rejects.toThrow(/Serveur d’envoi 500/);
  });
  it('Mailpit : capture locale, expéditeur décomposé', async () => {
    const { appels, f } = faux({ ID: 'm1' });
    expect(
      await mailpit('http://127.0.0.1:8025/', f).envoyer({
        de: 'Portail Travaux <n@p.fr>',
        a: 'b@x.fr',
        sujet: 'S',
        html: 'h',
        texte: 't',
      }),
    ).toEqual({ id: 'mailpit:m1' });
    expect(appels[0]!.url).toBe('http://127.0.0.1:8025/api/v1/send');
    expect(appels[0]!.corps.From).toEqual({ Name: 'Portail Travaux', Email: 'n@p.fr' });
  });
  it('Brevo : SMS transactionnel, numéro sans « + »', async () => {
    const { appels, f } = faux({ messageId: 42 });
    expect(
      await brevoSms('k', 'PortailTrav', f).envoyer({ a: '+33612345678', texte: 'Code 1' }),
    ).toEqual({ id: '42' });
    expect(appels[0]!.corps).toMatchObject({
      sender: 'PortailTrav',
      recipient: '33612345678',
      type: 'transactional',
    });
  });
  it('erreur du fournisseur : levée pour déclencher une nouvelle tentative', async () => {
    await expect(
      resend('k', faux({}, false).f).envoyer({
        de: 'a',
        a: 'b',
        sujet: 's',
        html: 'h',
        texte: 't',
      }),
    ).rejects.toThrow(/Resend 500/);
  });
  it('liste blanche de staging', () => {
    expect(estAutorise('julie@portailtravaux.fr', '@portailtravaux.fr')).toBe(true);
    expect(estAutorise('client@gmail.com', '@portailtravaux.fr, @test.local')).toBe(false);
    expect(estAutorise('client@gmail.com', undefined)).toBe(true);
  });
  it('liens absolus avec suivi de campagne, jamais sur un site tiers', () => {
    expect(lienAbsolu('https://portailtravaux.fr', '/pro/equipe', 'invitation-membre')).toBe(
      'https://portailtravaux.fr/pro/equipe?utm_source=email&utm_campaign=invitation-membre',
    );
    expect(lienAbsolu('https://portailtravaux.fr', 'https://stripe.com/x', 'recu')).toBe(
      'https://stripe.com/x',
    );
  });
});

describe('traiterEnvoi', () => {
  const emails: {
    de: string;
    a: string;
    sujet: string;
    html: string;
    entetes?: Record<string, string>;
  }[] = [];
  const sms: { a: string; texte: string }[] = [];
  const config = {
    db: {} as never,
    horloge: () => Date.UTC(2026, 8, 28, 12),
    email: { envoyer: async (m: (typeof emails)[number]) => (emails.push(m), { id: 're_1' }) },
    sms: { envoyer: async (m: (typeof sms)[number]) => (sms.push(m), { id: 'sms_1' }) },
    secret: 's'.repeat(32),
    urlSite: 'https://portailtravaux.fr',
    expediteurs: { defaut: 'PT <n@p.fr>', pro: 'PT Pro <pro@p.fr>' },
    editeur: 'Portail Travaux',
  };
  const envoi = (x: Partial<EnvoiEnFile> = {}): EnvoiEnFile => ({
    id: 'e1',
    modele: 'invitation-membre',
    canal: 'email',
    destinataire: 'lea@test.local',
    artisanId: 'a1',
    categorie: 'transactionnel',
    refObjet: 'invitations/i1',
    donnees: {
      nomCommercial: 'Bertrand Rénovation',
      ville: 'Bordeaux',
      invitant: 'Julien',
      role: 'collaborateur',
      emailMasque: 'l•••@t•••.local',
      expireLe: '2 octobre 2026',
    },
    tentatives: 0,
    ...x,
  });
  beforeEach(() => {
    Object.assign(stockage, { envoi: null, envoyes: [], annules: [], echecs: [], reessayer: true });
    emails.length = 0;
    sms.length = 0;
  });

  it('rend le modèle avec le secret (lien d’invitation) et note l’envoi', async () => {
    stockage.envoi = envoi();
    expect(await traiterEnvoi(config, 'e1', { lien: '/pro/invitation?t=JETON' })).toBe('envoye');
    expect(emails[0]!.de).toBe('PT Pro <pro@p.fr>');
    expect(emails[0]!.html).toContain(
      'https://portailtravaux.fr/pro/invitation?t=JETON&amp;utm_source=email',
    );
    expect(emails[0]!.entetes).toBeUndefined();
    expect(stockage.envoyes).toEqual([['e1', 're_1']]);
  });
  it('catégorie désabonnable : en-têtes List-Unsubscribe en un clic', async () => {
    stockage.envoi = envoi({ modele: 'invitation-relance', categorie: 'relance' });
    await traiterEnvoi(config, 'e1', { lien: '/x' });
    expect(emails[0]!.entetes!['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    expect(emails[0]!.entetes!['List-Unsubscribe']).toMatch(
      /^<https:\/\/portailtravaux\.fr\/api\/desabonnement\?t=/,
    );
    expect(emails[0]!.entetes!['List-Unsubscribe']).not.toContain('lea@');
  });
  it('relance devenue inutile : annulée, rien n’est envoyé', async () => {
    stockage.envoi = envoi({
      modele: 'invitation-relance',
      categorie: 'relance',
      donnees: { ...envoi().donnees, valable: false },
    });
    expect(await traiterEnvoi(config, 'e1')).toBe('annule');
    expect(emails).toHaveLength(0);
  });
  const prospect = () =>
    envoi({
      modele: 'prospection-fiche',
      categorie: 'prospection',
      artisanId: undefined,
      refObjet: 'entreprisesProspect/55210055400013',
      donnees: {
        nom: 'Bertrand Rénovation',
        metier: 'plombier',
        ville: 'Bordeaux',
        lien: '/entreprises/x',
      },
    });
  const portes = (ouvert: boolean) => {
    const partis: (typeof emails)[number][] = [];
    return {
      partis,
      prospection: {
        email: { envoyer: async (m: (typeof emails)[number]) => (partis.push(m), { id: 'pr_1' }) },
        de: 'Portail Travaux <bonjour@prospection.fr>',
        autoriser: async () => (ouvert ? {} : null),
      },
    };
  };
  const avecDomaine = () => {
    const partis: (typeof emails)[number][] = [];
    return {
      partis,
      prospection: {
        email: { envoyer: async (m: (typeof emails)[number]) => (partis.push(m), { id: 'pr_2' }) },
        de: 'Portail Travaux <bonjour@prospection.fr>',
        autoriser: async () => ({
          de: 'Portail Travaux <bonjour@b.exemple.fr>',
          domaine: 'b-exemple-fr',
        }),
      },
    };
  };
  it('prospection sans expéditeur dédié : annulé, rien ne part', async () => {
    stockage.envoi = prospect();
    expect(await traiterEnvoi(config, 'e1')).toBe('annule');
    expect(emails).toHaveLength(0);
    expect(stockage.annules).toEqual(['e1']);
  });
  it('prospection, interrupteur sur arrêt au moment du départ : annulé, rien ne part', async () => {
    stockage.envoi = prospect();
    const p = portes(false);
    expect(await traiterEnvoi({ ...config, prospection: p.prospection }, 'e1')).toBe('annule');
    expect([...emails, ...p.partis]).toHaveLength(0);
  });
  it('prospection avec domaines d’envoi : part du domaine choisi, pas de l’expéditeur par défaut', async () => {
    stockage.envoi = prospect();
    const p = avecDomaine();
    expect(await traiterEnvoi({ ...config, prospection: p.prospection }, 'e1')).toBe('envoye');
    expect(p.partis[0]!.de).toBe('Portail Travaux <bonjour@b.exemple.fr>');
  });
  it('prospection autorisée : part de l’expéditeur dédié, avec désabonnement en un clic', async () => {
    stockage.envoi = prospect();
    const p = portes(true);
    expect(await traiterEnvoi({ ...config, prospection: p.prospection }, 'e1')).toBe('envoye');
    expect(emails).toHaveLength(0);
    expect(p.partis[0]!.de).toBe('Portail Travaux <bonjour@prospection.fr>');
    expect(p.partis[0]!.entetes!['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    expect(p.partis[0]!.html).toContain('répertoires publics');
    expect(p.partis[0]!.html).toContain('https://portailtravaux.fr/entreprises/x');
  });
  it('prospection : l’email modifié dans l’admin remplace celui du code, mentions légales gardées', async () => {
    stockage.envoi = prospect();
    const p = portes(true);
    const modifie = {
      sujet: 'Sujet maison pour {{nom}}',
      preheader: 'Aperçu maison',
      style: { accent: '#7a1fa2', bouton: '#7a1fa2' },
      blocs: [
        { type: 'titre', texte: 'Titre maison' },
        { type: 'bouton', texte: 'Ma fiche', url: '{{lien}}' },
      ],
    };
    const db = { doc: () => ({ get: async () => ({ data: () => modifie }) }) } as never;
    expect(await traiterEnvoi({ ...config, db, prospection: p.prospection }, 'e1')).toBe('envoye');
    expect(p.partis[0]!.html).toContain('Titre maison');
    expect(p.partis[0]!.html).toContain('#7a1fa2');
    expect(p.partis[0]!.html).toContain('répertoires publics');
    expect(p.partis[0]!.html).toContain('désabonner');
    expect(p.partis[0]!.entetes!['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
  });
  it('déjà traité : ignoré', async () => {
    expect(await traiterEnvoi(config, 'e1')).toBe('ignore');
  });
  it('hors liste blanche (staging) : annulé', async () => {
    stockage.envoi = envoi();
    expect(await traiterEnvoi({ ...config, listeBlanche: '@portailtravaux.fr' }, 'e1')).toBe(
      'hors_liste_blanche',
    );
  });
  it('SMS : texte du modèle', async () => {
    stockage.envoi = envoi({
      modele: 'verifier-telephone',
      canal: 'sms',
      destinataire: '+33612345678',
      categorie: 'securite',
      donnees: { code: '482913' },
      artisanId: undefined,
    });
    await traiterEnvoi(config, 'e1');
    expect(sms[0]).toEqual({ a: '+33612345678', texte: expect.stringContaining('482913') });
  });
  it('échec : erreur relancée tant qu’il reste des tentatives, abandon ensuite', async () => {
    stockage.envoi = envoi();
    const panne = {
      ...config,
      email: { envoyer: async () => Promise.reject(new Error('Resend 500')) },
    };
    await expect(traiterEnvoi(panne, 'e1')).rejects.toThrow('Resend 500');
    stockage.reessayer = false;
    expect(await traiterEnvoi(panne, 'e1')).toBe('ignore');
    expect(stockage.echecs).toEqual(['e1', 'e1']);
  });
});
