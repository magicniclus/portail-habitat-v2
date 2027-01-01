import { peut } from '@ph/core/equipe';
import { lirePdf } from '@/server/devis';
import { reponsePdf } from '@/server/devisPdf';
import { factureElectronique, versFacturX } from '@/server/factureElectronique';
import { lireSessionPro } from '@/server/sessionPro';

export const dynamic = 'force-dynamic';

/**
 * Facture émise au format Factur-X (D62) : le PDF de la facture avec son XML EN16931 embarqué,
 * lisible par un humain et par un logiciel. Données manquantes : message clair (422).
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await lireSessionPro();
  const active = s?.espace.active;
  if (
    !active ||
    !(['factures.emettre', 'factures.voir'] as const).some((a) => peut(active.membre, a))
  )
    return new Response('Accès refusé.', { status: 403 });
  const r = await factureElectronique(active.artisanId, (await params).id);
  if (!r.ok) return new Response(r.message, { status: r.statut });
  const facturx = await versFacturX(await lirePdf(r.pdfPath), r.xml);
  if (!facturx)
    return new Response('Le service Factur-X ne répond pas. Réessayez dans un instant.', {
      status: 503,
    });
  return reponsePdf(facturx, `${r.numero}-facturx`);
}
