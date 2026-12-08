import { definition, type NomModele } from '@ph/core/notifications';
import { render } from '@react-email/render';
import { createElement } from 'react';
import type { Theme } from '@ph/ui/tokens';
import { charteEmail } from './chartes';
import type { Modele } from './modele';
import { modelesBlog } from './modeles/blog';
import { modelesConversion } from './modeles/conversion';
import { modelesConversionPremium } from './modeles/conversionPremium';
import { modelesDevis } from './modeles/devis';
import { modelesEquipes } from './modeles/equipes';
import { modelesFacturation } from './modeles/facturation';
import { modelesOnboarding } from './modeles/onboarding';
import { modelesProspection, origineProspection } from './modeles/prospection';
import { remplirVariables, type BlocEdite, type ModeleEmailEdite } from '@ph/core/prospection';
import type { Bloc } from './blocs';
import { modelesParticuliers } from './modeles/particuliers';
import { modelesSecurite } from './modeles/securite';
import { modelesProjets } from './modeles/projets';
import { modelesSites } from './modeles/sites';
import { nomsSquelettes, squelette } from './modeles/squelettes';
import { Email, type PiedEmail } from './rendu/Email';

const REDIGES: Record<string, Modele<never>> = {
  ...modelesSecurite,
  ...modelesOnboarding,
  ...modelesEquipes,
  ...modelesParticuliers,
  ...modelesFacturation,
  ...modelesConversion,
  ...modelesProspection,
  ...modelesConversionPremium,
  ...modelesSites,
  ...modelesBlog,
  ...modelesDevis,
  ...modelesProjets,
} as unknown as Record<string, Modele<never>>;

/** Tous les modèles du catalogue : rédigés, ou squelettes en attendant leur lot. */
export const MODELES_EMAIL: Record<NomModele, Modele<never>> = Object.fromEntries([
  ...Object.entries(REDIGES),
  ...nomsSquelettes(Object.keys(REDIGES)).map((n) => [n, squelette(n) as unknown as Modele<never>]),
]) as Record<NomModele, Modele<never>>;

/** Bloc édité dans l'admin → bloc du rendu, variables remplies (jamais de HTML saisi). */
function blocDepuisEdite(b: BlocEdite, v: Record<string, string>): Bloc {
  const t = (s: string) => remplirVariables(s, v);
  switch (b.type) {
    case 'titre':
      return { type: 'titre', texte: t(b.texte) };
    case 'sousTitre':
      return { type: 'titre', texte: t(b.texte), niveau: 2 };
    case 'paragraphe':
      return { type: 'paragraphe', texte: t(b.texte) };
    case 'bouton':
      return { type: 'bouton', texte: t(b.texte), url: t(b.url) };
    case 'image':
      return { type: 'image', url: b.url, alt: t(b.alt) };
    case 'alerte':
      return { type: 'alerte', texte: t(b.texte), ton: b.ton };
    case 'note':
      return { type: 'note', texte: t(b.texte) };
    case 'separateur':
      return { type: 'separateur' };
  }
}

export interface ContexteRendu {
  /** Version de l'email modifiée dans l'admin (prospection) : remplace le texte et les couleurs du code. */
  surcharge?: ModeleEmailEdite;
  /** Objet à utiliser quand l'email modifié a un objet B (test A/B). */
  variante?: 'A' | 'B';
  /** Espace de la personne, pour les modèles communs (sécurité). */
  espace?: Theme;
  pied: PiedEmail;
}

export interface EmailRendu {
  sujet: string;
  preheader: string;
  html: string;
  texte: string;
  sms?: string;
}

/** Rend un email (HTML et version texte générée) à partir de son modèle et de ses données. */
export async function rendreEmail(
  nom: NomModele,
  donnees: Record<string, unknown>,
  ctx: ContexteRendu,
): Promise<EmailRendu> {
  const m = MODELES_EMAIL[nom] as unknown as Modele<Record<string, unknown>>;
  const def = definition(nom);
  // Essai envoyé à l'équipe : le contenu édité voyage dans les données, jamais envoyé à une entreprise.
  const essai = nom === 'prospection-essai';
  const sur = essai
    ? (donnees.contenu as ModeleEmailEdite | undefined)
    : def.categorie === 'prospection'
      ? ctx.surcharge
      : undefined;
  const valeurs = Object.fromEntries(
    ['nom', 'metier', 'ville', 'lien'].map((k) => [k, String(donnees[k] ?? '')]),
  );
  const charte = charteEmail(def.charte, ctx.espace);
  const element = createElement(Email, {
    preheader: sur ? remplirVariables(sur.preheader, valeurs) : m.preheader(donnees),
    blocs: sur
      ? [
          ...sur.blocs.map((b) => blocDepuisEdite(b, valeurs)),
          // Mention légale d'origine de l'adresse : non modifiable.
          origineProspection(donnees as never),
        ]
      : m.blocs(donnees),
    charte: sur
      ? { ...charte, accent: sur.style.accent, action: sur.style.bouton, fonce: sur.style.accent }
      : charte,
    categorie: def.categorie,
    pied: ctx.pied,
  });
  const [html, texte] = await Promise.all([render(element), render(element, { plainText: true })]);
  return {
    sujet: sur
      ? `${essai ? '[Essai] ' : ''}${remplirVariables(ctx.variante === 'B' && sur.sujetB ? sur.sujetB : sur.sujet, valeurs)}`
      : donnees.variante === 'B' && m.sujetB
        ? m.sujetB(donnees)
        : m.sujet(donnees),
    preheader: sur ? remplirVariables(sur.preheader, valeurs) : m.preheader(donnees),
    html,
    texte,
    ...(m.sms ? { sms: m.sms(donnees) } : {}),
  };
}

export type { Bloc } from './blocs';
export type { Modele } from './modele';
export type { PiedEmail } from './rendu/Email';
