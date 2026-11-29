import 'server-only';
import { formatEuros } from '@ph/core/format';
import { cheminProjet } from '@ph/core/projets';
import { chemins } from '@ph/firebase/chemins';
import { notifier, servicesNotifications } from '@ph/firebase/notifications';
import { entreprisesPourProjet, versProjet } from '@ph/firebase/projets';
import { dbProjets, vuePublique } from './projets';

/**
 * Emails des projets à chiffrer (D95, PROJETS §5), tous par `notifier()` (préférences,
 * idempotence : un même projet n'est jamais annoncé deux fois à la même personne).
 */

const ESPACE = '/pro/projets-a-chiffrer';

/** Première publication : chaque entreprise du métier et du secteur est prévenue. */
export async function annoncerNouveauProjet(projetId: string): Promise<void> {
  const db = dbProjets();
  const d = await db.doc(chemins.projet(projetId)).get();
  if (!d.exists) return;
  const p = versProjet(d);
  const v = vuePublique(p);
  for (const e of await entreprisesPourProjet(db, p))
    await notifier(servicesNotifications(db), {
      modele: 'projet-nouveau-secteur',
      destinataire: { uid: e.proprietaireUid, artisanId: e.artisanId },
      refObjet: chemins.projet(projetId),
      donnees: {
        numero: p.numero,
        titre: p.titre,
        metier: v.metier,
        lieu: v.lieu,
        budget: v.budget,
        delai: v.delai,
        lien: cheminProjet(p.numero),
        resumeInApp: `Projet n°${p.numero} · ${v.metier} · ${v.lieu}`,
        lienInApp: cheminProjet(p.numero),
      },
      titreInApp: 'Nouveau projet à chiffrer dans votre secteur',
    });
}

async function proprietaire(artisanId: string) {
  const a = await dbProjets().doc(chemins.artisan(artisanId)).get();
  return a.get('proprietaireUid') as string | undefined;
}

/** Accusé d'envoi d'une proposition (une fois par projet et par entreprise). */
export async function accuserProposition(e: {
  artisanId: string;
  numero: number;
  titre: string;
  projetId: string;
  montantHtCentimes: number;
}): Promise<void> {
  const uid = await proprietaire(e.artisanId);
  if (!uid) return;
  await notifier(servicesNotifications(dbProjets()), {
    modele: 'projet-proposition-recue',
    destinataire: { uid, artisanId: e.artisanId },
    refObjet: chemins.proposition(e.projetId, e.artisanId),
    donnees: {
      numero: e.numero,
      titre: e.titre,
      montant: formatEuros(e.montantHtCentimes),
      lien: ESPACE,
    },
  });
}

/** Décision de l'équipe : seule « retenue » prévient l'artisan tout de suite (J+7 sinon). */
export async function annoncerDecision(
  projetId: string,
  artisanId: string,
  decision: 'transmise' | 'retenue' | 'non_retenue',
): Promise<void> {
  if (decision !== 'retenue') return;
  const [uid, d] = await Promise.all([
    proprietaire(artisanId),
    dbProjets().doc(chemins.projet(projetId)).get(),
  ]);
  if (!uid || !d.exists) return;
  await notifier(servicesNotifications(dbProjets()), {
    modele: 'projet-proposition-retenue',
    destinataire: { uid, artisanId },
    refObjet: chemins.proposition(projetId, artisanId),
    donnees: {
      numero: d.get('numero') as number,
      titre: d.get('titre') as string,
      lien: ESPACE,
      resumeInApp: `Projet n°${d.get('numero') as number} : le client a retenu votre proposition`,
      lienInApp: ESPACE,
    },
    titreInApp: 'Proposition retenue',
  });
}
