import { ETAPES_PROSPECTION, MODELES_DE_DEPART } from '@ph/core/prospection';
import { domaineVerifie } from '@ph/core/prospection';
import { appAdmin } from '@ph/firebase/admin';
import {
  lireConfigProspection,
  lireDomainesEnvoi,
  lireReglagesProspection,
  lireModelesEmailProspection,
  lireStatsParModele,
  MODELES_MODIFIABLES,
} from '@ph/firebase/prospection';
import { actions, rampes } from '@ph/ui/tokens';
import { getFirestore } from 'firebase-admin/firestore';
import type { Metadata } from 'next';
import { EditeurSequence, type EmailCampagne } from '@/features/adminProspection/EditeurSequence';
import {
  CLASSES_PAGE_PROSPECTION,
  EnteteProspection,
} from '@/features/adminProspection/EnteteProspection';
import { tousLesMetiers } from '@/server/metiers';
import { pageAdmin } from '@/server/sessionAdmin';

export const metadata: Metadata = { title: 'Séquence · Prospection' };

export default async function PageSequenceProspection() {
  const s = await pageAdmin('/admin/prospection/sequences', 'prospection');
  const db = getFirestore(appAdmin());
  const [config, reglages, domaines, modifies, stats] = await Promise.all([
    lireConfigProspection(db),
    lireReglagesProspection(db),
    lireDomainesEnvoi(db),
    lireModelesEmailProspection(db),
    lireStatsParModele(db),
  ]);
  // Couleurs de départ : la charte « pro » des emails (jamais de hex en dur).
  const style = { accent: rampes.pro.base, bouton: actions.pro };
  const emails: Record<string, EmailCampagne> = {};
  for (const nom of MODELES_MODIFIABLES) {
    const depart = MODELES_DE_DEPART[nom];
    const enregistre = modifies[nom];
    if (enregistre) emails[nom] = { contenu: enregistre, modifie: true };
    else if (depart) emails[nom] = { contenu: { ...depart, style }, modifie: false };
  }
  const peut = (p: string) => (s.permissions as readonly string[]).includes(p);
  return (
    <main className={CLASSES_PAGE_PROSPECTION}>
      <EnteteProspection actif="/admin/prospection/sequences" />
      <EditeurSequence
        initiale={config.sequence ?? ETAPES_PROSPECTION}
        cibleInitiale={config.cible}
        metiers={tousLesMetiers()}
        emails={emails}
        stats={stats}
        actif={config.actif}
        lancement={{
          domaines: {
            total: domaines.length,
            verifies: domaines.filter(domaineVerifie).length,
            actifs: domaines.filter(
              (d) => domaineVerifie(d) && d.statut === 'actif' && d.demarreLe !== undefined,
            ).length,
          },
          plafondJour: config.plafondJour,
          publicationActive: reglages.publication.actif,
        }}
        peutConfigurer={peut('conversion.configurer')}
      />
    </main>
  );
}
