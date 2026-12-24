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
 * It takes no taps, and holds nothing a child could count as one of the things: no flowers, birds, butterflies or fruit, and no planet a thing could stand on.
 */
export const LuminaPlace = React.memo(function LuminaPlace({ place, w, h }: { place: PlaceName; w: number; h: number }) {
  const scene = { w, h, life: false, decor: false };
  switch (place) {
    case 'pond':
      return (
        <Art.Scene {...scene} place="lawn">
          <g style={{ pointerEvents: 'none' }}>
            <rect x={w * 0.02} y={h * 0.05} width={w * 0.96} height={h * 0.92} rx={h * 0.4} fill="#6b5232" />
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
    // A hedge, not the canvases' white fence: butterflies fly here, and their orange and white is lost on the pickets.
    case 'garden':
      return (
        <Art.Scene {...scene} place="meadow" ground={h * SKY} sun={false} clouds={1}>
          <g style={{ pointerEvents: 'none' }}>
            {[0.05, 0.17, 0.83, 0.95].map((f) => <Art.Bush key={f} x={w * f} y={h * SKY + 6} s={0.7} />)}
          </g>
        </Art.Scene>
      );
    case 'playground': return <Art.Scene {...scene} place="park" ground={h * SKY} sun={false} clouds={1} />;
    default: return <Art.Scene {...scene} place={place} ground={h * SKY} sun={false} clouds={1} />;
  }
});

/**
 * A painted place behind an activity that draws on a <canvas>. Put it before the canvas in a `relative` box, give it the
 * canvas's own class and style, and leave the canvas's sky unpainted. `ground` is where the ground starts, in canvas pixels.
 */
export const LuminaBackdrop = React.memo(function LuminaBackdrop({ place, w, h, ground, className = '', style }: { place: string; w: number; h: number; ground: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden data-backdrop={place} className={`pointer-events-none absolute left-0 top-0 ${className}`} style={style}>
      <Art.Scene w={w} h={h} place={place} ground={ground} time="night" moon={false} clouds={0} life={false} decor={false} />
    </svg>
  );
});

export type PartOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
const SUN: Record<PartOfDay, { x: number; y: number }> = { morning: { x: 96, y: 74 }, afternoon: { x: 200, y: 42 }, evening: { x: 304, y: 74 }, night: { x: 330, y: 44 } };

/** The same hills at four times of day: the sun low on one side, high, then low on the other, and a night sky. */
export const LuminaSky: React.FC<{ part: PartOfDay; className?: string }> = ({ part, className }) => (
  <svg viewBox="0 0 400 170" className={className} aria-hidden data-sky={part}>
    <Art.Scene w={400} h={170} place="meadow" ground={132} time={part === 'night' ? 'night' : part === 'evening' ? 'dusk' : 'day'}
      sun={SUN[part]} clouds={0} life={false} decor={false} />
  </svg>
);

/** Where a story happens, from the one emoji its data has for the place. Null when there is no painted place for it. */
const STORY_PLACES: [string, string][] = [
  ['park', '🌳🛝🏞🎡'], ['farm', '🚜🐄🐖🐔🌾🏚'], ['garden', '🌻🌷🌼🌸🌹🥕🪴🏡'], ['beach', '🏖🏝🌊🐚⛱'], ['forest', '🌲🏕⛺🍄'],
  ['snow', '❄⛄🏔🎿'], ['space', '🚀🌙🪐'], ['meadow', '🏠🏫'], ['room', '🛋📚📖🎨🧸✏🖍'], ['bedroom', '🛏'], ['kitchen', '🍳🍪🧁🍲🍞🍽'],
];
const storyPlaces = new Map(STORY_PLACES.flatMap(([place, all]) => Array.from(all, (e) => [e, place] as const)));
export const storyPlaceFor = (emoji: string): string | null => storyPlaces.get(emoji.replaceAll('\uFE0F', '')) ?? null;

/** A story's place as a wide painted stage. `children` is svg in its 400 by 130 units; the ground starts at 84. `fill` covers its box, as a background. */
export const LuminaStage: React.FC<{ place: string; className?: string; fill?: boolean; children?: React.ReactNode }> = ({ place, className, fill = false, children }) => (
  <svg viewBox="0 0 400 130" className={className} preserveAspectRatio={fill ? 'xMidYMax slice' : undefined} aria-hidden data-stage={place}>
    <Art.Scene w={400} h={130} place={place} ground={place === 'space' ? 104 : 84} sun={{ x: 356, y: 34 }} clouds={1} life={false}>{children}</Art.Scene>
  </svg>
);
