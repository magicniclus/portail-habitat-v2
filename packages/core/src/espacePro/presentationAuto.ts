/**
 * Présentation pré-remplie à la création de la fiche (D105, 21/12/2026) : seulement des faits connus
 * (nom, métiers, ville, rayon, année de création, RGE de la liste ADEME), jamais de promesse ni de
 * chiffre inventé. L'artisan la valide telle quelle ou la réécrit (assistant IA dans Ma fiche).
 */
export function presentationAutomatique(
  d: {
    nom: string;
    /** Noms des métiers, métier principal d'abord. */
    metiers: string[];
    ville: string;
    rayonKm: number;
    anneeCreation?: number;
    rge?: boolean;
  },
  anneeCourante: number,
): { pitch: string; description: string } {
  const noms = [...new Set(d.metiers.map((m) => m.trim().toLowerCase()).filter(Boolean))];
  const liste = enumerer(noms);
  const majuscule = liste.charAt(0).toUpperCase() + liste.slice(1);
  const pitch = couper(`${majuscule} à ${d.ville} et jusqu’à ${d.rayonKm} km`, 280);
  const depuis =
    d.anneeCreation && d.anneeCreation < anneeCourante ? ` depuis ${d.anneeCreation}` : '';
  const phrases = [
    `${d.nom} est une entreprise ${noms.length > 1 ? 'de travaux' : 'du bâtiment'} installée à ${d.ville}${depuis}.`,
    `Métiers : ${liste}.`,
    `Nous intervenons chez les particuliers à ${d.ville} et dans un rayon de ${d.rayonKm} km autour de ${d.ville}.`,
    ...(d.rge ? ['Entreprise reconnue RGE (liste officielle de l’ADEME).'] : []),
    'Décrivez-nous votre projet : nous vous répondons avec un devis détaillé.',
  ];
  return { pitch, description: couper(phrases.join(' '), 3000) };
}

const enumerer = (l: string[]) =>
  l.length <= 1 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}`;

const couper = (t: string, max: number) =>
  t.length <= max ? t : `${t.slice(0, max - 1).replace(/[\s,]+\S*$/, '')}…`;
