'use client';

import type { SensBardage } from '@ph/core/dessin';

export interface ValeurBardage {
  sens: SensBardage;
  jointDebout: boolean;
}

const select = 'min-h-11 w-full rounded-control border border-neutre-300 bg-blanc px-2 text-base';

/**
 * Réglages du bardage (29/12/2026, demande du propriétaire) : sens des lames et joint debout.
 * Ils s'appliquent tout de suite au bardage déjà posé, et au prochain matériau choisi.
 */
export function ReglagesBardage({
  valeur,
  onChange,
}: {
  valeur: ValeurBardage;
  onChange: (v: ValeurBardage) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 px-1">
      <label className="grid gap-1 text-[13px] font-semibold">
        Sens
        <select
          className={select}
          value={valeur.sens}
          onChange={(ev) => onChange({ ...valeur, sens: ev.target.value as SensBardage })}
        >
          <option value="horizontal">Horizontal</option>
          <option value="vertical">Vertical</option>
        </select>
      </label>
      <label className="grid gap-1 text-[13px] font-semibold">
        Joint debout
        <select
          className={select}
          value={valeur.jointDebout ? 'avec' : 'sans'}
          onChange={(ev) => onChange({ ...valeur, jointDebout: ev.target.value === 'avec' })}
        >
          <option value="sans">Sans</option>
          <option value="avec">Avec</option>
        </select>
      </label>
    </div>
  );
}
