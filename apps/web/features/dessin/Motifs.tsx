import { LARGEUR_JOINT_DEBOUT, type Niveau, type Revetement } from '@ph/core/dessin';
import { COULEURS_PLAN, MATERIAUX_DESSIN } from '@ph/ui/tokens';
import { ABOUTEMENTS, LAME_TERRASSE, nuance, PLANCHER } from './nuance';

/**
 * Motifs des sols vus de dessus (DES-26) : carrelage avec joints, lames de parquet, poses
 * droite, décalée, diagonale ou à chevrons (approchée). Unités : mm, comme le plan.
 */
const CARREAUX = new Set(['carrelage', 'faience', 'pierre', 'dalle', 'parement']);
const LAMES = new Set(['parquet', 'stratifie', 'vinyle', 'bois', 'composite', 'bardage']);

const materiau = (r: Revetement) => MATERIAUX_DESSIN.find((m) => m.id === r.materiauId);
const couleurDe = (r: Revetement) => r.couleur ?? materiau(r)?.couleur ?? COULEURS_PLAN.pieceVide;
const jointDe = (r: Revetement) =>
  r.joint?.couleur ?? materiau(r)?.joint ?? COULEURS_PLAN.etiquetteTrait;

const motifPossible = (r: Revetement) => CARREAUX.has(r.famille) || LAMES.has(r.famille);

/** Identifiant stable d'un motif (même revêtement → même motif, partagé). */
function idMotif(r: Revetement): string {
  const f = r.format ?? materiau(r)?.format;
  const cle = [
    r.famille,
    couleurDe(r),
    jointDe(r),
    f?.l,
    f?.p,
    r.pose ?? 'droite',
    r.orientation ?? 0,
    r.jointDebout ? 'jd' : '',
  ].join('-');
  return `motif-${cle.replace(/[^a-z0-9-]/gi, '')}`;
}

/** Remplissage SVG d'un sol : motif si la famille en a un, sinon la couleur. */
export const remplissage = (r: Revetement) =>
  r.famille === 'aucun'
    ? COULEURS_PLAN.pieceVide
    : motifPossible(r)
      ? `url(#${idMotif(r)})`
      : couleurDe(r);

/** Lames de terrasse vues de dessus : longues lames, raccords croisés irréguliers (8 rangs). */
function MotifPlancher({ r, mmParPx }: { r: Revetement; mmParPx: number }) {
  const [l, p] = [2 * LAME_TERRASSE.l, LAME_TERRASSE.p];
  const rangs = ABOUTEMENTS.length;
  const rotation = (r.orientation ?? 0) / 10;
  return (
    <pattern
      id={idMotif(r)}
      patternUnits="userSpaceOnUse"
      width={l}
      height={p * rangs}
      patternTransform={rotation ? `rotate(${rotation})` : undefined}
    >
      <rect width={l} height={p * rangs} fill={couleurDe(r)} />
      <g stroke={nuance(couleurDe(r), 0.5)} strokeWidth={Math.max(5, mmParPx)} fill="none">
        {ABOUTEMENTS.map(([a, b], i) => (
          <g key={i}>
            <line x1={0} y1={i * p} x2={l} y2={i * p} />
            <line x1={a * l} y1={i * p} x2={a * l} y2={(i + 1) * p} />
            <line x1={b * l} y1={i * p} x2={b * l} y2={(i + 1) * p} />
          </g>
        ))}
      </g>
    </pattern>
  );
}

/** Bardage à joint debout : longs panneaux, nervure doublée (ombre et reflet). */
function MotifJointDebout({ r, mmParPx }: { r: Revetement; mmParPx: number }) {
  const [l, p] = [1000, LARGEUR_JOINT_DEBOUT];
  const rotation = (r.orientation ?? 0) / 10;
  const trait = Math.max(12, mmParPx);
  return (
    <pattern
      id={idMotif(r)}
      patternUnits="userSpaceOnUse"
      width={l}
      height={p}
      patternTransform={rotation ? `rotate(${rotation})` : undefined}
    >
      <rect width={l} height={p} fill={couleurDe(r)} />
      <line
        x1={0}
        y1={trait / 2}
        x2={l}
        y2={trait / 2}
        stroke={nuance(couleurDe(r), 0.55)}
        strokeWidth={trait}
      />
      <line
        x1={0}
        y1={trait * 1.3}
        x2={l}
        y2={trait * 1.3}
        stroke={nuance(couleurDe(r), 1.3)}
        strokeWidth={trait / 2}
      />
    </pattern>
  );
}

function Motif({ r, mmParPx }: { r: Revetement; mmParPx: number }) {
  if (r.famille === 'bardage' && r.jointDebout) return <MotifJointDebout r={r} mmParPx={mmParPx} />;
  if (PLANCHER.has(r.famille) && !r.format) return <MotifPlancher r={r} mmParPx={mmParPx} />;
  const lames = LAMES.has(r.famille);
  const f = r.format ?? materiau(r)?.format ?? (lames ? { l: 1200, p: 180 } : { l: 600, p: 600 });
  const pose = r.pose ?? (lames ? 'decalee' : 'droite');
  // Joint lisible à tout zoom : au moins un pixel.
  const trait = Math.max(r.joint?.largeur ?? 3, mmParPx);
  const decale = pose !== 'droite';
  // Sens de pose choisi (lames en travers…) en plus de la rotation propre à la pose.
  const rotation =
    (r.orientation ?? 0) / 10 +
    (pose === 'diagonale' ||
    pose === 'chevron' ||
    pose === 'point_de_hongrie' ||
    pose === 'baton_rompu'
      ? 45
      : 0);
  const h = decale ? 2 * f.p : f.p;
  return (
    <pattern
      id={idMotif(r)}
      patternUnits="userSpaceOnUse"
      width={f.l}
      height={h}
      patternTransform={rotation ? `rotate(${rotation})` : undefined}
    >
      <rect width={f.l} height={h} fill={couleurDe(r)} />
      <g stroke={jointDe(r)} strokeWidth={trait} fill="none">
        <line x1={0} y1={0} x2={f.l} y2={0} />
        <line x1={0} y1={0} x2={0} y2={f.p} />
        {decale ? (
          <>
            <line x1={0} y1={f.p} x2={f.l} y2={f.p} />
            <line x1={f.l / 2} y1={f.p} x2={f.l / 2} y2={2 * f.p} />
          </>
        ) : null}
      </g>
    </pattern>
  );
}

/** Définitions des motifs utilisés par les sols et les zones du niveau. */
export function DefsMotifs({
  niveau: n,
  mmParPx,
  autres = [],
}: {
  niveau: Pick<Niveau, 'pieces' | 'zonesDeco' | 'exterieur'>;
  mmParPx: number;
  /** Autres sols à motif (le terrain). */
  autres?: readonly Revetement[];
}) {
  // Sols des pièces, zones au sol et terrasses : un motif par revêtement distinct.
  const revetements: Revetement[] = [
    ...n.pieces.map((x) => x.sol),
    ...n.zonesDeco.map((z) => z.revetement),
    ...n.exterieur.terrasses.map((t) => t.revetement),
    ...autres,
  ];
  const uniques = new Map(revetements.filter(motifPossible).map((r) => [idMotif(r), r]));
  return (
    <defs>
      {[...uniques.values()].map((r) => (
        <Motif key={idMotif(r)} r={r} mmParPx={mmParPx} />
      ))}
    </defs>
  );
}
