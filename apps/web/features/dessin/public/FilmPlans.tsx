import { VSL_PLANS_PARTICULIERS } from '@/features/landings/videosOutils';
import { VslPro } from '@/features/pro/VslPro';
import { Section } from '@/features/vitrine/Section';

/**
 * Film de l'outil Plans côté particuliers (page publique et landing « plan de maison gratuit ») :
 * rien n'est téléchargé avant le clic ; format vertical sur téléphone.
 */
export function FilmPlans() {
  return (
    <Section id="video" etiquette="Plans en vidéo" className="max-w-[980px]">
      <h2 className="m-0 mb-6 text-[clamp(25px,3vw,34px)] leading-[1.14]">
        Votre plan en 2D et en 3D, en vidéo
      </h2>
      <VslPro video={VSL_PLANS_PARTICULIERS} page="plans-particuliers" />
    </Section>
  );
}
