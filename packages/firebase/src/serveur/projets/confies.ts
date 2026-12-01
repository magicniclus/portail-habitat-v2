import { ErreurMetier } from '@ph/core/erreurs';
import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import { chemins, collections } from '../../chemins';
import { auditerAdmin } from '../admin/audit';
import { versProjet, type ProjetDoc } from './lecture';

/**
 * Projets confiés par une entreprise depuis son espace (PROJETS §7) : l'équipe relit et publie,
 * filtre les réponses (« Présenter »), puis l'entreprise choisit son partenaire parmi celles
 * présentées. Gratuit pour elle ; 5 % pour le partenaire retenu, comme tout projet du canal.
 */

type Services = { db: Firestore; horloge: () => number };

export interface ReponsePresentee {
  artisanId: string;
  nomEntreprise: string;
  montantHtCentimes: number;
  message: string;
  statut: 'transmise' | 'retenue' | 'non_retenue';
  presenteeLe: number;
}

/** Une réponse n'est visible par l'entreprise qu'une fois présentée par l'équipe. */
const presentee = (d: FirebaseFirestore.DocumentSnapshot) =>
  d.get('transmiseLe') instanceof Timestamp && d.get('statut') !== 'retiree';

/** Ses projets confiés, du plus récent au plus ancien, avec les réponses présentées. */
export async function lireProjetsConfies(
  db: Firestore,
  artisanId: string,
): Promise<{ projet: ProjetDoc; reponses: ReponsePresentee[] }[]> {
  // Un seul champ en égalité : index automatique, rien à déployer.
  const r = await db.collection(collections.projets).where('deposePar', '==', artisanId).get();
  const projets = r.docs.map(versProjet).sort((a, b) => b.numero - a.numero);
  return Promise.all(
    projets.map(async (projet) => {
      const props = await db.collection(chemins.propositions(projet.id)).get();
      const reponses = props.docs.filter(presentee).map((d) => ({
        artisanId: d.id,
        nomEntreprise: d.get('nomEntreprise') as string,
        montantHtCentimes: d.get('montantHtCentimes') as number,
        message: (d.get('message') as string | undefined) ?? '',
        statut: d.get('statut') as ReponsePresentee['statut'],
        presenteeLe: (d.get('transmiseLe') as Timestamp).toMillis(),
      }));
      return { projet, reponses: reponses.sort((a, b) => a.presenteeLe - b.presenteeLe) };
    }),
  );
}

/** Fichier PDF d'une réponse, pour l'entreprise qui a confié le projet (réponse présentée). */
export async function fichierPourDeposant(
  db: Firestore,
  e: { projetId: string; artisanId: string; deposantId: string },
): Promise<{ storagePath: string; nom: string } | null> {
  const [p, d] = await Promise.all([
    db.doc(chemins.projet(e.projetId)).get(),
    db.doc(chemins.proposition(e.projetId, e.artisanId)).get(),
  ]);
  if (!p.exists || p.get('deposePar') !== e.deposantId || !d.exists || !presentee(d)) return null;
  return (d.get('fichier') as { storagePath: string; nom: string } | undefined) ?? null;
}

/**
 * Choix du partenaire : la réponse choisie est retenue (coordonnées du client données, 5 % à la
 * signature), les autres non retenues, le projet clôturé. Un seul choix par projet.
 */
export async function choisirPartenaire(
  s: Services,
  e: { acteurUid: string; deposantId: string; projetId: string; artisanId: string },
): Promise<{ numero: number; titre: string; nonRetenues: string[] }> {
  const refProjet = s.db.doc(chemins.projet(e.projetId));
  const t0 = Timestamp.fromMillis(s.horloge());
  return s.db.runTransaction(async (t) => {
    const p = await t.get(refProjet);
    if (!p.exists || p.get('deposePar') !== e.deposantId)
      throw new ErreurMetier('PERMISSION_REFUSEE');
    const props = await t.get(s.db.collection(chemins.propositions(e.projetId)));
    const choisie = props.docs.find((d) => d.id === e.artisanId);
    if (props.docs.some((d) => d.get('statut') === 'retenue'))
      throw new ErreurMetier('PRECONDITION', 'Vous avez déjà choisi un partenaire pour ce projet.');
    if (!choisie || !presentee(choisie) || choisie.get('statut') !== 'transmise')
      throw new ErreurMetier('PRECONDITION', 'Cette réponse ne peut pas être choisie.');
    const nonRetenues: string[] = [];
    for (const d of props.docs) {
      if (d.id === e.artisanId)
        t.update(d.ref, {
          statut: 'retenue',
          decisionLe: t0,
          choisiParDeposant: true,
          updatedAt: t0,
        });
      else if (['envoyee', 'transmise'].includes(d.get('statut') as string)) {
        t.update(d.ref, { statut: 'non_retenue', decisionLe: t0, updatedAt: t0 });
        nonRetenues.push(d.id);
      }
    }
    t.update(refProjet, { statut: 'cloture', clotureLe: t0, updatedAt: t0 });
    auditerAdmin(
      s.db,
      {
        acteurUid: e.acteurUid,
        action: 'proChoisirPartenaire',
        cible: choisie.ref.path,
        apres: { statut: 'retenue', deposePar: e.deposantId },
      },
      s.horloge(),
      t,
    );
    return { numero: p.get('numero') as number, titre: p.get('titre') as string, nonRetenues };
  });
}
