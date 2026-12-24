'use client';

import React, { useState } from 'react';
import { drawnThing, type DrawnThing } from '../things/things';

export interface LuminaDrawnProps {
  /** From `drawnSet`, for everything on screen together. Null shows the emoji. */
  set: ReadonlyMap<string, DrawnThing> | null;
  emoji: string;
  /** The word this picture stands for, where the word is the lesson. */
  word?: string;
  /** How much larger than the emoji the drawing is, where its box has room. Real detail needs more of it than a face does. */
  grow?: number;
  /** A pale rim, for things a child counts or has to find on a dark ground. */
  lift?: boolean;
}

/** Words no emoji shows. The emoji an activity uses instead is a near miss (a person sitting on a mat), but the library has the thing itself. */
const STAND_INS: Record<string, string> = { mat: '🧘', rug: '🧶', wig: '💇' };
const thingFor = (set: LuminaDrawnProps['set'], emoji: string, word = '') => {
  const own = set && STAND_INS[word.trim().toLowerCase()] === emoji ? drawnThing(`:${word.trim().toLowerCase()}`) : null;
  return own ?? set?.get(emoji);
};

/**
 * A thing in an activity: Lumina's drawing of it, or its emoji. It is as large as the text around it, so it goes exactly
 * where the emoji was. Inside an <svg>, use `LuminaDrawnSvg`.
 */
export const LuminaDrawn: React.FC<LuminaDrawnProps> = ({ set, emoji, word, grow = 1, lift = false }) => {
  const [failed, setFailed] = useState(false), thing = failed ? undefined : thingFor(set, emoji, word);
  if (!thing) return <>{emoji}</>;
  return <img src={thing.src} alt={emoji} draggable={false} data-thing={thing.id} onError={() => setFailed(true)}
    className="pointer-events-none inline-block max-w-none select-none align-middle" style={{ width: `${thing.w * grow}em`, height: `${thing.h * grow}em`, ...(lift ? { filter: LIFT } : {}) }} />;
};

/** A pale rim close round a drawing, so a dark or thin thing (a fish, a butterfly) is easy to find and count on a deep background. */
const LIFT = 'brightness(1.15) drop-shadow(0 0 1px #fff) drop-shadow(0 0 4px rgba(255,255,255,0.5))';

/** The same inside an <svg>, centred on (x, y). `size` is the emoji's font size. */
export const LuminaDrawnSvg: React.FC<LuminaDrawnProps & { x: number; y: number; size: number; className?: string; style?: React.CSSProperties }> =
  ({ set, emoji, word, grow = 1, x, y, size, lift = false, className = 'select-none pointer-events-none', style }) => {
    const [failed, setFailed] = useState(false), thing = failed ? undefined : thingFor(set, emoji, word);
    if (!thing) return <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={size} data-drawn-size={size} className={className} style={style}>{emoji}</text>;
    const w = thing.w * size * grow, h = thing.h * size * grow;
    return <image href={thing.src} data-thing={thing.id} data-drawn-size={size} x={x - w / 2} y={y - h / 2} width={w} height={h} onError={() => setFailed(true)} className={className}
      style={lift ? { filter: LIFT, ...style } : style} />;
  };
