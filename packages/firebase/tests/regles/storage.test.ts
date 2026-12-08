import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { getBytes, ref, uploadBytes, type FirebaseStorage } from 'firebase/storage';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { contexte, creerEnvironnement } from './environnement';
import { semer } from './graine';
import { IDENTITES, PROFILS, membresA1, staffAvec, type Profil } from './profils';

const Mo = 1024 * 1024;
const octets = (taille: number) => new Uint8Array(taille);

type Operation = { lire: string } | { ecrire: string; type: string; taille: number };

interface Cas {
  nom: string;
  op: Operation;
  autorises: Profil[];
}

const uidDe = (p: Profil) => (p === 'anonyme' ? 'anonyme' : IDENTITES[p].uid);

const CAS: Cas[] = [
  { nom: 'lire un logo', op: { lire: 'artisans/a1/logo/logo.png' }, autorises: PROFILS },
  {
    nom: 'envoyer un logo',
    op: { ecrire: 'artisans/a1/logo/{p}.png', type: 'image/png', taille: 1000 },
    autorises: ['proprietaire', 'gerant'],
  },
  {
    nom: 'envoyer un logo de plus de 2 Mo',
    op: { ecrire: 'artisans/a1/logo/gros-{p}.png', type: 'image/png', taille: 2 * Mo + 1 },
    autorises: [],
  },
  {
    nom: 'envoyer un logo qui n’est pas une image',
    op: { ecrire: 'artisans/a1/logo/{p}.svg', type: 'image/svg+xml', taille: 1000 },
    autorises: [],
  },
  { nom: 'lire une bannière', op: { lire: 'artisans/a1/banniere/b.jpg' }, autorises: PROFILS },
  {
    nom: 'envoyer une bannière',
    op: { ecrire: 'artisans/a1/banniere/{p}.jpg', type: 'image/jpeg', taille: 1000 },
    autorises: ['proprietaire', 'gerant'],
  },
  {
    nom: 'envoyer une bannière de plus de 5 Mo',
    op: { ecrire: 'artisans/a1/banniere/gros-{p}.jpg', type: 'image/jpeg', taille: 5 * Mo + 1 },
    autorises: [],
  },
  {
    nom: 'lire une vidéo de présentation',
    op: { lire: 'artisans/a1/video/v.mp4' },
    autorises: PROFILS,
  },
  {
    nom: 'envoyer une vidéo de présentation',
    op: { ecrire: 'artisans/a1/video/{p}.mp4', type: 'video/mp4', taille: 1000 },
    autorises: ['proprietaire', 'gerant'],
  },
  {
    nom: 'envoyer une vidéo de plus de 50 Mo',
    op: { ecrire: 'artisans/a1/video/gros-{p}.mp4', type: 'video/mp4', taille: 50 * Mo + 1 },
    autorises: [],
  },
  {
    nom: 'envoyer autre chose qu’une vidéo comme vidéo',
    op: { ecrire: 'artisans/a1/video/{p}.png', type: 'image/png', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'lire le cachet de l’entreprise',
    op: { lire: 'artisans/a1/tampon/t.png' },
    autorises: [],
  },
  {
    nom: 'envoyer le cachet de l’entreprise',
    op: { ecrire: 'artisans/a1/tampon/{p}.png', type: 'image/png', taille: 1000 },
    autorises: ['proprietaire', 'gerant'],
  },
  {
    nom: 'envoyer un cachet de plus de 2 Mo',
    op: { ecrire: 'artisans/a1/tampon/gros-{p}.png', type: 'image/png', taille: 2 * Mo + 1 },
    autorises: [],
  },
  { nom: 'lire une image du site', op: { lire: 'sites/a1/medias/m.jpg' }, autorises: PROFILS },
  {
    nom: 'importer une image dans la médiathèque du site',
    op: { ecrire: 'sites/a1/medias/{p}.jpg', type: 'image/jpeg', taille: 1000 },
    autorises: ['proprietaire', 'gerant'],
  },
  {
    nom: 'importer une image de plus de 8 Mo dans le site',
    op: { ecrire: 'sites/a1/medias/gros-{p}.jpg', type: 'image/jpeg', taille: 8 * Mo + 1 },
    autorises: [],
  },
  {
    nom: 'importer un fichier qui n’est pas une image dans le site',
    op: { ecrire: 'sites/a1/medias/{p}.svg', type: 'image/svg+xml', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'déposer un PDF à télécharger sur le site',
    op: { ecrire: 'sites/a1/medias/{p}.pdf', type: 'application/pdf', taille: 5000 },
    autorises: ['proprietaire', 'gerant'],
  },
  {
    nom: 'déposer un PDF de plus de 10 Mo sur le site',
    op: { ecrire: 'sites/a1/medias/gros-{p}.pdf', type: 'application/pdf', taille: 10 * Mo + 1 },
    autorises: [],
  },
  {
    nom: 'remplacer une image existante du site',
    op: { ecrire: 'sites/a1/medias/m.jpg', type: 'image/jpeg', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'envoyer une photo de réalisation',
    op: { ecrire: 'artisans/a1/realisations/r1/{p}.jpg', type: 'image/jpeg', taille: 1000 },
    autorises: ['proprietaire', 'gerant', 'collaborateur'],
  },
  {
    nom: 'lire une photo de réalisation',
    op: { lire: 'artisans/a1/realisations/r1/photo.jpg' },
    autorises: PROFILS,
  },
  {
    nom: 'déposer un document (PDF)',
    op: { ecrire: 'artisans/a1/documents/d-{p}/kbis.pdf', type: 'application/pdf', taille: 5000 },
    autorises: ['proprietaire', 'gerant', 'collaborateur'],
  },
  {
    nom: 'déposer un document de plus de 10 Mo',
    op: {
      ecrire: 'artisans/a1/documents/gros-{p}/kbis.pdf',
      type: 'application/pdf',
      taille: 10 * Mo + 1,
    },
    autorises: [],
  },
  {
    nom: 'déposer un exécutable',
    op: {
      ecrire: 'artisans/a1/documents/x-{p}/virus.exe',
      type: 'application/octet-stream',
      taille: 100,
    },
    autorises: [],
  },
  {
    nom: 'remplacer un document existant',
    op: { ecrire: 'artisans/a1/documents/d1/kbis.pdf', type: 'application/pdf', taille: 5000 },
    autorises: [],
  },
  {
    nom: 'lire un document privé',
    op: { lire: 'artisans/a1/documents/d1/kbis.pdf' },
    autorises: [
      ...membresA1('p', 'g', 'c'),
      ...new Set<Profil>([...staffAvec('art'), ...staffAvec('avi'), ...staffAvec('file')]),
    ],
  },
  {
    nom: 'lire une photo d’avis publiée',
    op: { lire: 'avis/av1/photos/photo.jpg' },
    autorises: PROFILS,
  },
  {
    nom: 'écrire une photo d’avis directement',
    op: { ecrire: 'avis/av1/photos/{p}.jpg', type: 'image/jpeg', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'téléverser dans son propre espace',
    op: { ecrire: 'televersements/{uid}/{p}.jpg', type: 'image/jpeg', taille: 1000 },
    autorises: PROFILS.filter((p) => p !== 'anonyme' && p !== 'impersonation'),
  },
  {
    nom: 'envoyer une prise Studio',
    op: { ecrire: 'studio/{uid}/prise12/ecran.webm', type: 'video/webm;codecs=vp9', taille: 1000 },
    autorises: staffAvec('std'),
  },
  {
    nom: 'envoyer la voix d’une prise Studio',
    op: { ecrire: 'studio/{uid}/prise9/voix.webm', type: 'audio/webm', taille: 1000 },
    autorises: staffAvec('std'),
  },
  {
    nom: 'envoyer une prise Studio dans l’espace d’un autre',
    op: { ecrire: 'studio/sa/prise2/ecran.webm', type: 'video/webm', taille: 1000 },
    autorises: ['superadmin'],
  },
  {
    nom: 'importer une vidéo du téléphone (.mov)',
    op: { ecrire: 'studio/{uid}/prise3/import.mov', type: 'video/quicktime', taille: 1000 },
    autorises: staffAvec('std'),
  },
  {
    nom: 'importer une vidéo du téléphone (.mp4)',
    op: { ecrire: 'studio/{uid}/prise4/import.mp4', type: 'video/mp4', taille: 1000 },
    autorises: staffAvec('std'),
  },
  {
    nom: 'importer une voix seule (.m4a)',
    op: { ecrire: 'studio/{uid}/prise6/voix-import.m4a', type: 'audio/x-m4a', taille: 1000 },
    autorises: staffAvec('std'),
  },
  {
    nom: 'importer une voix seule (.mp3)',
    op: { ecrire: 'studio/{uid}/prise7/voix-import.mp3', type: 'audio/mpeg', taille: 1000 },
    autorises: staffAvec('std'),
  },
  {
    nom: 'importer une voix qui n’est pas un son',
    op: { ecrire: 'studio/{uid}/prise8/voix-import.mp3', type: 'video/mp4', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'envoyer une prise sous un nom libre',
    op: { ecrire: 'studio/{uid}/prise11/{p}.webm', type: 'video/webm', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'envoyer un .mov qui n’est pas une importation',
    op: { ecrire: 'studio/{uid}/prise1/{p}.mov', type: 'video/quicktime', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'importer autre chose qu’une vidéo',
    op: { ecrire: 'studio/{uid}/prise5/import.mp4', type: 'image/png', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'envoyer autre chose qu’une vidéo comme prise',
    op: { ecrire: 'studio/{uid}/prise1/{p}.png', type: 'image/png', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'envoyer une prise de plus de 100 Mo',
    op: { ecrire: 'studio/{uid}/prise10/camera.webm', type: 'video/webm', taille: 100 * Mo + 1 },
    autorises: [],
  },
  {
    nom: 'écraser une prise Studio',
    op: { ecrire: 'studio/sa/prise1/ecran.webm', type: 'video/webm', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'lire une prise Studio',
    op: { lire: 'studio/sa/prise1/ecran.webm' },
    autorises: staffAvec('std'),
  },
  {
    nom: 'importer une vidéo dans la bibliothèque du Studio',
    op: { ecrire: 'studio/{uid}/medias/{p}.mp4', type: 'video/mp4', taille: 1000 },
    autorises: staffAvec('std'),
  },
  {
    nom: 'importer un son dans la bibliothèque du Studio',
    op: { ecrire: 'studio/{uid}/medias/{p}.mp3', type: 'audio/mpeg', taille: 1000 },
    autorises: staffAvec('std'),
  },
  {
    nom: 'importer une image dans la bibliothèque du Studio',
    op: { ecrire: 'studio/{uid}/medias/{p}.png', type: 'image/png', taille: 1000 },
    autorises: staffAvec('std'),
  },
  {
    nom: 'importer dans la bibliothèque d’un autre',
    op: { ecrire: 'studio/sa/medias/autre-{p}.mp4', type: 'video/mp4', taille: 1000 },
    autorises: ['superadmin'],
  },
  // Limites de 1 Go (vidéo) et 200 Mo (son) : même forme de règle que l'image ci-dessous (de tels
  // envois épuiseraient la mémoire de la machine de test).
  {
    nom: 'importer une image de plus de 20 Mo',
    op: { ecrire: 'studio/{uid}/medias/{p}.jpg', type: 'image/jpeg', taille: 20 * Mo + 1 },
    autorises: [],
  },
  {
    nom: 'importer une image déguisée en vidéo',
    op: { ecrire: 'studio/{uid}/medias/{p}.mp4', type: 'image/png', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'importer un fichier qui n’est ni vidéo, ni son, ni image',
    op: { ecrire: 'studio/{uid}/medias/{p}.pdf', type: 'application/pdf', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'lire un média de la bibliothèque du Studio',
    op: { lire: 'studio/sa/medias/m1.mp4' },
    autorises: staffAvec('std'),
  },
  {
    nom: 'lire une image d’email de prospection',
    op: { lire: 'prospection/images/img1.jpg' },
    autorises: PROFILS,
  },
  {
    nom: 'écrire une image d’email depuis le navigateur',
    op: { ecrire: 'prospection/images/{p}.jpg', type: 'image/jpeg', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'lire un rendu Studio',
    op: { lire: 'studioRendus/st1/video.mp4' },
    autorises: staffAvec('std'),
  },
  {
    nom: 'écraser un fichier déjà téléversé',
    op: { ecrire: 'televersements/part1/existant.jpg', type: 'image/jpeg', taille: 1000 },
    autorises: [],
  },
  {
    nom: 'téléverser dans l’espace d’un autre',
    op: { ecrire: 'televersements/part1/{p}-intrus.jpg', type: 'image/jpeg', taille: 1000 },
    autorises: ['particulier'],
  },
  {
    nom: 'lire une photo de demande (URL signée uniquement)',
    op: { lire: 'demandes/dem1/photos/photo.jpg' },
    autorises: [],
  },
  {
    nom: 'lire un devis (URL signée uniquement)',
    op: { lire: 'demandes/dem1/devis/a1/devis.pdf' },
    autorises: [],
  },
];

const FICHIERS = [
  'artisans/a1/logo/logo.png',
  'artisans/a1/banniere/b.jpg',
  'artisans/a1/video/v.mp4',
  'sites/a1/medias/m.jpg',
  'artisans/a1/tampon/t.png',
  'artisans/a1/realisations/r1/photo.jpg',
  'artisans/a1/documents/d1/kbis.pdf',
  'avis/av1/photos/photo.jpg',
  'demandes/dem1/photos/photo.jpg',
  'demandes/dem1/devis/a1/devis.pdf',
  'televersements/part1/existant.jpg',
  'studio/sa/prise1/ecran.webm',
  'studio/sa/medias/m1.mp4',
  'studioRendus/st1/video.mp4',
  'prospection/images/img1.jpg',
];

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await creerEnvironnement();
  await semer(env); // les règles Storage lisent les documents `membres`
  await env.withSecurityRulesDisabled(async (ctx) => {
    const stockage = ctx.storage() as unknown as FirebaseStorage;
    await Promise.all(
      FICHIERS.map((f) =>
        uploadBytes(ref(stockage, f), octets(10), {
          contentType: f.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
        }),
      ),
    );
  });
});

afterAll(async () => {
  await env?.cleanup();
});

describe.each(CAS)('$nom', ({ op, autorises }) => {
  it.each(PROFILS)('%s', async (profil) => {
    const stockage = contexte(env, profil).storage() as unknown as FirebaseStorage;
    const chemin = (s: string) => s.replaceAll('{p}', profil).replaceAll('{uid}', uidDe(profil));
    const promesse: Promise<unknown> =
      'lire' in op
        ? getBytes(ref(stockage, chemin(op.lire)))
        : uploadBytes(ref(stockage, chemin(op.ecrire)), octets(op.taille), {
            contentType: op.type,
          });
    await (autorises.includes(profil) ? assertSucceeds(promesse) : assertFails(promesse));
  });
});
