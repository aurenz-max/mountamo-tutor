'use client';

import React from 'react';
import { LuminaDrawnSvg } from '../../../ui';
import type { DrawnThing } from '../../../things/things';
import { pieceById, pieceTag, spotsFor, type HabitatAnimal } from './habitatBuild';

/**
 * habitat-diorama's open-build surface (`build_habitat`): bare brown ground under a dark blue sky with the animal in
 * the middle. The learner's pieces fill fixed spots (weather in the sky, the rest on the ground), so no two overlap;
 * tapping a piece takes it out. One svg, so the build layer's picture (`svgPicture`) is exactly what the learner sees.
 * The animal, the sky and the ground are scenery; the piece tags (a lever) are `data-aid` and stay out of the picture.
 */
const W = 480;
const H = 320;
const HORIZON = H * 0.45;
/** Marks in the bare soil. Nothing here may look like a piece: no grass, stones or water. */
const FURROWS = [[24, 176, 40], [96, 214, 34], [40, 262, 52], [150, 292, 44], [318, 184, 36], [392, 226, 46], [300, 268, 40], [420, 298, 38]] as const;

export const HabitatBuildScene = React.forwardRef<SVGSVGElement, {
  animal: HabitatAnimal;
  placed: readonly string[];
  /** The piece-tags lever: under each piece, what it gives this animal. */
  tags: boolean;
  /** From `drawnSet`, for the animal and every piece it is offered. */
  drawn: ReadonlyMap<string, DrawnThing> | null;
  disabled: boolean;
  onRemove: (index: number) => void;
}>(({ animal, placed, tags, drawn, disabled, onRemove }, ref) => (
  <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H}
    role="group" aria-label={`The ${animal.name}'s habitat`} data-build-scene="habitat-diorama"
    className="h-auto w-full max-w-[560px] rounded-2xl">
    <defs>
      <linearGradient id="hb-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1a3a" /><stop offset="1" stopColor="#2b4a7a" /></linearGradient>
      <linearGradient id="hb-soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6f5338" /><stop offset="0.25" stopColor="#523c28" /><stop offset="1" stopColor="#2c2016" /></linearGradient>
    </defs>
    <rect width={W} height={HORIZON + 12} fill="url(#hb-sky)" />
    <path d={`M0 ${HORIZON + 6} Q ${W * 0.28} ${HORIZON - 10} ${W * 0.55} ${HORIZON + 2} T ${W} ${HORIZON - 2} V ${H} H 0 Z`} fill="url(#hb-soil)" />
    <path d={`M0 ${HORIZON + 6} Q ${W * 0.28} ${HORIZON - 10} ${W * 0.55} ${HORIZON + 2} T ${W} ${HORIZON - 2}`} fill="none" stroke="#b98f63" strokeOpacity={0.7} strokeWidth={2} />
    {FURROWS.map(([x, y, w]) => <path key={`${x}-${y}`} d={`M${x} ${y} q ${w / 2} -5 ${w} 0`} fill="none" stroke="#a37b52" strokeOpacity={0.35} strokeWidth={2} strokeLinecap="round" />)}
    <ellipse cx={240} cy={212} rx={62} ry={9} fill="#120b06" opacity={0.45} />
    <g data-scenery="animal" aria-hidden="true"><LuminaDrawnSvg set={drawn} emoji={animal.emoji} x={240} y={172} size={64} grow={1.3} lift /></g>
    {spotsFor(placed).map((spot, i) => {
      const id = placed[i], piece = pieceById(id);
      if (!piece || !spot) return null;
      return (
        <React.Fragment key={`${id}-${i}`}>
          {/* The circle is the hit area: a tap takes the piece out. */}
          <circle cx={spot.x} cy={spot.y} r={30} fill="#0f172a" fillOpacity={0.35} stroke="#94a3b8" strokeOpacity={0.4}
            role="button" aria-label={`Take out ${piece.name}`} data-pip-object={`piece-${i}`} data-piece={id}
            onClick={() => { if (!disabled) onRemove(i); }} style={{ cursor: disabled ? 'default' : 'pointer' }} />
          <g pointerEvents="none" aria-hidden="true"><LuminaDrawnSvg set={drawn} emoji={piece.emoji} x={spot.x} y={spot.y} size={34} grow={1.2} lift /></g>
          <text x={spot.x} y={spot.y + 40} fontSize={12} fill="#e2e8f0" textAnchor="middle" pointerEvents="none"
            aria-hidden="true">{piece.name}</text>
          {tags && (
            <text data-aid="piece-tag" data-lever="piece-tag" x={spot.x} y={spot.y - 38} fontSize={11} fontWeight="bold"
              fill="#fbbf24" textAnchor="middle" pointerEvents="none">{pieceTag(animal, id)}</text>
          )}
        </React.Fragment>
      );
    })}
  </svg>
));
HabitatBuildScene.displayName = 'HabitatBuildScene';
