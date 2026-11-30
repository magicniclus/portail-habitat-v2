'use client';

import { cn } from '@ph/ui';
import { useState } from 'react';
import { anim } from './outilsMaison';

export interface Repere {
  n: number;
  x: number;
  y: number;
  titre: string;
  /** Métier ou fourchette HT, sur une seconde ligne. */
  detail?: string | undefined;
}

/** Cadre du dessin (viewBox) : la bulle n'en sort jamais. */
const CADRE = { gauche: 58, droite: 922, haut: 48 };

/**
 * Repères numérotés de la maison : au survol (ou au focus clavier, ou au toucher), une bulle dit à
 * quoi correspond la partie. La bulle est dessinée après tous les repères : jamais cachée.
 */
export function ReperesMaison({ reperes }: { reperes: Repere[] }) {
  const [actif, setActif] = useState<number | null>(null);
  const r = reperes.find((x) => x.n === actif);
  const largeur = r ? Math.max(r.titre.length * 12, (r.detail?.length ?? 0) * 9.6) + 36 : 0;
  const hauteur = r?.detail ? 68 : 44;
  const bx = r ? Math.min(Math.max(r.x - largeur / 2, CADRE.gauche), CADRE.droite - largeur) : 0;
  const dessus = r ? r.y - 24 - hauteur >= CADRE.haut : true;
  const by = r ? (dessus ? r.y - 24 - hauteur : r.y + 24) : 0;
  return (
    <>
      {reperes.map((p) => (
        <g
          key={p.n}
          tabIndex={0}
          role="button"
          aria-label={`${p.n}. ${p.titre}${p.detail ? `, ${p.detail}` : ''}`}
          className="cursor-pointer outline-none"
          onMouseEnter={() => setActif(p.n)}
          onMouseLeave={() => setActif(null)}
          onFocus={() => setActif(p.n)}
          onBlur={() => setActif(null)}
          onClick={() => setActif(actif === p.n ? null : p.n)}
        >
          <circle cx={p.x} cy={p.y} r="22" className="fill-transparent" />
          <circle cx={p.x} cy={p.y} r="15" className={cn('fill-accent/40', anim.repere)} />
          <circle
            cx={p.x}
            cy={p.y}
            r={actif === p.n ? 18 : 15}
            className="fill-accent stroke-blanc [stroke-width:3] transition-[r] duration-200"
          />
          <text
            x={p.x}
            y={p.y + 5}
            textAnchor="middle"
            className="pointer-events-none fill-blanc text-[14px] font-bold"
          >
            {p.n}
          </text>
        </g>
      ))}
      {r ? (
        <g aria-hidden="true" className="pointer-events-none">
          <rect
            x={bx}
            y={by}
            width={largeur}
            height={hauteur}
            rx="12"
            className="fill-nuit stroke-blanc [stroke-width:2] drop-shadow-lg"
          />
          <path
            d={
              dessus
                ? `M${r.x - 8} ${by + hauteur} L${r.x} ${by + hauteur + 9} L${r.x + 8} ${by + hauteur} Z`
                : `M${r.x - 8} ${by} L${r.x} ${by - 9} L${r.x + 8} ${by} Z`
            }
            className="fill-nuit"
          />
          <text x={bx + 18} y={by + 29} className="fill-blanc text-[21px] font-bold">
            <tspan className="fill-accent-300">{r.n}.</tspan> {r.titre}
          </text>
          {r.detail ? (
            <text x={bx + 18} y={by + 54} className="fill-blanc/80 text-[17px]">
              {r.detail}
            </text>
          ) : null}
        </g>
      ) : null}
    </>
  );
}
