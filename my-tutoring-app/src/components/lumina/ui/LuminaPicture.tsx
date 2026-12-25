'use client';

import React from 'react';
import type { Moves } from '../things/moving';
import type { PictureSet } from '../utils/pictures';
import { LuminaDrawn } from './LuminaDrawn';
import { LuminaMoves } from './LuminaMoves';

export interface LuminaPictureProps {
  /** From `usePictureSet`, for all the pictures on screen together. */
  set: PictureSet;
  word: string;
  /** Shown when the library has no picture for the whole set. */
  emoji: string;
  /** Text size of the emoji, such as "text-4xl". */
  emojiSize: string;
  /** Size of the picture box, such as "h-32 w-48". */
  className?: string;
  /** The question is done: a drawing that can move does so now. Before that it stays still, so the child can think. `'by-itself'`: there is no question, and this is the main picture. */
  moves?: Moves;
}

/** A thing the child looks at: its stored picture, or Lumina's drawing of its emoji, or the emoji. The word is never in the page's text, because it is often the answer. */
export const LuminaPicture: React.FC<LuminaPictureProps> = ({ set, word, emoji, emojiSize, className = 'h-32 w-48', moves = false }) => {
  if (set.state === 'pictures') {
    const moving = moves ? set.movingOf?.(word, moves) : undefined;
    const still = <img src={set.srcOf(word)} alt="" draggable={false} data-picture={set.formOf(word)}
      className={`${moving ? 'h-full w-full' : `${className} mx-auto`} max-w-full select-none ${set.formOf(word) === 'photo' ? 'rounded-lg object-cover' : 'object-contain'}`} />;
    if (!moving) return still;
    // The moving form is placed by the drawing's own box, which is the largest of its shape in this one.
    return (
      <span className={`${className} mx-auto flex max-w-full items-center justify-center`} style={{ containerType: 'size' }}>
        <LuminaMoves moving={moving} wants style={{ width: `min(100cqw, ${100 * moving.ratio}cqh)`, aspectRatio: moving.ratio }}>{still}</LuminaMoves>
      </span>
    );
  }
  // The emoji keeps its place while the set is being looked up, so nothing on the card moves.
  return <span className={`${emojiSize} ${set.state === 'waiting' ? 'opacity-0' : ''}`}><LuminaDrawn set={set.state === 'emoji' ? set.drawn ?? null : null} emoji={emoji} word={word} grow={1.3} moves={moves} /></span>;
};
