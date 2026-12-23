'use client';

import React from 'react';
import Art from '../things/placeArt';

export type PlaceName = 'pond' | 'farm' | 'playground' | 'space' | 'kitchen' | 'garden' | 'lawn' | 'sea';

/** Where a thing belongs, for an activity whose data names the thing but no place. A plain lawn suits anything else. */
const HOME: [PlaceName, string][] = [
  ['space', '⭐🌟🚀🛸🌙🪐👽'],
  ['sea', '🐟🐠🐡🐳🐋🐬🐙🦀🦈🐚🪼🦞'],
  ['pond', '🦆🐸🐢🦢⛵'],
  ['garden', '🦋🐝🐞🐛🐌🌷🌹🌻🌸🌼🐇'],
  ['kitchen', '🍎🍏🍐🍊🍋🍌🍉🍇🍓🍒🍑🥕🌽🍅🥚🍞🍕🧁🍩🎂🥛🥄🍓🍴🧀🍔🥪'],
];
const homes = new Map(HOME.flatMap(([place, all]) => Array.from(all, (e) => [e, place] as const)));
export const placeFor = (emoji: string): PlaceName => homes.get(emoji.replaceAll('\uFE0F', '')) ?? 'lawn';

/** How much of the picture is sky. Things may stand anywhere in an activity's scene, so the ground takes most of it. */
const SKY = 0.3;

/**
 * A painted place behind an activity's things, from the same kit the canvases use. Draw it first inside the <svg>.
 * It takes no taps, and holds nothing a child could count as one of the things: no flowers, birds, butterflies or fruit.
 */
export const LuminaPlace = React.memo(function LuminaPlace({ place, w, h }: { place: PlaceName; w: number; h: number }) {
  const scene = { w, h, life: false, decor: false };
  switch (place) {
    case 'pond':
      return (
        <Art.Scene {...scene} place="lawn">
          <g style={{ pointerEvents: 'none' }}>
            <rect x={w * 0.02} y={h * 0.05} width={w * 0.96} height={h * 0.92} rx={h * 0.4} fill="#d6b98a" />
            <rect x={w * 0.035} y={h * 0.08} width={w * 0.93} height={h * 0.86} rx={h * 0.38} fill={Art.fill.water} />
            {[[0.2, 0.3], [0.62, 0.2], [0.42, 0.55], [0.75, 0.62], [0.22, 0.78]].map(([fx, fy]) => (
              <path key={`${fx}`} d={`M ${w * fx} ${h * fy} q 12 -6 24 0 t 24 0`} stroke="#e0f2fe" strokeOpacity={0.55} strokeWidth={2.5} strokeLinecap="round" fill="none" />
            ))}
          </g>
        </Art.Scene>
      );
    case 'lawn': return <Art.Scene {...scene} place="lawn" />;
    case 'sea': return <Art.Scene {...scene} place="underwater" ground={h * 0.9} />;
    case 'kitchen': return <Art.Scene {...scene} place="table" />;
    case 'space': return <Art.Scene {...scene} place="space" ground={h * 0.86} />;
    case 'playground': return <Art.Scene {...scene} place="park" ground={h * SKY} sun={false} clouds={1} />;
    default: return <Art.Scene {...scene} place={place} ground={h * SKY} sun={false} clouds={1} />;
  }
});
