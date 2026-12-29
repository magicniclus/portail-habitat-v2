import {
  CATALOGUE_OBJETS,
  CATEGORIES_OBJETS,
  estImporte,
  LIBELLES_CATEGORIE,
  miniatureObjet,
} from '@ph/core/dessin';
import { Section } from '@/features/vitrine/Section';

/**
 * Objets montrés : seulement nos meubles générés (jamais un modèle importé, demande du
 * propriétaire du 29/12/2026), un peu de chaque univers.
 */
const VITRINE = [
  'canape-droit',
  'divan',
  'lit-160',
  'chevet-tiroir',
  'table-basse-ovale',
  'baignoire-ilot',
  'meuble-bas-60',
  'bureau-caisson',
  'chevet-rond',
  'poele',
  'lampadaire',
  'barbecue',
] as const;

/**
 * Page publique Plans : un aperçu du vrai catalogue de l'éditeur (29/12/2026, page jugée trop
 * vide par le propriétaire). Nombres lus dans le catalogue, jamais écrits à la main.
 */
export function CatalogueApercu() {
  const objets = VITRINE.map((id) => CATALOGUE_OBJETS.find((o) => o.id === id)).filter(
    (o): o is (typeof CATALOGUE_OBJETS)[number] => Boolean(o) && !estImporte(o!.id),
  );
  return (
    <Section etiquette="Meubles et équipements" fond="bg-transparent">
      <div className="grid items-center gap-x-[clamp(28px,4vw,60px)] gap-y-8 min-[900px]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div>
          <p className="m-0 mb-3 text-[14px] font-bold tracking-wide text-accent-700 uppercase">
            Meubles et équipements
          </p>
          <h2 className="m-0 mb-4 text-[clamp(25px,3vw,34px)] leading-[1.14]">
            {CATALOGUE_OBJETS.length} objets prêts à poser, en 2D et en 3D
          </h2>
          <p className="m-0 mb-5 max-w-[46ch] text-[16.5px] leading-[26px] text-neutre-800">
            Cuisine, salle de bains, chambres, séjour, chauffage, électricité et jardin :
            choisissez, cliquez sur le plan, ajustez les dimensions. Les meubles se calent contre
            les murs.
          </p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Catégories">
            {CATEGORIES_OBJETS.map((c) => (
              <li
                key={c}
                className="rounded-pill border border-trait bg-blanc px-3 py-1 text-[13.5px] font-semibold text-neutre-800"
              >
                {LIBELLES_CATEGORIE[c]}
              </li>
            ))}
          </ul>
        </div>
        <ul className="m-0 grid list-none grid-cols-3 gap-3 p-0 sm:grid-cols-4">
          {objets.map((o) => (
            <li
              key={o.id}
              className="grid justify-items-center gap-1.5 rounded-2xl border border-trait bg-blanc px-2 pt-3 pb-2.5 text-center shadow-sm"
            >
              {/* Miniatures statiques déjà optimisées (WebP 112 px) : pas de next/image. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={miniatureObjet(o.id)}
                alt=""
                width={84}
                height={84}
                loading="lazy"
                decoding="async"
                className="size-[clamp(64px,7vw,84px)] object-contain"
              />
              <span className="text-[13px] leading-tight font-semibold text-neutre-800">
                {o.libelle}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
