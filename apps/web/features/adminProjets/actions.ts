'use server';

import { ErreurMetier } from '@ph/core/erreurs';
import type { Resultat } from '@ph/core/resultat';
import {
  analyserImportProjets,
  budgetImport,
  descriptionImport,
  jourDePublication,
  pointsClesImport,
  recalculerImport,
} from '@ph/core/projets';
import {
  entreeDateProjets,
  entreeEnvoiClientProjet,
  entreeGesteCandidature,
  entreeModererCandidature,
  entreeImportProjets,
  entreeProlongerProjets,
  entreeRecalculerProjets,
  entreePublierProjets,
  entreeSupprimerProjets,
  entreeSaisieProjet,
  entreeStatutProjet,
} from '@ph/core/schemas';
import type { z } from '@ph/core/zod';
import {
  changerStatutProjet,
  daterProjets,
  enregistrerProjet,
  gererCandidatureEquipe,
  marquerEnvoiClient,
  modererMessageCandidature,
  prolongerProjets,
  recalculerProjets,
  supprimerProjets,
} from '@ph/firebase/projets';
import { revalidatePath } from 'next/cache';
import { actionAdmin } from '@/server/actionAdmin';
import { annoncerNouveauProjet } from '@/server/notificationsProjets';
import { bucketProjets, centreCommune, communeDe, servicesProjets } from '@/server/projets';

/** Projets, back-office : chaque écriture est auditée dans sa transaction. */

const enregistrer = actionAdmin(
  { schema: entreeSaisieProjet, nom: 'adminEnregistrerProjet', permission: 'projets.gerer' },
  async (e, ctx) => {
    const centre = await centreCommune(e.codePostal, e.ville);
    if (!centre)
      throw new ErreurMetier('ENTREE_INVALIDE', 'Commune introuvable pour ce code postal.');
    return enregistrerProjet(servicesProjets(), { acteurUid: ctx.uid!, saisie: e, centre });
  },
);

const statut = actionAdmin(
  { schema: entreeStatutProjet, nom: 'adminStatutProjet', permission: 'projets.gerer' },
  async (e, ctx) => {
    const r = await changerStatutProjet(servicesProjets(), { acteurUid: ctx.uid!, ...e });
    // Première publication : les artisans du métier et du secteur sont prévenus.
    if (r.premierePublication) await annoncerNouveauProjet(e.projetId);
    return null;
  },
);

const dateValide = (jour: string, maintenant: number) => {
  const ms = jourDePublication(jour, maintenant);
  if (ms === null)
    throw new ErreurMetier(
      'ENTREE_INVALIDE',
      'Choisissez aujourd’hui ou une date passée (un an au plus).',
    );
  return ms;
};

/**
 * Import de lignes collées : un brouillon par ligne valide, dans l'ordre (numéros qui se suivent).
 * Le texte est analysé à nouveau ici : l'aperçu du navigateur n'est qu'indicatif.
 */
const importer = actionAdmin(
  { schema: entreeImportProjets, nom: 'adminImporterProjets', permission: 'projets.gerer' },
  async (e, ctx) => {
    const svc = servicesProjets();
    const datePrevueMs = dateValide(e.date, svc.horloge());
    const lignes = analyserImportProjets(e.texte).filter((l) => !l.erreurs.length);
    if (!lignes.length) throw new ErreurMetier('ENTREE_INVALIDE', 'Aucune ligne importable.');
    const communes = await Promise.all(lignes.map((l) => communeDe(l.codePostal)));
    const crees: number[] = [];
    const ignorees: number[] = [];
    for (const [i, l] of lignes.entries()) {
      const c = communes[i];
      if (!c) {
        ignorees.push(l.ligne);
        continue;
      }
      const budget = budgetImport(l);
      const r = await enregistrerProjet(svc, {
        acteurUid: ctx.uid!,
        centre: c.centre,
        datePrevueMs,
        saisie: {
          origine: 'equipe',
          titre: l.titre,
          description: descriptionImport(l, c.ville),
          metier: l.metier,
          metiersSecondaires: l.metiersSecondaires,
          pointsCles: pointsClesImport(l),
          ville: c.ville,
          codePostal: l.codePostal,
          delai: 'a_definir',
          // Fourchette tirée de la grille du simulateur, en euros entiers (saisie de l'équipe).
          ...(budget
            ? {
                budgetMinEuros: budget.minCentimes / 100,
                budgetMaxEuros: budget.maxCentimes / 100,
              }
            : {}),
          ...(l.surfaceM2 ? { surfaceM2: l.surfaceM2 } : {}),
          client: {
            nom: l.nom,
            ...(l.email ? { email: l.email } : {}),
            ...(l.telephone ? { telephone: l.telephone } : {}),
          },
        },
      });
      crees.push(r.numero);
    }
    return { crees, ignorees };
  },
);

const dater = actionAdmin(
  { schema: entreeDateProjets, nom: 'adminDaterProjets', permission: 'projets.gerer' },
  async (e, ctx) => {
    const svc = servicesProjets();
    return daterProjets(svc, {
      acteurUid: ctx.uid!,
      projetIds: e.projetIds,
      dateMs: dateValide(e.date, svc.horloge()),
    });
  },
);

/** Publication groupée : un brouillon à la fois (transaction et annonce aux artisans chacun). */
const publier = actionAdmin(
  { schema: entreePublierProjets, nom: 'adminPublierProjets', permission: 'projets.gerer' },
  async (e, ctx) => {
    let n = 0;
    for (const projetId of new Set(e.projetIds)) {
      const r = await changerStatutProjet(servicesProjets(), {
        acteurUid: ctx.uid!,
        projetId,
        statut: 'ouvert',
      });
      if (r.premierePublication) await annoncerNouveauProjet(projetId);
      n += 1;
    }
    return n;
  },
);

const supprimer = actionAdmin(
  { schema: entreeSupprimerProjets, nom: 'adminSupprimerProjets', permission: 'projets.gerer' },
  async (e, ctx) => {
    const r = await supprimerProjets(servicesProjets(), { acteurUid: ctx.uid!, ...e });
    // PDF des réponses : effacés après la transaction ; un échec ne bloque pas la suppression.
    await Promise.allSettled(
      r.fichiers.map((f) => bucketProjets().file(f).delete({ ignoreNotFound: true })),
    );
    return r.supprimes;
  },
);

const prolonger = actionAdmin(
  { schema: entreeProlongerProjets, nom: 'adminProlongerProjets', permission: 'projets.gerer' },
  async (e, ctx) => prolongerProjets(servicesProjets(), { acteurUid: ctx.uid!, ...e }),
);

const recalculer = actionAdmin(
  { schema: entreeRecalculerProjets, nom: 'adminRecalculerProjets', permission: 'projets.gerer' },
  async (e, ctx) =>
    recalculerProjets(servicesProjets(), {
      acteurUid: ctx.uid!,
      projetIds: e.projetIds,
      calculer: recalculerImport,
    }),
);

const geste = actionAdmin(
  { schema: entreeGesteCandidature, nom: 'adminGererCandidature', permission: 'projets.gerer' },
  async (e, ctx) => {
    await gererCandidatureEquipe(servicesProjets(), { acteurUid: ctx.uid!, ...e });
    return null;
  },
);

const moderer = actionAdmin(
  { schema: entreeModererCandidature, nom: 'adminModererCandidature', permission: 'projets.gerer' },
  async (e, ctx) => {
    await modererMessageCandidature(servicesProjets(), { acteurUid: ctx.uid!, ...e });
    return null;
  },
);

const envoiClient = actionAdmin(
  { schema: entreeEnvoiClientProjet, nom: 'adminEnvoiClientProjet', permission: 'projets.gerer' },
  async (e, ctx) => {
    await marquerEnvoiClient(servicesProjets(), { acteurUid: ctx.uid!, ...e });
    return null;
  },
);

const fin = <T>(r: Resultat<T>) => {
  revalidatePath('/admin/projets');
  revalidatePath('/pro/projets');
  revalidatePath('/pro/projets-a-chiffrer');
  return r;
};

export async function enregistrerProjetAdmin(e: z.input<typeof entreeSaisieProjet>) {
  return fin(await enregistrer(e));
}
export async function statutProjetAdmin(e: z.input<typeof entreeStatutProjet>) {
  return fin(await statut(e));
}
export async function importerProjetsAdmin(e: z.input<typeof entreeImportProjets>) {
  return fin(await importer(e));
}
export async function daterProjetsAdmin(e: z.input<typeof entreeDateProjets>) {
  return fin(await dater(e));
}
export async function publierProjetsAdmin(e: z.input<typeof entreePublierProjets>) {
  return fin(await publier(e));
}
export async function supprimerProjetsAdmin(e: z.input<typeof entreeSupprimerProjets>) {
  return fin(await supprimer(e));
}
export async function prolongerProjetsAdmin(e: z.input<typeof entreeProlongerProjets>) {
  return fin(await prolonger(e));
}
export async function recalculerProjetsAdmin(e: z.input<typeof entreeRecalculerProjets>) {
  return fin(await recalculer(e));
}
export async function gesteCandidatureAdmin(e: z.input<typeof entreeGesteCandidature>) {
  return fin(await geste(e));
}
export async function modererCandidatureAdmin(e: z.input<typeof entreeModererCandidature>) {
  return fin(await moderer(e));
}
export async function envoiClientProjetAdmin(e: z.input<typeof entreeEnvoiClientProjet>) {
  return fin(await envoiClient(e));
}
