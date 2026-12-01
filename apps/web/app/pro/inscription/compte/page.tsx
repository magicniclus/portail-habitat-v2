import { demandesRecentes } from '@ph/core/onboarding';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ConfigFirebase } from '@/features/firebase/ConfigFirebase';
import { CadreInscription } from '@/features/inscription/CadreInscription';
import { ActiviteSecteur } from '@/features/inscription/ActiviteSecteur';
import { EtapeCompte } from '@/features/inscription/EtapeCompte';
import { RappelProjet } from '@/features/inscription/RappelProjet';
import { projetPublie } from '@/server/projets';
import { brouillonCourant } from '@/server/inscription';
import { baseDemandesRecentes } from '@/server/statsDemandes';

export const metadata: Metadata = { title: 'Votre compte', robots: { index: false } };

/**
 * Étape 3 de l'inscription pro : entreprise (SIREN, ou saisie à la main), puis Google ou email et
 * mot de passe (COMPTES §3.3) ; mêmes demandes récentes qu'à l'étape 2.
 */
export default async function PageCompte() {
  const b = await brouillonCourant();
  if (!b) redirect('/pro#inscription');
  if (!b.zone) redirect('/pro/inscription/zone');
  const base = baseDemandesRecentes(b.zone.codePostal ?? b.identite.codePostal, b.metiers);
  const zone = { ...b.zone, nombre: demandesRecentes({ ...base, rayonKm: b.zone.rayonKm }) };
  const projet = b.projet ? await projetPublie(b.projet) : null;
  const ouvert = projet?.vue.ouvert ? projet.vue : null;
  return (
    <CadreInscription
      etape={3}
      largeur="max-w-[420px]"
      aside={<ActiviteSecteur zone={zone} />}
      rappel={
        ouvert ? (
          <RappelProjet
            projet={ouvert}
            reste="Dernière étape : votre entreprise et votre compte. Ensuite, vous envoyez votre proposition."
          />
        ) : undefined
      }
    >
      <ConfigFirebase />
      <EtapeCompte
        email={b.identite.email}
        nom={b.identite.nom}
        zone={zone}
        {...(ouvert ? { projet: ouvert.numero } : {})}
      />
    </CadreInscription>
  );
}
