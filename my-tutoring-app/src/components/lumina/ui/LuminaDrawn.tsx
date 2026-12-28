'use client';

import React, { useState } from 'react';
import { movingFile, type Moves } from '../things/moving';
import { drawnSet, drawnThing, type DrawnThing } from '../things/things';
import { LuminaMoves } from './LuminaMoves';

export interface LuminaDrawnProps {
  /** From `drawnSet`, for everything on screen together. Null shows the emoji. */
  set: ReadonlyMap<string, DrawnThing> | null;
  emoji: string;
  /** The word this picture stands for, where the word is the lesson. */
  word?: string;
  /** How much larger than the emoji the drawing is, where its box has room. Real detail needs more of it than a face does. */
  grow?: number;
  /** A pale rim, for a counted thing or a dark one. */
  lift?: boolean;
  /** Lets it move, if its drawing can: the main picture `'by-itself'`, or an answer the child has found. Never one to choose or count. Not inside an <svg>. */
  moves?: Moves;
}

/** A pale rim close round a drawing, so a dark or thin thing (a fish, a butterfly) is easy to find and count on a deep background. */
const LIFT = 'brightness(1.15) drop-shadow(0 0 1px #fff) drop-shadow(0 0 4px rgba(255,255,255,0.5))';

/** Words no emoji shows. The emoji an activity uses instead is a near miss (a person sitting on a mat), but the library has the thing itself. */
const STAND_INS: Record<string, string[]> = {
  mat: ['🧘'], rug: ['🧶'], wig: ['💇', '👩'], jam: ['🍓', '🍯', '🫙'], lid: ['🫙'], bun: ['🍞'], mop: ['🧹'], pan: ['🍳'], cup: ['☕'], igloo: ['🧊'],
};
const thingFor = (set: LuminaDrawnProps['set'], emoji: string, word = '') => {
  const name = word.trim().toLowerCase(), own = set && STAND_INS[name]?.includes(emoji) ? drawnThing(`:${name}`) : null;
  // A drawing asked for by name (":excavator") has no emoji to fall back to: it is drawn even where the set as a whole is not.
  return own ?? set?.get(emoji) ?? (emoji.startsWith(':') ? drawnThing(emoji) : undefined);
};

/**
 * A thing in an activity: Lumina's drawing of it, or its emoji. It is as large as the text around it, so it goes exactly
 * where the emoji was. Inside an <svg>, use `LuminaDrawnSvg`.
 */
export const LuminaDrawn: React.FC<LuminaDrawnProps> = ({ set, emoji, word, grow = 1, lift = false, moves = false }) => {
  const [failed, setFailed] = useState(false), thing = failed ? undefined : thingFor(set, emoji, word);
  if (!thing) return <>{emoji}</>;
  const moving = movingFile(thing.id, 'thing', moves), size = { width: `${thing.w * grow}em`, height: `${thing.h * grow}em` };
  const still = <img src={thing.src} alt={emoji} draggable={false} data-thing={thing.id} onError={() => setFailed(true)}
    className="pointer-events-none inline-block max-w-none select-none align-middle" style={{ ...(moving ? { width: '100%', height: '100%' } : size), ...(lift ? { filter: LIFT } : {}) }} />;
  return moving ? <LuminaMoves moving={moving} wants className="align-middle" style={size}>{still}</LuminaMoves> : still;
};

/**
 * `drawnSet` for an activity that knows more than its emoji say: 🚂 stands for a freight train here, so it shows ours.
 * `named` gives a drawing's name for an emoji ("🚂": ":freight-train"); the rest find their own. Still all or none.
 */
export function drawnSetAs(emoji: readonly string[], named: Readonly<Record<string, string>>): ReadonlyMap<string, DrawnThing> | null {
  const set = drawnSet(emoji.map(e => named[e] ?? e));
  return set && new Map(emoji.map(e => [e, set.get(named[e] ?? e)!]));
}

const PICTOGRAPH = '\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})*(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})*)*';
/** Every emoji in a piece of text, whole ones: a joined emoji is one. For the `drawnSet` of text that carries pictures. */
export const emojiIn = (text: string): string[] => text.match(new RegExp(PICTOGRAPH, 'gu')) ?? [];

/** Text that has pictures in it ("Each 🧸 stands for 5", "🍎🍎🍎"): the words stay, the pictures are drawn. */
export const LuminaDrawnText: React.FC<{ text: string } & Omit<LuminaDrawnProps, 'emoji'>> = ({ text, ...drawing }) => {
  if (!drawing.set) return <>{text}</>;
  return <>{text.split(new RegExp(`(${PICTOGRAPH})`, 'gu')).map((part, i) => (i % 2 ? <LuminaDrawn key={i} {...drawing} emoji={part} /> : part))}</>;
};

/** The same inside an <svg>, centred on (x, y). `size` is the emoji's font size. `lift` gives a drawing its pale rim. */
export const LuminaDrawnSvg: React.FC<LuminaDrawnProps & { x: number; y: number; size: number; className?: string; style?: React.CSSProperties }> =
  ({ set, emoji, word, grow = 1, x, y, size, lift = false, className = 'select-none pointer-events-none', style }) => {
    const [failed, setFailed] = useState(false), thing = failed ? undefined : thingFor(set, emoji, word);
    if (!thing) return <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={size} data-drawn-size={size} className={className} style={style}>{emoji}</text>;
    const w = thing.w * size * grow, h = thing.h * size * grow;
    return <image href={thing.src} data-thing={thing.id} data-drawn-size={size} x={x - w / 2} y={y - h / 2} width={w} height={h} onError={() => setFailed(true)} className={className}
      style={lift ? { filter: LIFT, ...style } : style} />;
  };

/**
 * A small picture beside words: a mode's badge, a title, a button, a summary row. Each picture in `text` is our drawing
 * when the library has one (PRINCIPLES.md 7), else its emoji; any words in `text` stay. For things a child counts or
 * compares together, use `LuminaDrawn` with one `drawnSet` for all of them instead.
 */
export const LuminaIcon: React.FC<{ text?: string | null; grow?: number }> = ({ text, grow = 1.3 }) => {
  if (!text) return null;
  return <>{text.split(new RegExp(`(${PICTOGRAPH})`, 'gu')).map((part, i) => (i % 2 ? <LuminaDrawn key={i} set={drawnSet([part])} emoji={part} grow={grow} /> : part))}</>;
};
