import 'server-only';
import { distanceKm } from '@ph/core/matching';
import {
  conseilsFicheProjets,
  etatPropositionArtisan,
  type VuePubliqueProjet,
} from '@ph/core/projets';
import { chemins } from '@ph/firebase/chemins';
import { lireDevisListe } from '@ph/firebase/devis';
import {
  compterRealisations,
  lireClientPourArtisanRetenu,
  lirePropositionsArtisan,
  type PropositionArtisan,
} from '@ph/firebase/projets';
import { dbProjets, projetPublie, projetsPublies, vuePublique } from './projets';

/** Espace pro › Projets à chiffrer (D95) : lectures de la liste et de l'écran de proposition. */

type Zone = { centre: { latitude: number; longitude: number }; rayonKm: number };

async function lireFiche(artisanId: string) {
  const db = dbProjets();
  const [a, photos] = await Promise.all([
    db.doc(chemins.artisan(artisanId)).get(),
    compterRealisations(db, artisanId),
  ]);
  return {
    metiers: (a.get('metiers') as string[] | undefined) ?? [],
    zone: a.get('zoneIntervention') as Zone | undefined,
    logoUrl: a.get('logoUrl') as string | undefined,
    nom: (a.get('nomCommercial') as string | undefined) ?? 'Votre entreprise',
    conseils: conseilsFicheProjets({
      description: (a.get('description') as string | undefined) ?? '',
      logo: Boolean(a.get('logoUrl')),
      banniere: ((a.get('bannieres') as string[] | undefined) ?? []).length > 0,
      nbPhotos: photos,
      nbAvis: (a.get('nbAvis') as number | undefined) ?? 0,
    }),
  };
}

export interface PropositionAffichee extends PropositionArtisan {
  etat: ReturnType<typeof etatPropositionArtisan>;
}

/** Ses propositions (avec l'état affiché, « non retenue » à J+7) et les projets ouverts. */
export async function lireEspaceProjets(artisanId: string, maintenant: number) {
  const [fiche, propositions, { docs }] = await Promise.all([
    lireFiche(artisanId),
    lirePropositionsArtisan(dbProjets(), artisanId),
    projetsPublies(),
  ]);
  const dejaProposes = new Set(propositions.map((p) => p.numero));
  // Ses propres projets confiés n'y figurent pas : il ne peut pas y répondre.
  const ouverts = docs.filter(
    (p) => p.statut === 'ouvert' && !dejaProposes.has(p.numero) && p.deposePar !== artisanId,
  );
  const dansSecteur = (p: (typeof docs)[number]) =>
    (fiche.metiers.includes(p.metier) ||
      p.metiersSecondaires.some((m) => fiche.metiers.includes(m))) &&
    (!fiche.zone || distanceKm(fiche.zone.centre, p.geo) <= fiche.zone.rayonKm * 1.2);
  const secteur: VuePubliqueProjet[] = [];
  const autres: VuePubliqueProjet[] = [];
  for (const p of ouverts) (dansSecteur(p) ? secteur : autres).push(vuePublique(p, maintenant));
  return {
    fiche,
    propositions: propositions.map((p): PropositionAffichee => ({
      ...p,
      etat: etatPropositionArtisan(p, maintenant),
    })),
    secteur,
    autres,
  };
}

/** Écran de proposition d'un projet : le projet, sa proposition, ses devis, le client s'il est retenu. */
export async function lireProjetPourProposer(
  artisanId: string,
  numero: number,
  maintenant: number,
) {
  const projet = await projetPublie(numero);
  if (!projet) return null;
  const [fiche, propositions, devis] = await Promise.all([
    lireFiche(artisanId),
    lirePropositionsArtisan(dbProjets(), artisanId),
    lireDevisListe(dbProjets(), artisanId),
  ]);
  const prop = propositions.find((p) => p.numero === numero) ?? null;
  const client =
    prop?.statut === 'retenue'
      ? await lireClientPourArtisanRetenu(dbProjets(), projet.doc.id, artisanId)
      : null;
  return {
    projet: projet.vue,
    fiche,
    proposition: prop ? { ...prop, etat: etatPropositionArtisan(prop, maintenant) } : null,
    client,
    devis: devis
      .filter((d) => d.htCentimes > 0)
      .map((d) => ({
        id: d.id,
        libelle: `${d.numero || 'Brouillon'} · ${d.objet || d.client}`,
        htCentimes: d.htCentimes,
      })),
  };
}
