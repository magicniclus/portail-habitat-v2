'use client';

import { tempsRestant } from '@ph/core/projets';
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
    <div
      role="timer"
      aria-live="off"
      className="grid w-fit gap-3 rounded-[20px] border border-accent-300/50 bg-accent/90 p-4 shadow-lg ring-4 ring-accent/20"
    >
      <p className="m-0 flex items-center gap-2 text-[15px] font-bold text-blanc">
        <span aria-hidden="true" className="relative flex size-3">
          <span className="absolute inline-flex size-full rounded-full bg-blanc opacity-75 motion-safe:animate-ping" />
          <span className="relative inline-flex size-3 rounded-full bg-blanc" />
        </span>
        {echu ? 'Offre fermée aux artisans' : 'L’offre se termine dans'}
      </p>
      <ol className="m-0 flex list-none gap-2 p-0" aria-label="Temps restant">
        {cases.map(([n, l]) => (
          <li
            key={l}
            className="grid min-w-[72px] justify-items-center rounded-[14px] bg-nuit px-2 py-2.5 shadow-inner"
          >
            <span className="text-[clamp(28px,3vw,38px)] leading-none font-bold tabular-nums text-blanc">
              {n === undefined ? '–' : String(n).padStart(2, '0')}
            </span>
            <span className="mt-1 text-[12px] font-semibold tracking-wide text-blanc/75 uppercase">
              {l}
            </span>
          </li>
        ))}
      </ol>
      {echu ? null : (
        <p className="m-0 text-[13.5px] font-semibold text-blanc/90">
          Offre ouverte aux artisans jusqu’au {JOUR_LONG.format(fin)}
        </p>
      )}
    </div>
  );
}

/** Rappel compact au-dessus du formulaire : « Fin de l'offre dans 3 j 05 h 59 min 22 s ». */
export function RappelFin({ fin }: { fin: number }) {
  const maintenant = useMaintenant();
  const t = maintenant === null ? null : tempsRestant(fin, maintenant);
  if (maintenant !== null && !t) return null;
  const d = (n: number | undefined) => (n === undefined ? '–' : String(n).padStart(2, '0'));
  return (
    <p className="m-0 flex flex-wrap items-center justify-center gap-x-2 rounded-[14px] bg-accent px-4 py-2.5 text-center text-[15px] font-bold text-blanc shadow-md">
      <span aria-hidden="true">⏱</span>
      Fin de l’offre dans
      <span className="tabular-nums">
        {t?.jours ?? '–'} j {d(t?.heures)} h {d(t?.minutes)} min {d(t?.secondes)} s
      </span>
    </p>
  );
}
