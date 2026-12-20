import 'server-only';
import {
  cheminProjet,
  departementDe,
  vuePubliqueProjet,
  type VuePubliqueProjet,
} from '@ph/core/projets';
import { appAdmin, bucketFichiers } from '@ph/firebase/admin';
import {
  cloturerSiEchus,
  lireProjetPublie,
  lireProjetsPublies,
  type ProjetDoc,
} from '@ph/firebase/projets';
import { getFirestore } from 'firebase-admin/firestore';
import { nomMetier } from '@/features/pro/metiers';
import { flagActif } from './flags';
import { chercherCommunes } from './lieux';

/** Projets : lectures et services partagés par l'admin, la landing et l'espace. */

export const dbProjets = () => getFirestore(appAdmin());
export const servicesProjets = () => ({ db: dbProjets(), horloge: Date.now });
export const bucketProjets = () => bucketFichiers();

export const vuePublique = (p: ProjetDoc, maintenant = Date.now()): VuePubliqueProjet =>
  vuePubliqueProjet(p, { nomMetier, maintenant });

/**
 * Clôture immédiate des projets lus dont l'échéance est passée (la tâche planifiée le fait aussi
 * toutes les heures) ; un échec n'empêche jamais l'affichage, la vue publique les ferme déjà.
 */
export async function clotureEchus(docs: ProjetDoc[]): Promise<void> {
  await cloturerSiEchus(servicesProjets(), docs).catch(() => undefined);
}

// Lecture des projets publiés gardée 60 s par instance (jusqu'à 300 documents par visite sinon :
// lectures Firestore et temps de fonction facturés, 20/12/2026). Désactivée sur les émulateurs :
// les tests voient toujours l'état écrit juste avant.
const GARDE_MS = 60_000;
let enMemoire: { le: number; docs: Promise<ProjetDoc[]> } | null = null;
function projetsEnMemoire(): Promise<ProjetDoc[]> {
  if (process.env.FIRESTORE_EMULATOR_HOST) return lireProjetsPublies(dbProjets());
  if (!enMemoire || Date.now() - enMemoire.le > GARDE_MS) {
    const docs = lireProjetsPublies(dbProjets());
    enMemoire = { le: Date.now(), docs };
    // Une lecture en échec n'est pas gardée.
    docs.catch(() => {
      enMemoire = null;
    });
  }
  return enMemoire.docs;
}

/** Projets publiés, vue publique : ouverts d'abord (les plus récents), puis clôturés. */
export async function projetsPublies(): Promise<{ docs: ProjetDoc[]; vues: VuePubliqueProjet[] }> {
  const docs = await projetsEnMemoire();
  await clotureEchus(docs);
  const tries = [...docs].sort(
    (a, b) => Number(b.statut === 'ouvert') - Number(a.statut === 'ouvert') || b.numero - a.numero,
  );
  const maintenant = Date.now();
  return { docs: tries, vues: tries.map((p) => vuePublique(p, maintenant)) };
}

export async function projetPublie(numero: number) {
  if (!Number.isSafeInteger(numero) || numero < 1750) return null;
  const p = await lireProjetPublie(dbProjets(), numero);
  if (p) await clotureEchus([p]);
  return p ? { doc: p, vue: vuePublique(p) } : null;
}

/** Landing et projets ouverts pour le plan du site (vide tant que le canal est fermé). */
export async function projetsOuvertsSitemap(): Promise<string[]> {
  if (!(await flagActif('projetsGratuits'))) return [];
  const { docs } = await projetsPublies().catch(() => ({ docs: [] as ProjetDoc[] }));
  // Pages département : une par département ayant au moins un projet publié.
  const departements = [...new Set(docs.map((p) => departementDe(p.codePostal)))].sort();
  return [
    '/pro/projets',
    ...departements.map((d) => `/pro/projets/departement/${d}`),
    ...docs.filter((p) => p.statut === 'ouvert').map((p) => cheminProjet(p.numero)),
  ];
}

const sansAccents = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '');

/** Centre de la commune saisie (code postal, puis nom) : jamais une position venue du navigateur. */
/** Commune principale d'un code postal (la plus peuplée) : import de lignes sans ville. */
export async function communeDe(codePostal: string) {
  const [c] = await chercherCommunes(codePostal);
  return c ? { ville: c.nom, centre: c.centre } : null;
}

export async function centreCommune(codePostal: string, ville: string) {
  const communes = await chercherCommunes(codePostal);
  const c = communes.find((x) => sansAccents(x.nom) === sansAccents(ville)) ?? communes[0];
  return c?.centre ?? null;
}
