import { notFound } from 'next/navigation';
import { xmlPlanEntreprises } from '@/features/vitrine/indexation';
import { adressesPlanEntreprises, nombrePlansEntreprises } from '@/server/entreprises';

// Un plan = un document de la base, relu une fois par heure au plus.
export const revalidate = 3600;
export const generateStaticParams = async () => [];

/** Plan de site d'une tranche de 5 000 fiches d'entreprises indexables. */
export async function GET(_: Request, { params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const numero = /^\d{1,4}$/.test(n) ? Number(n) : -1;
  if (numero < 0 || numero >= (await nombrePlansEntreprises())) notFound();
  return new Response(xmlPlanEntreprises(await adressesPlanEntreprises(numero)), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
