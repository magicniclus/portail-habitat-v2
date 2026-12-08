/**
 * Email de prospection modifiable dans l'admin (éditeur par blocs). Jamais de HTML saisi : une liste
 * de blocs typés, des couleurs et des variables. Les mentions légales (origine de l'adresse,
 * désabonnement, éditeur) sont ajoutées par le rendu et ne peuvent ni être retirées ni modifiées.
 */
export const VARIABLES_EMAIL = ['nom', 'metier', 'ville', 'lien'] as const;
export type VariableEmail = (typeof VARIABLES_EMAIL)[number];

export type BlocEdite =
  | { type: 'titre'; texte: string }
  | { type: 'sousTitre'; texte: string }
  | { type: 'paragraphe'; texte: string }
  | { type: 'bouton'; texte: string; url: string }
  | { type: 'image'; url: string; alt: string }
  | { type: 'alerte'; texte: string; ton: 'info' | 'ok' | 'warn' }
  | { type: 'note'; texte: string }
  | { type: 'separateur' };

export interface ModeleEmailEdite {
  sujet: string;
  preheader: string;
  style: { accent: string; bouton: string };
  blocs: BlocEdite[];
}

export const BLOCS_MAX = 20;
export const SUJET_MAX = 70;
const HEX = /^#[0-9a-f]{6}$/i;

export const remplirVariables = (texte: string, valeurs: Partial<Record<string, string>>) =>
  texte.replace(/\{\{(\w+)\}\}/g, (_m, v: string) => valeurs[v] ?? '');

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Rapport de contraste d'un texte blanc sur ce fond (WCAG) ; AA = 4,5. */
export const contrasteBlancSur = (hex: string) => 1.05 / (luminance(hex) + 0.05);

const textesDe = (m: ModeleEmailEdite) => [
  m.sujet,
  m.preheader,
  ...m.blocs.flatMap((b) => ('texte' in b ? [b.texte] : b.type === 'image' ? [b.alt] : [])),
];

/**
 * Règles de contenu de la prospection : jamais « lead », jamais « abonnement » ni de prix avant
 * l'inscription (PAIEMENTS), « gratuit » toujours avec « 5 % seulement si le client signe » (D95),
 * un lien vers la fiche (reprise et suppression), couleurs lisibles, images en https avec texte.
 */
export function controlerModeleEmail(
  m: ModeleEmailEdite,
): { ok: true } | { ok: false; message: string } {
  const non = (message: string) => ({ ok: false as const, message });
  if (m.sujet.trim().length < 3 || m.sujet.length > SUJET_MAX)
    return non(`Le sujet fait de 3 à ${SUJET_MAX} caractères.`);
  if (m.blocs.length < 1 || m.blocs.length > BLOCS_MAX)
    return non(`Un email a de 1 à ${BLOCS_MAX} blocs.`);
  const textes = textesDe(m);
  for (const t of textes) {
    for (const [, v] of t.matchAll(/\{\{(\w+)\}\}/g))
      if (!(VARIABLES_EMAIL as readonly string[]).includes(v!))
        return non(`Variable inconnue : {{${v}}}. Autorisées : ${VARIABLES_EMAIL.join(', ')}.`);
  }
  const tout = textes.join('\n');
  if (/\blead/i.test(tout)) return non('Le mot « lead » est interdit : dites « demande ».');
  if (/abonnement/i.test(tout))
    return non('Le mot « abonnement » est interdit dans la prospection.');
  if (/€|\beuros?\b/i.test(tout)) return non('Aucun prix avant l’inscription (€ interdit).');
  // Envoyer un devis est gratuit, mais 5 % seulement si le client signe (D95) : dit dans le même texte.
  if (textes.some((t) => /gratuit/i.test(t) && /devis/i.test(t) && !/5\s?%/.test(t)))
    return non(
      '« Gratuit » à côté de « devis » doit s’accompagner de « 5 % seulement si le client signe ».',
    );
  if (!HEX.test(m.style.accent) || !HEX.test(m.style.bouton)) return non('Couleur invalide.');
  if (contrasteBlancSur(m.style.bouton) < 4.5)
    return non('Contraste insuffisant : le texte blanc du bouton serait illisible.');
  for (const b of m.blocs) {
    if (b.type === 'image') {
      if (!b.url.startsWith('https://')) return non('Les images doivent être en https.');
      if (b.alt.trim().length < 2) return non('Chaque image a un texte alternatif.');
    }
    if (b.type === 'bouton' && b.url !== '{{lien}}' && !b.url.startsWith('https://'))
      return non('Lien de bouton invalide : {{lien}} ou une adresse https.');
  }
  if (!m.blocs.some((b) => b.type === 'bouton' && b.url === '{{lien}}'))
    return non(
      'Il faut un bouton vers la fiche de l’entreprise ({{lien}}) : reprise et suppression.',
    );
  return { ok: true };
}

const STYLE_DEPART = { accent: '#0a6650', bouton: '#0a6650' };

/**
 * Point de départ d'un email modifiable : le texte courant des emails de prospection, avec des
 * variables. Le bloc « projet ouvert » du code n'est pas repris : un email modifié ne parle jamais
 * d'un projet réel (il ne pourrait pas être vérifié).
 */
export const MODELES_DE_DEPART: Record<string, ModeleEmailEdite> = {
  'prospection-fiche': {
    sujet: 'La fiche de {{nom}} sur Portail Travaux',
    preheader: 'Vous pouvez la reprendre ou la faire supprimer.',
    style: STYLE_DEPART,
    blocs: [
      { type: 'titre', texte: '{{nom}} a une fiche sur Portail Travaux' },
      {
        type: 'paragraphe',
        texte:
          'Bonjour, Portail Travaux met en relation des particuliers qui ont un projet de travaux avec des artisans de leur secteur. Nous avons créé une fiche pour votre entreprise à partir des répertoires publics.',
      },
      {
        type: 'paragraphe',
        texte:
          'Elle n’affiche ni téléphone ni adresse. En la reprenant, vous choisissez ce qui s’affiche, vous ajoutez vos réalisations et vous recevez les demandes envoyées depuis votre fiche.',
      },
      { type: 'bouton', texte: 'Voir ma fiche', url: '{{lien}}' },
      { type: 'note', texte: 'Inscription gratuite, sans engagement.' },
    ],
  },
  'prospection-relance-1': {
    sujet: 'Votre fiche est toujours sans propriétaire',
    preheader: 'Trois minutes pour la reprendre, un clic pour la supprimer.',
    style: STYLE_DEPART,
    blocs: [
      { type: 'titre', texte: 'Votre fiche est toujours sans propriétaire' },
      {
        type: 'paragraphe',
        texte:
          'Bonjour, la fiche de {{nom}} ({{metier}} à {{ville}}) est en ligne sur Portail Travaux, mais personne de votre entreprise ne l’a encore reprise.',
      },
      {
        type: 'paragraphe',
        texte:
          'La reprendre prend trois minutes : votre numéro SIREN, votre zone d’intervention, vos métiers.',
      },
      { type: 'bouton', texte: 'Reprendre ma fiche', url: '{{lien}}' },
    ],
  },
  'prospection-relance-2': {
    sujet: 'Dernier message au sujet de votre fiche',
    preheader: 'Nous ne vous écrirons plus ensuite.',
    style: STYLE_DEPART,
    blocs: [
      { type: 'titre', texte: 'Dernier message de notre part' },
      {
        type: 'paragraphe',
        texte:
          'Bonjour, c’est notre dernier message au sujet de la fiche de {{nom}}. Nous ne vous écrirons plus ensuite.',
      },
      {
        type: 'paragraphe',
        texte:
          'Votre fiche reste en ligne, sans coordonnées. Vous pouvez la reprendre quand vous voulez, ou la faire supprimer depuis la page.',
      },
      { type: 'bouton', texte: 'Voir ma fiche', url: '{{lien}}' },
    ],
  },
};
