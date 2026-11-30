import { cn } from '@ph/ui';
import { tourne, trait, type OutilsDessin } from './outilsMaison';

/**
 * Équipements de la maison en coupe : tableau électrique et ampoule, fenêtre et radiateur, et, seulement
 * s'ils font partie du projet, panneaux solaires, VMC et pompe à chaleur.
 */
export function EquipementsMaison({ d }: { d: OutilsDessin }) {
  const { actif, zone, ligne, groupe } = d;
  return (
    <>
      {/* Électricité : tableau, câbles, ampoule */}
      {groupe(
        'electricite',
        <>
          <rect x="198" y="232" width="28" height="38" rx="3" className={zone('electricite')} />
          <path d="M214 238 l-6 12 h8 l-6 12" className={ligne('electricite')} />
          <path d="M226 240 H290 V218" strokeDasharray="5 5" className={ligne('electricite')} />
          <circle
            cx="290"
            cy="226"
            r="9"
            className={cn(zone('electricite'), actif('electricite') && 'motion-safe:animate-pulse')}
          />
        </>,
      )}
      {/* Fenêtre et chauffage (radiateur) */}
      <rect
        x="250"
        y="270"
        width="80"
        height="62"
        rx="3"
        className={cn('fill-accent-100/40', trait)}
      />
      {groupe(
        'chauffage',
        <>
          <rect x="252" y="352" width="78" height="32" rx="4" className={zone('chauffage')} />
          {[264, 280, 296, 312].map((x) => (
            <line key={x} x1={x} y1="356" x2={x} y2="380" className={ligne('chauffage')} />
          ))}
        </>,
      )}
      {/* Panneaux solaires sur le versant droit */}
      {actif('solaire') &&
        groupe(
          'solaire',
          <g transform="rotate(31.7 500 140)">
            {[0, 1, 2].map((i) => (
              <rect
                key={i}
                x={428 + i * 46}
                y="124"
                width="42"
                height="12"
                rx="2"
                className={zone('solaire', 'fill-neutre-100')}
              />
            ))}
          </g>,
        )}
      {/* Ventilation : VMC dans les combles */}
      {actif('ventilation') &&
        groupe(
          'ventilation',
          <>
            <line x1="300" y1="194" x2="300" y2="210" className={ligne('ventilation')} />
            <g className={cn(actif('ventilation') && tourne)}>
              <circle cx="300" cy="182" r="12" className={zone('ventilation')} />
              <path d="M300 172 V192 M290 182 H310" className={ligne('ventilation')} />
            </g>
          </>,
        )}
      {/* Pompe à chaleur : unité extérieure */}
      {actif('pac') &&
        groupe(
          'pac',
          <>
            <rect x="628" y="350" width="92" height="66" rx="6" className={zone('pac')} />
            <g className={cn(actif('pac') && tourne)}>
              <circle cx="664" cy="383" r="22" className={ligne('pac')} />
              <path d="M664 363 V403 M644 383 H684" className={ligne('pac')} />
            </g>
            <line x1="600" y1="380" x2="628" y2="380" className={ligne('pac')} />
          </>,
        )}
    </>
  );
}
