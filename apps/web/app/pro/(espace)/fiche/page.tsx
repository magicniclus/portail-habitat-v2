import { peut } from '@ph/core/equipe';
import { casseVille, formatNombre } from '@ph/core/format';
import { distanceKm } from '@ph/core/matching';
import { appAdmin } from '@ph/firebase/admin';
import { chemins } from '@ph/firebase/chemins';
import { assurerFichePublique } from '@ph/firebase/annuaire';
import { peutAjouterRealisation, REALISATIONS_MAX_GRATUIT } from '@ph/core/annuaire';
import { droitsDe, encartAffiche, type CleEncart } from '@ph/core/paiements';
import {
  compterAvisEnAttente,
  lireAvisPro,
  lireDocumentsPro,
  lireEncartsMasques,
  lireFichePro,
  lireRealisationsPro,
} from '@ph/firebase/pro';
import { Banner, bouton } from '@ph/ui';
import { getFirestore } from 'firebase-admin/firestore';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ConfigFirebase } from '@/features/firebase/ConfigFirebase';
import { Documents } from '@/features/fichePro/Documents';
import { EditionMetiers } from '@/features/fichePro/EditionMetiers';
import { FormulaireProjet } from '@/features/fichePro/FormulaireProjet';
import { ActionsEntete } from '@/features/espacePro/ActionsEntete';
import { groupesMetiers, nomMetier } from '@/features/pro/metiers';
import { ApercuParticulier } from '@/features/fichePro/ApercuParticulier';
import { Banniere } from '@/features/fichePro/Banniere';
import { BandeauProjetFiche } from '@/features/fichePro/BandeauProjetFiche';
import { BandeauVerification } from '@/features/fichePro/BandeauVerification';
import { PileActionsFiche } from '@/features/fichePro/PileActionsFiche';
import { TexteAPropos } from '@/features/fichePro/APropos';
import { CarteFiche } from '@/features/fichePro/CarteFiche';
import { Certifications } from '@/features/fichePro/Certifications';
import { CarteZoneFiche } from '@/features/fichePro/CarteZoneFiche';
import { DerniersAvis } from '@/features/fichePro/DerniersAvis';
import { EnTeteFiche } from '@/features/fichePro/EnTeteFiche';
import { InfosFiche } from '@/features/fichePro/InfosFiche';
import { ProgressionFiche } from '@/features/fichePro/ProgressionFiche';
import { RemplirFicheIa } from '@/features/fichePro/RemplirFicheIa';
import { ResumeAvis } from '@/features/fichePro/ResumeAvis';
import { VideoPresentation } from '@/features/fichePro/VideoPresentation';
import { Realisations } from '@/features/fichePro/Realisations';
import { EncartOffre } from '@/features/offres/EncartOffre';
import { EditionPresentation, EditionZone } from '@/features/fichePro/EditionsFiche';
import { routes } from '@/lib/routes';
import { centreCommune, communeDuPoint } from '@/server/communesProches';
import { servicesDemandesPro } from '@/server/demandesPro';
import { flagActif } from '@/server/flags';
import { projetPublie } from '@/server/projets';
import { sessionPro } from '@/server/sessionPro';
import { maintenant } from '@/server/temps';

export const metadata: Metadata = { title: 'Ma fiche', robots: { index: false } };

/** Maquette Ma Fiche : la fiche publique, modifiable bloc par bloc, et l'aperçu côté particulier. */
export default async function PageMaFiche({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const s = await sessionPro(routes.proFiche);
  const active = s.espace.active;
  if (!active || active.membre.role === 'comptable') redirect(routes.proTableauDeBord);
  const db = getFirestore(appAdmin());
  const [f, documents, realisations, masques, avis, avisEnAttente] = await Promise.all([
    lireFichePro(db, active.artisanId),
    lireDocumentsPro(db, active.artisanId),
    lireRealisationsPro(db, active.artisanId),
    lireEncartsMasques(db, s.uid),
    lireAvisPro(db, active.artisanId, 50),
    compterAvisEnAttente(db, active.artisanId).catch(() => 0),
  ]);
  if (!f) redirect(routes.proTableauDeBord);
  // D105 : ouverte depuis un projet → le projet reste en vue tant qu'il est ouvert.
  const numero = Number((await searchParams).projet);
  const projet =
    Number.isSafeInteger(numero) && (await flagActif('projetsGratuits'))
      ? await projetPublie(numero)
      : null;
  const candidature = projet
    ? await db.doc(chemins.candidature(projet.doc.id, active.artisanId)).get()
    : null;
  const dejaPropose = Boolean(candidature?.exists && candidature.get('statut') !== 'retiree');
  // Zone d'intervention : commune réelle de son centre, et siège hors de la zone signalé
  // (une zone centrée ailleurs rend la fiche introuvable dans l'annuaire autour du siège).
  const [communeZone, siege] = await Promise.all([
    communeDuPoint(f.zone.centre),
    centreCommune(f.ville, f.codePostal),
  ]);
  const ecartSiegeKm = siege ? Math.round(distanceKm(siege, f.zone.centre)) : 0;
  // En ligne : la fiche publique doit exister (recalculée sinon), ou l'artisan voit pourquoi.
  const publique = f.enLigne
    ? await assurerFichePublique(servicesDemandesPro(), active.artisanId)
    : null;
  const edite = peut(active.membre, 'fiche.modifier');
  const instant = maintenant();
  // Un seul encart d'offre par écran (PAIEMENTS §4) : numéro masqué d'abord, puis 5 projets.
  const encartPour = (cle: CleEncart) =>
    peut(active.membre, 'abonnement.gerer')
      ? encartAffiche({
          cle,
          formule: active.artisan.formule,
          masques,
          enLigne: f.enLigne,
          maintenant: instant,
        })
      : null;
  const offreCoordonnees = encartPour('coordonnees');
  // Gratuit : 5 projets au plus (vérifié aussi par le serveur) ; à 5, l'ajout laisse place à l'offre.
  const projetsPleins = !peutAjouterRealisation(
    realisations.length,
    droitsDe(active.artisan.formule),
  );
  const offreRealisations = !offreCoordonnees && projetsPleins ? encartPour('realisations') : null;
  const note = avis.length
    ? formatNombre(avis.reduce((t, a) => t + a.note, 0) / avis.length, 1)
    : null;
  return (
    <main className="grid gap-5 px-[clamp(16px,3vw,32px)] pt-[clamp(20px,3vw,32px)] pb-12">
      <ConfigFirebase />
      {f.completude.pourcent < 100 ? (
        <ProgressionFiche
          pourcent={f.completude.pourcent}
          manquants={f.completude.criteres.filter((c) => !c.fait).map((c) => c.libelle)}
          {...(edite ? { action: <RemplirFicheIa vide={!f.description && !f.pitch} /> } : {})}
        />
      ) : null}
      {projet?.vue.ouvert ? (
        <BandeauProjetFiche
          projet={projet.vue}
          pourcent={f.completude.pourcent}
          dejaPropose={dejaPropose}
        />
      ) : null}
      {edite ? (
        <PileActionsFiche
          {...(projet?.vue.ouvert && !dejaPropose
            ? { projet: { numero: projet.vue.numero, titre: projet.vue.titre } }
            : {})}
          pourcent={f.completude.pourcent}
          manquants={f.completude.criteres.filter((c) => !c.fait).map((c) => c.libelle)}
          verification={f.verification}
        />
      ) : null}
      <BandeauVerification {...f.verification} />
      {f.enLigne ? (
        <ActionsEntete>
          <Link
            href={`/artisans/${f.slug}` as Route}
            className={bouton({ variant: 'secondaire', taille: 'sm' })}
          >
            Voir ma fiche publique
          </Link>
        </ActionsEntete>
      ) : null}
      {publique && !publique.ok ? (
        <Banner tone="danger" titre="Votre fiche n’apparaît pas encore dans l’annuaire">
          Elle est en ligne mais n’a pas pu être publiée : {publique.erreur}. Corrigez ce point puis
          rechargez la page.
        </Banner>
      ) : null}
      {edite ? null : (
        <p className="m-0 rounded-md bg-neutre-100 p-3 text-sm">
          Seuls le propriétaire et le gérant peuvent modifier la fiche.
        </p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <div className="grid min-w-0 gap-5">
          <EnTeteFiche
            artisanId={active.artisanId}
            nom={f.nomCommercial}
            enLigne={f.enLigne}
            metiers={f.metiers}
            modifiable={edite}
            {...(edite
              ? {
                  ajoutMetier: (
                    <EditionMetiers
                      metiers={f.metiers}
                      principal={f.metierPrincipal}
                      groupes={groupesMetiers()}
                    />
                  ),
                }
              : {})}
            {...(f.logoUrl ? { logoUrl: f.logoUrl } : {})}
            banniere={
              <Banniere
                artisanId={active.artisanId}
                bannieres={f.bannieres}
                cadrage={f.cadrageBanniere}
                max={f.bannieresMax}
                modifiable={edite}
                offre={peut(active.membre, 'abonnement.gerer')}
              />
            }
          />
          {edite && f.completude.pourcent >= 100 ? <RemplirFicheIa vide={false} /> : null}
          <ResumeAvis
            note={note}
            nombre={avis.length}
            enAttente={avisEnAttente}
            slug={f.slug}
            nom={f.nomCommercial}
          />
          <CarteFiche
            titre="À propos"
            action={
              edite ? <EditionPresentation pitch={f.pitch} description={f.description} /> : null
            }
          >
            <TexteAPropos pitch={f.pitch} description={f.description} />
          </CarteFiche>
          <InfosFiche f={f} edite={edite} />
          <Certifications
            labels={f.certifications}
            ajout={peut(active.membre, 'documents.televerser')}
          />
          <CarteFiche titre="Zone d'intervention">
            <CarteZoneFiche centre={f.zone.centre} rayonKm={f.zone.rayonKm} />
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-pill border border-trait px-3.5 py-1.5 text-sm font-semibold">
                {communeZone ? `Centrée sur ${communeZone}, ` : ''}
                {f.zone.rayonKm} km
              </span>
              {edite ? <EditionZone zone={f.zone} /> : null}
            </div>
            {ecartSiegeKm > f.zone.rayonKm ? (
              <Banner tone="attention" titre="Votre zone ne couvre pas votre siège">
                Elle est centrée sur {communeZone ?? 'une autre commune'}, à {ecartSiegeKm} km de{' '}
                {casseVille(f.ville)}. Les particuliers qui cherchent autour de{' '}
                {casseVille(f.ville)} ne vous trouvent pas : utilisez « Modifier ma zone ».
              </Banner>
            ) : null}
          </CarteFiche>
          <VideoPresentation modifiable={edite} {...(f.videoUrl ? { videoUrl: f.videoUrl } : {})} />
          <CarteFiche
            titre="Projets réalisés"
            sousTitre={`Vos dernières réalisations, visibles par les particuliers.${
              droitsDe(active.artisan.formule).photosIllimitees
                ? ''
                : ` ${REALISATIONS_MAX_GRATUIT} projets maximum en Gratuit.`
            }`}
            action={
              peut(active.membre, 'realisations.modifier') && !projetsPleins ? (
                <FormulaireProjet artisanId={active.artisanId} />
              ) : null
            }
          >
            <Realisations
              artisanId={active.artisanId}
              realisations={realisations}
              peutModifier={peut(active.membre, 'realisations.modifier')}
              nomsMetiers={Object.fromEntries(
                [...new Set(realisations.map((r) => r.metier))].map((m) => [m, nomMetier(m) ?? m]),
              )}
            />
            {projetsPleins && peut(active.membre, 'realisations.modifier') ? (
              <p className="m-0 text-sm text-neutre-800">
                {REALISATIONS_MAX_GRATUIT} projets sur {REALISATIONS_MAX_GRATUIT} : retirez-en un
                pour en ajouter un autre.
              </p>
            ) : null}
            {offreRealisations ? (
              <EncartOffre cle="realisations" offre={offreRealisations} />
            ) : null}
          </CarteFiche>
          <DerniersAvis avis={avis} note={note} />
          <CarteFiche titre="Documents et assurances" id="documents" className="scroll-mt-48">
            <Documents
              artisanId={active.artisanId}
              documents={documents}
              peutDeposer={peut(active.membre, 'documents.televerser')}
            />
          </CarteFiche>
        </div>
        <ApercuParticulier
          encart={
            offreCoordonnees ? <EncartOffre cle="coordonnees" offre={offreCoordonnees} /> : null
          }
        />
      </div>
    </main>
  );
}
