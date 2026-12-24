'use client';

import React from 'react';
import { LuminaDrawnSvg, LuminaPlace, placeFor } from '../../../ui';
import type { DrawnThing } from '../../../things/things';

/**
 * The counting board's open-build surface (`build_n`): an empty scene the child fills by tapping, one
 * object per tap, and empties by tapping an object again. One svg, so the build layer's picture
 * (`svgPicture`) is exactly what the child sees. Nothing here counts for the child: the running count
 * and the order tags are levers the board passes in, off until pulled.
 */
export const SCENE_W = 480;
export const SCENE_H = 320;
const OBJ = 36;
/** Taps closer than this to an object already placed are ignored, so no object hides another. */
const MIN_GAP = 30;
export const MAX_BUILT = 30;

export interface BuiltSpot { x: number; y: number }

/** Where a tap lands, or null when it would sit on top of an object already there. */
export function spotFor(built: readonly BuiltSpot[], x: number, y: number): BuiltSpot | null {
  const cx = Math.max(OBJ / 2, Math.min(SCENE_W - OBJ / 2, x)), cy = Math.max(OBJ / 2, Math.min(SCENE_H - OBJ / 2, y));
  if (built.length >= MAX_BUILT || built.some(b => Math.hypot(b.x - cx, b.y - cy) < MIN_GAP)) return null;
  return { x: Math.round(cx), y: Math.round(cy) };
}

export const CountingBuildScene = React.forwardRef<SVGSVGElement, {
  objectWord: string;
  emoji: string;
  drawn: ReadonlyMap<string, DrawnThing> | null;
  built: readonly BuiltSpot[];
  /** The order-tags lever: each object carries the number of the tap that put it in. */
  tags: boolean;
  disabled: boolean;
  onPlace: (spot: BuiltSpot) => void;
  onRemove: (index: number) => void;
}>(({ objectWord, emoji, drawn, built, tags, disabled, onPlace, onRemove }, ref) => {
  const place = (e: React.MouseEvent<SVGSVGElement>) => {
    if (disabled) return;
    const svg = e.currentTarget, ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(ctm.inverse());
    const spot = spotFor(built, p.x, p.y);
    if (spot) onPlace(spot);
  };
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} width={SCENE_W} height={SCENE_H}
      role="group" aria-label={`Build scene: tap to put ${objectWord} in`} data-build-scene={objectWord}
      className={`h-auto max-w-full rounded-xl ${disabled ? '' : 'cursor-pointer'}`} onClick={place}>
      <LuminaPlace place={placeFor(emoji)} w={SCENE_W} h={SCENE_H} />
      {built.map((b, i) => (
        <g key={`${b.x},${b.y}`} data-built-index={i} role="button" aria-label={`Take out ${objectWord} ${i + 1}`}
          onClick={(e) => { e.stopPropagation(); if (!disabled) onRemove(i); }} style={{ cursor: disabled ? 'default' : 'pointer' }}>
          <LuminaDrawnSvg set={drawn} emoji={emoji} x={b.x} y={b.y} size={OBJ} lift className="select-none"
            style={{ fontFamily: '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif' }} />
          {tags && (
            <g data-aid="tag">
              <circle cx={b.x + OBJ / 2 - 4} cy={b.y - OBJ / 2 + 4} r={9} fill="#f97316" />
              <text x={b.x + OBJ / 2 - 4} y={b.y - OBJ / 2 + 4} fontSize={11} fill="white" fontWeight="bold"
                textAnchor="middle" dominantBaseline="central">{i + 1}</text>
            </g>
          )}
        </g>
      ))}
    </svg>
  );
});
CountingBuildScene.displayName = 'CountingBuildScene';
