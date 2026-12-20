import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  COMMUNES,
  communeParSlug,
  descriptionCommune,
  faqCommune,
  titreCommune,
} from '@/features/diagnostic/communes';
import { enTeteDiag, piedDiag } from '@/features/diagnostic/navigation';
import { PageCommune } from '@/features/diagnostic/PageCommune';
import { EnTetePublic } from '@/features/vitrine/EnTetePublic';
import { JsonLd } from '@/features/vitrine/JsonLd';
import { PiedPublic } from '@/features/vitrine/PiedPublic';
import { entrepriseLocale, faqPage, filAriane } from '@/features/vitrine/seo';
import { routes } from '@/lib/routes';
import { lireTexteCommunePublic } from '@/server/vitrine';

// DIA-05 : les 11 pages sont générées au build ; toute autre commune donne une 404 (notFound).
/** Textes modifiables depuis l'admin : régénérés toutes les heures, et aussitôt après un enregistrement. */
// Coût (20/12/2026) : chaque mise à jour de la copie en cache est facturée ; une fois par mois.
// Fiche publiée, avis validé et interrupteurs de l'admin la rafraîchissent tout de suite.
export const revalidate = 2_592_000;

export const generateStaticParams = () => COMMUNES.map((c) => ({ commune: c.slug }));

type Props = { params: Promise<{ commune: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = communeParSlug((await params).commune);
  if (!c) return {};
  return {
    title: { absolute: `${titreCommune(c)} · Portail Travaux Diag` },
    description: descriptionCommune(c),
    alternates: { canonical: routes.diagnosticCommune(c.slug) },
  };
}

export default async function Commune({ params }: Props) {
  const base = communeParSlug((await params).commune);
  if (!base) notFound();
  const texte = await lireTexteCommunePublic(base.slug);
  const c = texte
    ? {
        ...base,
        intro: texte.intro,
        bati: texte.bati,
        secteurs: texte.secteurs,
        risques: texte.risques,
        frequents: texte.frequents,
      }
    : base;
  const chemin = routes.diagnosticCommune(c.slug);
  return (
    <>
      <JsonLd donnees={faqPage(faqCommune(c.nom))} />
      <JsonLd
        donnees={filAriane([
          { nom: 'Diagnostic immobilier', chemin: routes.diagnostic },
          { nom: c.nom, chemin },
        ])}
      />
      <JsonLd
        donnees={entrepriseLocale({
          nom: `Portail Travaux Diag · ${c.nom}`,
          chemin,
          description: descriptionCommune(c),
          ville: c.nom,
          codePostal: c.cp,
          zone: [c.nom],
        })}
      />
      <EnTetePublic
        {...enTeteDiag}
        bandeau={undefined}
        liens={[{ libelle: 'Les diagnostics', href: enTeteDiag.liens[0]!.href }]}
        principal={{ ...enTeteDiag.principal, href: routes.diagnosticEstimationCommune(c.slug) }}
      />
      <PageCommune c={c} />
      <PiedPublic {...piedDiag} variantLogo="diag" mention="Données Insee 2023, prix indicatifs" />
    </>
  );
}
