'use client';

import { tempsRestant, texteTempsRestant } from '@ph/core/projets';
import { cn } from '@ph/ui';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

/** L'heure courante, mise à jour chaque seconde après le montage (rien au rendu serveur). */
function useMaintenant(pas = 1000): number | null {
  const [t, setT] = useState<number | null>(null);
  useEffect(() => {
    const maj = () => setT(Date.now());
    maj();
    const id = setInterval(maj, pas);
    return () => clearInterval(id);
  }, [pas]);
  return t;
}

const JOUR_LONG = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Temps restant avant la clôture d'un projet (vraie échéance : le projet se ferme à zéro). Grand
 * format dans l'en-tête de la page projet ; la page se recharge à l'échéance.
 */
export function CompteRebours({ fin }: { fin: number }) {
  const router = useRouter();
  const maintenant = useMaintenant();
  const t = maintenant === null ? null : tempsRestant(fin, maintenant);
  const echu = maintenant !== null && !t;
  useEffect(() => {
    if (echu) router.refresh();
  }, [echu, router]);
  const cases: [number | undefined, string][] = [
    [t?.jours, 'jours'],
    [t?.heures, 'heures'],
    [t?.minutes, 'min'],
    [t?.secondes, 's'],
  ];
  return (
    <div className="grid gap-2.5" role="timer" aria-live="off">
      <p className="m-0 text-[14px] font-semibold text-blanc/80">
        {echu ? 'Les réponses sont closes.' : `Réponses jusqu’au ${JOUR_LONG.format(fin)}`}
      </p>
      <ol className="m-0 flex list-none gap-2 p-0" aria-label="Temps restant">
        {cases.map(([n, l], i) => (
          <li
            key={l}
            className={cn(
              'grid min-w-[64px] justify-items-center rounded-[12px] border border-blanc/15 bg-blanc/10 px-2 py-2',
              i === 0 && 'border-accent/60 bg-accent/25',
            )}
          >
            <span className="text-[26px] leading-none font-bold tabular-nums text-blanc">
              {n === undefined ? '–' : String(n).padStart(2, '0')}
            </span>
            <span className="mt-1 text-[12px] font-semibold text-blanc/70">{l}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** « Clôture dans 3 j 06 h » : version courte des cartes de projets (minute par minute). */
export function FinDans({ fin, className }: { fin: number; className?: string }) {
  const maintenant = useMaintenant(60_000);
  const texte = maintenant === null ? null : texteTempsRestant(fin, maintenant);
  if (!texte) return null;
  return <span className={className}>Clôture dans {texte}</span>;
}
