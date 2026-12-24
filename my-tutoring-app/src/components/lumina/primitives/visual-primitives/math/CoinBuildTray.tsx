'use client';

import React from 'react';
import type { CoinType } from './CoinCounter';

/**
 * Coin-counter's open-build surface (`show-amount`): an empty tray the learner fills from the coin bins, one coin per
 * tap, and empties by tapping a coin in it. One svg, so the build layer's picture (`svgPicture`) is exactly what the
 * learner sees. Coins sit in the order put in, one per cell, so none hides another. Nothing here adds up for the
 * learner: each coin's printed value (a tier aid) and the value tags (a lever) are `data-aid`, left out of the picture.
 */
export const TRAY_COLS = 10;
export const TRAY_ROWS = 4;
export const MAX_TRAY = TRAY_COLS * TRAY_ROWS;
const CELL = 48;
const PAD = 8;
const W = TRAY_COLS * CELL + PAD * 2;
const H = TRAY_ROWS * CELL + PAD * 2;

const LOOK: Record<CoinType, { r: number; name: string; value: string }> = {
  penny: { r: 16, name: 'penny', value: '1¢' },
  nickel: { r: 19, name: 'nickel', value: '5¢' },
  dime: { r: 14, name: 'dime', value: '10¢' },
  quarter: { r: 21, name: 'quarter', value: '25¢' },
  'half-dollar': { r: 23, name: 'half', value: '50¢' },
  dollar: { r: 23, name: 'dollar', value: '$1' },
};

/** Struck metal: lit at the top left, darker at the lower right, a raised rim. The same for a coin in a bin and in the tray. */
export const COIN_METAL = { copper: ['#f3c19a', '#c07a48', '#7c4524'], silver: ['#eef1f5', '#aeb6c0', '#737b87'], gold: ['#fdeeb0', '#d9b24a', '#9c7a22'] } as const;
export const metalOf = (type: CoinType): readonly [string, string, string] => (type === 'penny' ? COIN_METAL.copper : type === 'dollar' ? COIN_METAL.gold : COIN_METAL.silver);

export const CoinBuildTray = React.forwardRef<SVGSVGElement, {
  coins: readonly CoinType[];
  /** The tier's value labels on each coin. */
  valuesShown: boolean;
  /** The value-tags lever: what the coins add up to at each coin, in the order put in. */
  tags: readonly number[] | null;
  disabled: boolean;
  onRemove: (index: number) => void;
}>(({ coins, valuesShown, tags, disabled, onRemove }, ref) => (
  <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H}
    role="group" aria-label="Your coin tray" data-build-scene="coin-tray" className="h-auto max-w-full rounded-xl">
    <defs>
      {Object.entries(COIN_METAL).map(([name, [lit, metal, dark]]) => (
        <radialGradient key={name} id={`tray-${name}`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor={lit} /><stop offset="0.55" stopColor={metal} /><stop offset="1" stopColor={dark} />
        </radialGradient>
      ))}
      <linearGradient id="tray-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a9713c" /><stop offset="1" stopColor="#4a2a14" /></linearGradient>
      <radialGradient id="tray-felt" cx="0.4" cy="0.2" r="0.95"><stop offset="0" stopColor="#2f6b4f" /><stop offset="1" stopColor="#153a2a" /></radialGradient>
    </defs>
    {/* A wooden tray lined with green felt. */}
    <rect width={W} height={H} rx={14} fill="url(#tray-wood)" />
    <rect x={PAD / 2} y={PAD / 2} width={W - PAD} height={H - PAD} rx={11} fill="url(#tray-felt)" stroke="#0f2a1e" strokeWidth={1.5} />
    {coins.map((type, i) => {
      const look = LOOK[type], cx = PAD + (i % TRAY_COLS) * CELL + CELL / 2, cy = PAD + Math.floor(i / TRAY_COLS) * CELL + CELL / 2;
      return (
        <g key={i} data-tray-index={i} role="button" aria-label={`Take out ${type} ${i + 1}`}
          onClick={() => { if (!disabled) onRemove(i); }} style={{ cursor: disabled ? 'default' : 'pointer' }}>
          {/* The painted coin is its own hit area. */}
          <ellipse cx={cx + 1.5} cy={cy + 3} rx={look.r} ry={look.r} fill="#000" opacity={0.35} style={{ pointerEvents: 'none' }} />
          <circle cx={cx} cy={cy} r={look.r} fill={`url(#tray-${type === 'penny' ? 'copper' : type === 'dollar' ? 'gold' : 'silver'})`} stroke={metalOf(type)[2]} strokeWidth={2} />
          <circle cx={cx} cy={cy} r={look.r - 2.5} fill="none" stroke={metalOf(type)[0]} strokeOpacity={0.8} strokeWidth={1} style={{ pointerEvents: 'none' }} />
          <text x={cx} y={cy + (valuesShown ? 6 : 0)} fontSize={8} fill="#1f2937" textAnchor="middle"
            dominantBaseline="central" style={{ pointerEvents: 'none' }}>{look.name}</text>
          {valuesShown && (
            <text data-aid="value" x={cx} y={cy - 5} fontSize={9} fontWeight="bold" fill="#111827" textAnchor="middle"
              dominantBaseline="central" style={{ pointerEvents: 'none' }}>{look.value}</text>
          )}
          {tags && (
            <g data-aid="tag" data-lever="value-tag" style={{ pointerEvents: 'none' }}>
              <circle cx={cx + 15} cy={cy - 15} r={9} fill="#f97316" />
              <text x={cx + 15} y={cy - 15} fontSize={9} fill="white" fontWeight="bold" textAnchor="middle"
                dominantBaseline="central">{tags[i]}</text>
            </g>
          )}
        </g>
      );
    })}
  </svg>
));
CoinBuildTray.displayName = 'CoinBuildTray';
