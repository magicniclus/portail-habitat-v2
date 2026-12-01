import 'server-only';
import { ErreurMetier } from '@ph/core/erreurs';
import { chemins, fichiers } from '@ph/firebase/chemins';
import { enregistrerProposition, lireProjetPublie } from '@ph/firebase/projets';
import { entrepriseAutorisee } from './demandesPro';
import { lirePdf, pdfBrouillonDevis } from './devis';
import { accuserProposition } from './notificationsProjets';
import { bucketProjets, dbProjets, servicesProjets } from './projets';

/**
 * Proposition d'un artisan sur un projet à chiffrer (D95, PRJ-05) : le PDF (devis du module ou
 * fichier déposé) est stocké en privé, puis la transaction l'enregistre et l'accusé part.
 */

async function projetOuvert(numero: number) {
  const p = await lireProjetPublie(dbProjets(), numero);
  if (!p) throw new ErreurMetier('INTROUVABLE', 'Ce projet n’existe pas.');
  if (p.statut !== 'ouvert')
    throw new ErreurMetier(
      'PRECONDITION',
      'Ce projet est clôturé : il ne reçoit plus de proposition.',
    );
  return p;
}

async function enregistrer(
  artisanId: string,
  numero: number,
  pdf: Buffer | Uint8Array,
  nom: string,
  reste: {
    mode: 'devis' | 'fichier';
    devisId?: string;
    montantHtCentimes: number;
    message: string;
  },
) {
  const p = await projetOuvert(numero);
  const storagePath = fichiers.propositionProjet(p.id, artisanId);
  await bucketProjets()
    .file(storagePath)
    .save(Buffer.from(pdf), { contentType: 'application/pdf', resumable: false });
  const r = await enregistrerProposition(servicesProjets(), {
    artisanId,
    numero,
    fichier: { storagePath, nom, taille: pdf.byteLength },
    ...reste,
  });
  if (r.nouvelle)
    await accuserProposition({
      artisanId,
      numero,
      titre: p.titre,
      projetId: p.id,
      montantHtCentimes: reste.montantHtCentimes,
    });
  return { numero };
}

/** Avec un devis de son module Devis & factures : PDF figé s'il est validé, sinon brouillon. */
export async function proposerAvecDevis(
  uid: string,
  e: { numero: number; devisId: string; message: string },
) {
  const artisanId = await entrepriseAutorisee(uid, 'devis.gerer');
  await entrepriseAutorisee(uid, 'demandes.repondre');
  const d = await dbProjets().doc(chemins.unDevis(artisanId, e.devisId)).get();
  if (!d.exists) throw new ErreurMetier('INTROUVABLE', 'Devis introuvable.');
  const montant = (d.get('totaux.htCentimes') as number | undefined) ?? 0;
  if (montant <= 0)
    throw new ErreurMetier('PRECONDITION', 'Ce devis n’a pas encore de montant : complétez-le.');
  const pdfPath = d.get('pdfPath') as string | undefined;
  const pdf =
    d.get('statut') !== 'brouillon' && pdfPath
      ? await lirePdf(pdfPath)
      : await pdfBrouillonDevis(artisanId, e.devisId);
  if (!pdf) throw new ErreurMetier('PRECONDITION', 'Le PDF de ce devis n’a pas pu être produit.');
  const numeroDevis = (d.get('numero') as string | undefined) ?? 'brouillon';
  return enregistrer(artisanId, e.numero, pdf, `Devis ${numeroDevis}.pdf`, {
    mode: 'devis',
    devisId: e.devisId,
    montantHtCentimes: montant,
    message: e.message,
  });
}

/** Avec son propre devis en PDF (signature « %PDF » vérifiée par le schéma). */
export async function proposerAvecFichier(
  uid: string,
  e: { numero: number; montantHtEuros: number; message: string; contenu: Uint8Array; nom: string },
) {
  const artisanId = await entrepriseAutorisee(uid, 'demandes.repondre');
  return enregistrer(artisanId, e.numero, e.contenu, e.nom, {
    mode: 'fichier',
    montantHtCentimes: e.montantHtEuros * 100,
    message: e.message,
  });
}
