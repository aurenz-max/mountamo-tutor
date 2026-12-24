'use client';

import React from 'react';
import { GRAPH_MAX } from './barModelBuild';
import { LuminaDrawnSvg } from '../../../ui';
import type { DrawnThing } from '../../../things/things';

/**
 * Bar model's open-build surface (`make_graph`): an empty picture graph the learner fills by tapping a column (one
 * more picture on its bar) and empties by tapping a picture (one fewer). One svg, so the build layer's picture
 * (`svgPicture`) is exactly what the learner sees. No number is printed: the level line and the bar counts are levers
 * the bar model passes in, off until pulled, and both are `data-aid` so the watcher never reads them.
 */
const W = 480;
const H = 360;
const CELL = 26;
const TOP = 20;
const BASE = TOP + GRAPH_MAX * CELL;
const SIDE = 20;
const FILLS = ['#60a5fa', '#4ade80', '#c084fc', '#fb923c'];
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export interface GraphBar { label: string; value: number; emoji?: string }

export const GraphBuildScene = React.forwardRef<SVGSVGElement, {
  bars: readonly GraphBar[];
  /** Lumina's drawings of the bars' pictures, or null for emoji. */
  drawn: ReadonlyMap<string, DrawnThing> | null;
  /** The level-line lever: the row whose bar top the dashed line marks. */
  lineRow: number | null;
  /** The bar-counts lever: how many pictures are in each bar, above it. */
  counts: boolean;
  disabled: boolean;
  onAdd: (row: number) => void;
  onRemove: (row: number) => void;
  /** Registers each column as Pip's row target (`row-<i>`). */
  rowRef?: (id: string) => (element: Element | null) => void;
}>(({ bars, drawn, lineRow, counts, disabled, onAdd, onRemove, rowRef }, ref) => {
  const colW = (W - 2 * SIDE) / Math.max(1, bars.length);
  const barW = Math.min(90, colW - 24);
  const cx = (i: number) => SIDE + colW * i + colW / 2;
  const lineY = lineRow != null && bars[lineRow] ? BASE - bars[lineRow].value * CELL : null;
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H}
      role="group" aria-label="Your graph: tap a column to put one more picture in it" data-build-scene="graph"
      className="h-auto max-w-full rounded-xl">
      <rect width={W} height={H} rx={12} fill="#0f1b33" />
      {Array.from({ length: GRAPH_MAX + 1 }, (_, k) => (
        <line key={k} x1={SIDE} x2={W - SIDE} y1={BASE - k * CELL} y2={BASE - k * CELL} stroke={k === 0 ? '#94a3b8' : '#1f2f4d'}
          strokeWidth={k === 0 ? 2 : 1} />
      ))}
      {bars.map((bar, i) => {
        const x = cx(i) - barW / 2;
        return (
          <g key={bar.label} data-graph-column={i}>
            {/* The column is the tap target: it paints, so a real browser hits it (a bare <g> has no hit area). */}
            <rect ref={rowRef?.(`row-${i}`)} data-pip-object={`row-${i}`} x={x - 6} y={TOP} width={barW + 12} height={GRAPH_MAX * CELL} fill="#93c5fd" fillOpacity={0.07}
              role="button" aria-label={`Put one more in ${bar.label}`} aria-disabled={disabled}
              style={{ cursor: disabled ? 'default' : 'pointer' }} onClick={() => { if (!disabled) onAdd(i); }} />
            {Array.from({ length: bar.value }, (_, k) => {
              const top = k === bar.value - 1;
              return (
                <g key={k} data-graph-picture={`${i}-${k}`}>
                  <rect x={x} y={BASE - (k + 1) * CELL + 1} width={barW} height={CELL - 2} rx={5} fill={FILLS[i % FILLS.length]} fillOpacity={0.22}
                    stroke={FILLS[i % FILLS.length]} strokeOpacity={0.9} style={{ cursor: disabled ? 'default' : 'pointer' }}
                    {...(top ? { role: 'button', 'aria-label': `Take one out of ${bar.label}`, 'data-pip-object': `top-${i}` } : {})}
                    onClick={(e) => { e.stopPropagation(); if (!disabled) onRemove(i); }} />
                  <LuminaDrawnSvg set={drawn} emoji={bar.emoji ?? ''} x={cx(i)} y={BASE - k * CELL - CELL / 2} size={17} grow={1.2} />
                </g>
              );
            })}
            <LuminaDrawnSvg set={drawn} emoji={bar.emoji ?? ''} x={cx(i)} y={BASE + 22} size={22} grow={1.35} />
            <text x={cx(i)} y={BASE + 50} fontSize={15} fontWeight={600} fill="#e2e8f0" textAnchor="middle" pointerEvents="none">
              {capital(bar.label)}
            </text>
            {counts && (
              <text data-aid="count" data-lever="bar-counts" x={cx(i)} y={BASE - bar.value * CELL - 10} fontSize={15} fontWeight={700}
                fill="#fdba74" textAnchor="middle" pointerEvents="none">{bar.value}</text>
            )}
          </g>
        );
      })}
      {lineY != null && (
        <line data-aid="level-line" data-lever="level-line" x1={SIDE} x2={W - SIDE} y1={lineY} y2={lineY}
          stroke="#f97316" strokeWidth={3} strokeDasharray="10 6" pointerEvents="none" />
      )}
    </svg>
  );
});
GraphBuildScene.displayName = 'GraphBuildScene';
