import { peut } from '@ph/core/equipe';
import { menuPro, ongletsCompte } from '@ph/core/espace-pro';
import { initiales } from '@ph/core/format';
import type { ReactNode } from 'react';
import { BandeauImpersonation } from '@/features/admin/BandeauImpersonation';
import { BandeauAnnonces } from '@/features/annonces/BandeauAnnonces';
import { CadrePro } from '@/features/espacePro/CadrePro';
import { EtatFiche } from '@/features/espacePro/EtatFiche';
import { flagActif } from '@/server/flags';
import { lireSessionPro } from '@/server/sessionPro';

/**
 * Cadre des pages connectées de l'espace pro. Sans session, la page elle-même renvoie vers la
 * connexion (elle seule connaît son adresse, reprise en `suite`).
 */
export default async function LayoutEspacePro({ children }: { children: ReactNode }) {
  const s = await lireSessionPro();
  if (!s) return children;
  const active = s.espace.active;
  const membre = active?.membre ?? null;
  return (
    <CadrePro
      // Pastille incitative tant que la fiche n'est pas en ligne (logo, description, bannière).
      menu={menuPro(membre, {}, active && !active.artisan.enLigne ? { fiche: 'À compléter' } : {}, {
        dessin: await flagActif('dessin'),
        projets: await flagActif('projetsGratuits'),
      })}
      ongletsCompte={ongletsCompte(membre)}
      entreprises={s.espace.entreprises}
      activeId={active?.artisanId ?? null}
      etatFiche={
        active ? (
          <EtatFiche artisan={active.artisan} modifiable={peut(active.membre, 'fiche.modifier')} />
        ) : null
      }
      initiales={initiales(s.nomAffiche) || '?'}
      nom={s.nomAffiche}
      email={s.email}
    >
      {s.impersonation ? <BandeauImpersonation /> : null}
      <BandeauAnnonces public_="pros" />
      {children}
    </CadrePro>
  );
}
