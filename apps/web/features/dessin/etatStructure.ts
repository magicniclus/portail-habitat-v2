import { poserAnnotation, poserPolygone } from './etatAnnotations';
import { supprimerMulti } from './etatSelection';
import { poserCoupe } from './etatFacades';
import {
  ajouterMur,
  hauteurVersLeHaut,
  MODELES_ESCALIER,
  mettreFondAEchelle,
  modifierEscalier,
  etirerOuverture,
  glisserOuverture,
  modifierOuverture,
  murSousLePoint,
  pieceRectangle,
  poserEscalier,
  placerEscalierContreMur,
  poserFond,
  poserOuvertureTiree,
  pointSurMur,
  reglerFond,
  retirerFond,
  supprimerAnnotation,
  supprimerEscalier,
  supprimerMur,
  supprimerObjet,
  supprimerOuverture,
  supprimerExterieur,
  supprimerParcelle,
  supprimerZone,
  toleranceEnMm,
  type Niveau,
  type Point,
} from '@ph/core/dessin';
import type { Resultat } from '@ph/core/resultat';
import { poserAmenagement } from './etatAmenagement';
import { poserPointEscalier } from './etatEscalier';
import { poserExterieur } from './etatExterieur';
import { poserToit } from './etatToiture';
import {
  contexteNavigateur as ctx,
  sceneDe,
  surNiveau,
  surScene,
  type Action,
  type EtatEditeur,
} from './etatBase';

/** Clic sur le plan selon l'outil : mur, pièce, porte ou fenêtre, escalier, mesure d'échelle. */
function poserPoint(e: EtatEditeur, point: Point): EtatEditeur {
  if (e.outil === 'selection') return e;
  const amenagement =
    poserAmenagement(e, point) ??
    poserToit(e, point) ??
    poserExterieur(e, point) ??
    poserCoupe(e, point) ??
    poserAnnotation(e, point) ??
    poserPolygone(e, point);
  if (amenagement) return amenagement;
  if (e.outil === 'ouverture') {
    // DES-14 : premier clic = un bord (et la charnière), second clic = l'autre bord ; le côté
    // du mur où l'on clique donne le sens de l'ouvrant. Deux clics au même endroit : taille type.
    if (!e.trace) {
      const cible = murSousLePoint(niveauCourant(e).murs, point, toleranceEnMm(16, e.zoom));
      if (!cible)
        return { ...e, erreur: 'Cliquez sur un mur pour y poser la porte ou la fenêtre.' };
      return { ...e, trace: pointSurMur(cible.mur, cible.distanceDepuisA), erreur: null };
    }
    const premier = e.trace;
    const suite = surNiveau({ ...e, trace: null }, (n) =>
      poserOuvertureTiree(n, e.typeOuverture, premier, point, ctx),
    );
    const posee = niveauCourant(suite).ouvertures.at(-1);
    return suite.erreur || !posee
      ? suite
      : { ...suite, selection: { genre: 'ouverture', id: posee.id } };
  }
  if (e.outil === 'escalier') {
    // Escalier tracé : départ, virages, arrivée ; sinon posé d'un clic à sa taille.
    const trace = poserPointEscalier(e, point);
    if (trace) return trace;
    const suite = surNiveau(e, (n) => {
      const r = poserEscalier(
        n,
        {
          type: MODELES_ESCALIER[e.modeleEscalier].type ?? e.typeEscalier,
          position: point,
          hauteurAMonter: hauteurVersLeHaut(sceneDe(e), e.niveauId),
        },
        ctx,
      );
      // Posé près d'un mur : il vient s'y caler (aimant), dans le même pas d'historique.
      const pose = r.ok ? r.data.escaliers.at(-1) : undefined;
      return r.ok && pose && e.aimant
        ? placerEscalierContreMur(r.data, pose.id, pose.position, toleranceEnMm(12, e.zoom))
        : r;
    });
    const pose = niveauCourant(suite).escaliers.at(-1);
    return suite.erreur || !pose
      ? suite
      : { ...suite, outil: 'selection', selection: { genre: 'escalier', id: pose.id } };
  }
  if (!e.trace) return { ...e, trace: point, selection: null };
  if (e.outil === 'echelle') return { ...e, trace: null, echelle: { a: e.trace, b: point } };
  if (e.outil === 'mur') {
    const suite = surNiveau(e, (n) =>
      ajouterMur(n, { a: e.trace!, b: point, type: e.typeMur }, ctx),
    );
    // Le tracé continue depuis le dernier point (DES-06) ; refusé : on reste au même endroit.
    return suite.erreur ? { ...suite, trace: e.trace } : { ...suite, trace: point };
  }
  // Pièce rectangulaire d'un geste (DES-12) : deux coins opposés, quatre murs.
  const suite = surNiveau(e, (n) => pieceRectangle(n, e.trace!, point, ctx));
  return suite.erreur ? suite : { ...suite, trace: null };
}

const niveauCourant = (e: EtatEditeur) =>
  sceneDe(e).niveaux.find((n) => n.id === e.niveauId) ?? sceneDe(e).niveaux[0]!;

function supprimerSelection(e: EtatEditeur, confirme: boolean): EtatEditeur {
  const multi = supprimerMulti(e, confirme);
  if (multi) return multi;
  const s = e.selection;
  if (!s || s.genre === 'piece') return e;
  // Mur porteur (DES-07) : jamais supprimé d'un geste, l'avertissement est confirmé d'abord.
  const mur = s.genre === 'mur' ? niveauCourant(e).murs.find((m) => m.id === s.id) : undefined;
  if (mur?.porteur && !confirme)
    return {
      ...e,
      erreur:
        'Mur porteur : il soutient la maison. Supprimez-le depuis ses propriétés, après confirmation, et demandez l’avis d’un professionnel.',
      proprietes: true,
    };
  if (s.genre === 'cote' || s.genre === 'texte')
    return {
      ...surNiveau(e, (n) => supprimerAnnotation(n, s.genre as 'cote', s.id)),
      selection: null,
    };
  if (s.genre === 'parcelle') return { ...surScene(e, supprimerParcelle), selection: null };
  // Un pignon fait partie du toit : il ne se supprime pas seul.
  if (s.genre === 'pignon') return e;
  if (
    s.genre === 'allee' ||
    s.genre === 'terrasse' ||
    s.genre === 'piscine' ||
    s.genre === 'cloture' ||
    s.genre === 'vegetal'
  )
    return {
      ...surNiveau(e, (n) => supprimerExterieur(n, s.genre as 'terrasse', s.id)),
      selection: null,
    };
  const commandes: Record<
    Exclude<
      typeof s.genre,
      'piece' | 'terrasse' | 'piscine' | 'cloture' | 'vegetal' | 'cote' | 'texte'
    >,
    (n: Niveau) => Resultat<Niveau>
  > = {
    mur: (n) => supprimerMur(n, s.id, ctx),
    ouverture: (n) => supprimerOuverture(n, s.id),
    escalier: (n) => supprimerEscalier(n, s.id),
    objet: (n) => supprimerObjet(n, s.id),
    zone: (n) => supprimerZone(n, s.id),
  };
  const commande = commandes[s.genre];
  return { ...surNiveau(e, commande), selection: null };
}

/** Actions de structure (lot 15e) ; `null` si l'action n'en fait pas partie. */
export function reduireStructure(e: EtatEditeur, a: Action): EtatEditeur | null {
  switch (a.type) {
    case 'poserPoint':
      return poserPoint(e, a.point);
    case 'supprimerSelection':
      return supprimerSelection(e, a.confirme === true);
    case 'modifierOuverture':
      return surNiveau(e, (n) => modifierOuverture(n, a.id, a.modif));
    case 'glisserOuverture': {
      // Pendant le glisser, une position refusée (chevauchement) est simplement ignorée.
      const suite = surNiveau(
        e,
        (n) =>
          a.bord ? etirerOuverture(n, a.id, a.bord, a.vers) : glisserOuverture(n, a.id, a.vers),
        a.geste ?? null,
      );
      return suite.erreur ? e : suite;
    }
    case 'modifierEscalier':
      return surNiveau(e, (n) => modifierEscalier(n, a.id, a.modif));
    case 'poserFond':
      return surScene(e, (s) => ({
        ok: true,
        data: poserFond(s, { storagePath: a.storagePath, niveauId: e.niveauId }),
      }));
    case 'reglerFond':
      return surScene(
        e,
        (s) => ({ ok: true, data: reglerFond(s, { opacite: a.opacite }) }),
        'opacite-fond',
      );
    case 'retirerFond':
      return surScene(e, (s) => ({ ok: true, data: retirerFond(s) }));
    case 'mettreAEchelle': {
      if (!e.echelle) return e;
      const { a: p1, b: p2 } = e.echelle;
      const suite = surScene(e, (s) => mettreFondAEchelle(s, p1, p2, a.distance));
      return suite.erreur ? suite : { ...suite, echelle: null, outil: 'selection' };
    }
    default:
      return null;
  }
}
