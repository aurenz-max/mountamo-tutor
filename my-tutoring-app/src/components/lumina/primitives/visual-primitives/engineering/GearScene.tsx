'use client';

import React from 'react';
import Art from '../../../things/placeArt';
import type { TrainGear } from './gearWorkspace';

/**
 * Gear-train-builder's open-build surface: an empty track with a crank on the first gear. Gears sit left to right,
 * each touching the one before (radius in proportion to teeth), so every gear meshes and turns. One svg, so the build
 * layer's picture (`svgPicture`) is exactly what the learner sees. Tooth labels, the direction arrows and the turn
 * counts are aids (`data-aid`), left out of the picture.
 */
const R_PER_TOOTH = 2.4;
const PAD = 40;
const CY = 150;
export const SCENE_H = 300;
const MIN_W = 640;

export const gearRadius = (teeth: number) => teeth * R_PER_TOOTH;
/** Real gear metals, light to dark across each one: brass, steel, copper. Neighbours differ, so where two gears mesh stays clear. */
const METALS = [['#fbe3a1', '#c08a2e', '#6f4710'], ['#eef3f8', '#9aa9bb', '#4b5a6e'], ['#f7c6a0', '#bd6c3a', '#6b3115']] as const;

/** Each gear's centre x, the first at the left. */
export function gearCentres(train: readonly TrainGear[]): number[] {
  const xs: number[] = [];
  train.forEach((g, i) => xs.push(i === 0 ? PAD + 30 + gearRadius(g.teeth) : xs[i - 1] + gearRadius(train[i - 1].teeth) + gearRadius(g.teeth)));
  return xs;
}

function gearPath(cx: number, cy: number, teeth: number): string {
  const r = gearRadius(teeth), depth = Math.max(3, r * 0.14), parts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = (i * 2 * Math.PI) / teeth, b = ((i + 0.5) * 2 * Math.PI) / teeth, w = Math.PI / teeth * 0.35;
    const p = (ang: number, rad: number) => `${(cx + Math.cos(ang) * rad).toFixed(1)} ${(cy + Math.sin(ang) * rad).toFixed(1)}`;
    parts.push(`${i === 0 ? 'M' : 'L'} ${p(a, r - depth)} L ${p(a + w, r + depth)} L ${p(b - w, r + depth)} L ${p(b, r - depth)}`);
  }
  return `${parts.join(' ')} Z`;
}

export const GearScene = React.forwardRef<SVGSVGElement, {
  train: readonly TrainGear[];
  /** Degrees each gear is turned (the spin), by index. */
  angles: readonly number[];
  /** Lever: an arrow on every gear for the way it turns (+1 the crank's way, -1 the other). */
  arrows: readonly (1 | -1)[] | null;
  /** Lever: turns counted on the first and last gear while the crank turns. */
  counts: { first: number; last: number } | null;
  disabled: boolean;
  onTapGear: (id: string) => void;
}>(({ train, angles, arrows, counts, disabled, onTapGear }, ref) => {
  const xs = gearCentres(train);
  const right = train.length ? xs[xs.length - 1] + gearRadius(train[train.length - 1].teeth) : 0;
  const width = Math.max(MIN_W, Math.ceil(right + PAD));
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${SCENE_H}`} width={width} height={SCENE_H}
      role="group" aria-label="Your gear train" data-build-scene="gears" className="h-auto w-full max-w-full rounded-xl">
      <Art.Scene w={width} h={SCENE_H} place="table" life={false} decor={false} />
      <defs>
        {METALS.map((m, i) => (
          <linearGradient key={i} id={`gear-metal-${i}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={m[0]} /><stop offset="0.5" stopColor={m[1]} /><stop offset="1" stopColor={m[2]} />
          </linearGradient>
        ))}
      </defs>
      {/* The steel rail the gears stand on. */}
      <rect x={PAD} y={CY - 5} width={width - PAD * 2} height={10} rx={5} fill="#334155" stroke="#94a3b8" strokeOpacity={0.6} style={{ pointerEvents: 'none' }} />
      {!train.length && (
        <text x={width / 2} y={CY + 5} textAnchor="middle" fontSize={15} fill="#f1f5f9" stroke="#1a1218" strokeWidth={4} paintOrder="stroke" data-aid="empty">Your gears go here</text>
      )}
      {train.map((g, i) => {
        const cx = xs[i], r = gearRadius(g.teeth), metal = METALS[i % METALS.length];
        return (
          <g key={g.id}>
            {i === 0 && (
              // The crank: a handle on the first gear, turned with it.
              <g transform={`rotate(${angles[0] ?? 0} ${cx} ${CY})`} style={{ pointerEvents: 'none' }}>
                <rect x={cx - 4} y={CY - r - 26} width={8} height={r + 26} rx={3} fill={Art.fill.metal} stroke="#1e293b" />
                <rect x={cx - 8} y={CY - r - 42} width={16} height={24} rx={7} fill={Art.fill.woodLight} stroke="#3b2312" strokeWidth={1.5} />
              </g>
            )}
            <Art.Shadow x={cx + 5} y={CY + r * 0.9} w={r * 2.1} h={r * 0.5} opacity={0.5} />
            <g transform={`rotate(${angles[i] ?? 0} ${cx} ${CY})`}>
              {/* The painted gear is its own hit area. */}
              <path d={gearPath(cx, CY, g.teeth)} fill={metal[1]} stroke="#0f172a" strokeWidth={2} role="button"
                aria-label={`${g.teeth}-tooth gear, number ${i + 1} in your train`} data-pip-object={`gear-${g.id}`} data-placed={g.id}
                onClick={() => { if (!disabled) onTapGear(g.id); }} style={{ cursor: disabled ? 'default' : 'pointer' }} />
            </g>
            {/* The lit face stands still while the teeth turn under it, as light does on a real gear. */}
            <g style={{ pointerEvents: 'none' }}>
              <circle cx={cx} cy={CY} r={r * 0.84} fill={`url(#gear-metal-${i % METALS.length})`} />
              <circle cx={cx} cy={CY} r={r * 0.6} fill="none" stroke="#0f172a" strokeOpacity={0.35} strokeWidth={Math.max(1.5, r * 0.05)} />
              <circle cx={cx} cy={CY} r={Math.max(5, r * 0.24)} fill={Art.fill.metal} stroke="#1e293b" strokeWidth={1.5} />
              <circle cx={cx} cy={CY} r={Math.max(3, r * 0.1)} fill="#0f172a" />
            </g>
            {/* The mark that shows how far this gear has turned. */}
            <line x1={cx} y1={CY - r * 0.28} x2={cx} y2={CY - r * 0.76} stroke="#0f172a" strokeWidth={3.5} strokeLinecap="round"
              transform={`rotate(${angles[i] ?? 0} ${cx} ${CY})`} style={{ pointerEvents: 'none' }} />
            <text data-aid="teeth" x={cx} y={CY + r + 22} textAnchor="middle" fontSize={13} fill="#f1f5f9" stroke="#1a1218" strokeWidth={3} paintOrder="stroke" style={{ pointerEvents: 'none' }}>
              {g.teeth} teeth
            </text>
            {arrows && (
              <path data-aid="arrow" data-lever="direction-arrow" data-way={arrows[i]} style={{ pointerEvents: 'none' }} fill="none"
                stroke="#fde68a" strokeWidth={3}
                d={arrows[i] === 1
                  ? `M ${cx - r * 0.55} ${CY - r * 0.55} A ${r * 0.78} ${r * 0.78} 0 0 1 ${cx + r * 0.55} ${CY - r * 0.55} l -2 -9 m 2 9 l -9 1`
                  : `M ${cx + r * 0.55} ${CY - r * 0.55} A ${r * 0.78} ${r * 0.78} 0 0 0 ${cx - r * 0.55} ${CY - r * 0.55} l 2 -9 m -2 9 l 9 1`} />
            )}
          </g>
        );
      })}
      {counts && train.length > 1 && (
        <g data-aid="counts" data-lever="turn-counts" style={{ pointerEvents: 'none' }}>
          <text x={xs[0]} y={28} textAnchor="middle" fontSize={14} fill="#fdba74">First gear: {counts.first} turns</text>
          <text x={xs[xs.length - 1]} y={28} textAnchor="middle" fontSize={14} fill="#fdba74">Last gear: {counts.last} turns</text>
        </g>
      )}
    </svg>
  );
});
GearScene.displayName = 'GearScene';
