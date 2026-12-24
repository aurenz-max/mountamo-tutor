'use client';

import React, { useState } from 'react';
import type { PictureSet } from '../utils/pictures';
import { LuminaDrawn } from './LuminaDrawn';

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
  /** The question is done: a drawing that can move does so now. Before that it stays still, so the child can think. */
  moves?: boolean;
}

/** A thing the child looks at: its stored picture, or Lumina's drawing of its emoji, or the emoji. The word is never in the page's text, because it is often the answer. */
export const LuminaPicture: React.FC<LuminaPictureProps> = ({ set, word, emoji, emojiSize, className = 'h-32 w-48', moves = false }) => {
  /** The moving file that has arrived; the still one stays until then. */
  const [ready, setReady] = useState('');
  if (set.state === 'pictures') {
    const moving = moves ? set.movingOf?.(word) : undefined, alive = !!moving && ready === moving;
    const look = `max-w-full select-none ${set.formOf(word) === 'photo' ? 'rounded-lg object-cover' : 'object-contain'}`;
    const still = <img src={set.srcOf(word)} alt="" draggable={false} data-picture={set.formOf(word)}
      className={`${moving ? `h-full w-full transition-opacity duration-300 ${alive ? 'opacity-0' : ''}` : `${className} mx-auto`} ${look}`} />;
    if (!moving) return still;
    return (
      <span className={`${className} relative mx-auto block max-w-full`}>
        {still}
        <img src={moving} alt="" draggable={false} data-picture="moving" onLoad={() => setReady(moving)}
          className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${alive ? '' : 'opacity-0'} ${look}`} />
      </span>
    );
  }
  // The emoji keeps its place while the set is being looked up, so nothing on the card moves.
  return <span className={`${emojiSize} ${set.state === 'waiting' ? 'opacity-0' : ''}`}><LuminaDrawn set={set.state === 'emoji' ? set.drawn ?? null : null} emoji={emoji} word={word} grow={1.3} /></span>;
};
