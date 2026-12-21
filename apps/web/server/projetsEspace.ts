import 'server-only';
import { distanceKm } from '@ph/core/matching';
import { lotsPourArtisan, type VuePubliqueProjet } from '@ph/core/projets';
import { chemins } from '@ph/firebase/chemins';
import { compterRealisations, lireCandidaturesArtisan } from '@ph/firebase/projets';
import { nomMetier } from '@/features/pro/metiers';
import { dbProjets, projetPublie, projetsPublies, vuePublique } from './projets';

/**
 * Espace pro › Projets près de chez moi (10/12/2026) : projets ouverts de son secteur, aperçu de sa
 * fiche telle que le client la verra, ses candidatures et le dernier mot écrit (pré-rempli).
 */

type Zone = { centre: { latitude: number; longitude: number }; rayonKm: number };

export interface ApercuFiche {
  nom: string;
  metier: string;
  ville: string;
  noteMoyenne: number;
  nbAvis: number;
  nbPhotos: number;
  logoUrl?: string;
  /** SIREN reconnu et vérification faite (décennale) : badge « Entreprise vérifiée ». */
  verifiee: boolean;
  metiers: string[];
  zone?: Zone;
  /** Fiche complète telle que le client la verra (écran « Voici votre fiche », D105). */
  pitch: string;
  description: string;
  nomsMetiers: string[];
  rge: boolean;
  enLigne: boolean;
  /** Vérification attendue avant cette date (ms), sinon fiche masquée (D105). */
  limiteVerification?: number;
  masquee: boolean;
}

async function lireFiche(artisanId: string): Promise<ApercuFiche> {
  const db = dbProjets();
  const [a, photos] = await Promise.all([
    db.doc(chemins.artisan(artisanId)).get(),
    compterRealisations(db, artisanId),
  ]);
  const metiers = (a.get('metiers') as string[] | undefined) ?? [];
  const principal = (a.get('metierPrincipal') as string | undefined) ?? metiers[0] ?? '';
  const zone = a.get('zoneIntervention') as Zone | undefined;
  const logoUrl = a.get('logoUrl') as string | undefined;
  const limite = a.get('verification.limiteLe') as { toMillis(): number } | undefined;
  const ordre = [principal, ...metiers.filter((m) => m !== principal)].filter(Boolean);
  return {
    pitch: (a.get('pitch') as string | undefined) ?? '',
    description: (a.get('description') as string | undefined) ?? '',
    nomsMetiers: ordre.map((m) => nomMetier(m) ?? m),
    rge: a.get('rge.verifie') === true,
    enLigne: a.get('enLigne') === true,
    ...(limite ? { limiteVerification: limite.toMillis() } : {}),
    masquee: a.get('masqueeVerification') !== undefined,
    nom: (a.get('nomCommercial') as string | undefined) ?? 'Votre entreprise',
    metier: nomMetier(principal) ?? principal,
    ville: (a.get('adresseSiege.ville') as string | undefined) ?? '',
    noteMoyenne: (a.get('noteMoyenne') as number | undefined) ?? 0,
    nbAvis: (a.get('nbAvis') as number | undefined) ?? 0,
    nbPhotos: photos,
    ...(logoUrl ? { logoUrl } : {}),
    verifiee: Boolean(a.get('sirenReconnu')) && a.get('verification.statut') === 'verifie',
    metiers,
    ...(zone ? { zone } : {}),
  };
}

const dansSecteur = (
  f: ApercuFiche,
  p: { metier: string; metiersSecondaires: readonly string[]; geo: Zone['centre'] },
) =>
  lotsPourArtisan(p, f.metiers).length > 0 &&
  (!f.zone || distanceKm(f.zone.centre, p.geo) <= f.zone.rayonKm * 1.2);

/** Liste de l'espace : projets ouverts du secteur, puis les autres ; ses candidatures. */
export async function lireEspaceProjets(artisanId: string, maintenant: number) {
  const [fiche, candidatures, { docs }] = await Promise.all([
    lireFiche(artisanId),
    lireCandidaturesArtisan(dbProjets(), artisanId),
    projetsPublies(),
  ]);
  const presentes = new Set(
    candidatures.filter((c) => c.statut !== 'retiree').map((c) => c.projet.numero),
  );
  const ouverts = docs.filter((p) => p.statut === 'ouvert');
  const secteur: VuePubliqueProjet[] = [];
  const autres: VuePubliqueProjet[] = [];
  for (const p of ouverts) {
    const v = vuePublique(p, maintenant);
    if (!v.ouvert && !presentes.has(p.numero)) continue;
    (dansSecteur(fiche, p) ? secteur : autres).push(v);
  }
  return {
    fiche,
    presentes,
    secteur,
    autres,
    candidatures: candidatures.map((c) => ({ ...c, vue: vuePublique(c.projet, maintenant) })),
  };
}

/** Écran de candidature d'un projet : le projet, ses lots possibles, sa candidature, sa fiche. */
export async function lireProjetPourCandidater(
  artisanId: string,
  numero: number,
  maintenant: number,
) {
  const projet = await projetPublie(numero);
  if (!projet) return null;
  const [fiche, candidatures, { docs }] = await Promise.all([
    lireFiche(artisanId),
    lireCandidaturesArtisan(dbProjets(), artisanId),
    projetsPublies(),
  ]);
  const candidature = candidatures.find(
    (c) => c.projet.numero === numero && c.statut !== 'retiree',
  );
  const v = projet.vue;
  // Trois autres projets ouverts du même métier, dans le même département d'abord.
  const autres = docs
    .map((p) => vuePublique(p, maintenant))
    .filter(
      (p) => p.ouvert && p.numero !== numero && p.metiersIds.some((m) => fiche.metiers.includes(m)),
    )
    .sort(
      (a, b) =>
        Number(b.departement === v.departement) - Number(a.departement === v.departement) ||
        (b.publieMs ?? 0) - (a.publieMs ?? 0),
    )
    .slice(0, 3);
  // Aperçu seulement : la zone (point géographique de la base) ne part jamais vers le navigateur.
  const { metiers: _m, zone: _z, ...apercu } = fiche;
  return {
    projet: v,
    fiche: apercu,
    lots: v.lots.filter((l) => fiche.metiers.includes(l.id)),
    candidature: candidature ?? null,
    dernierMessage: candidatures.find((c) => c.message)?.message ?? '',
    autres,
  };
}
