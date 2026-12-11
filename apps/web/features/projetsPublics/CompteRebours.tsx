'use client';

import { tempsRestant } from '@ph/core/projets';
import { HourglassMediumIcon } from '@phosphor-icons/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

/** L'heure courante, mise à jour chaque seconde après le montage (rien au rendu serveur). */
function useMaintenant(): number | null {
  const [t, setT] = useState<number | null>(null);
  useEffect(() => {
    const maj = () => setT(Date.now());
    maj();
    const id = setInterval(maj, 1000);
    return () => clearInterval(id);
  }, []);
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
 * Temps restant avant la clôture d'un projet, au-dessus du formulaire (vraie échéance : le projet
 * se ferme à zéro et la page se recharge). Sobre : une ligne de chiffres, la date en dessous.
 */
export function RappelFin({ fin }: { fin: number }) {
  const router = useRouter();
  const maintenant = useMaintenant();
  const t = maintenant === null ? null : tempsRestant(fin, maintenant);
  const echu = maintenant !== null && !t;
  useEffect(() => {
    if (echu) router.refresh();
  }, [echu, router]);
  if (echu) return null;
  const d = (n: number | undefined) => (n === undefined ? '--' : String(n).padStart(2, '0'));
  const unites: [string, string][] = [
    [d(t?.jours), 'j'],
    [d(t?.heures), 'h'],
    [d(t?.minutes), 'min'],
    [d(t?.secondes), 's'],
  ];
  return (
    <div
      role="timer"
      aria-live="off"
      className="flex items-center gap-3 rounded-[16px] border border-trait bg-blanc px-4 py-3 text-texte shadow-sm"
    >
      <span className="flex size-10 flex-none items-center justify-center rounded-full bg-neutre-100 text-neutre-800">
        <HourglassMediumIcon size={20} weight="bold" aria-hidden="true" />
      </span>
      <div className="grid min-w-0 gap-0.5">
        <p className="m-0 flex flex-wrap items-baseline gap-x-1.5 text-[14px] text-neutre-800">
          Fin des candidatures dans
          <span className="flex items-baseline gap-1 font-bold text-texte tabular-nums">
            {unites.map(([n, u]) => (
              <span key={u} className="whitespace-nowrap">
                <span className="text-[18px] text-texte">{n}</span>
                <span className="ml-0.5 text-[12px] font-semibold text-neutre-700">{u}</span>
              </span>
            ))}
          </span>
        </p>
        <p className="m-0 text-[12.5px] text-neutre-700">
          Ouvert aux artisans jusqu’au {JOUR_LONG.format(fin)}
        </p>
      </div>
    </div>
  );
}
