'use client';

import React from 'react';
import type { PictureSet } from '../utils/pictures';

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
}

/** A thing the child looks at: its stored picture, or its emoji. The word is never in the page's text, because it is often the answer. */
export const LuminaPicture: React.FC<LuminaPictureProps> = ({ set, word, emoji, emojiSize, className = 'h-32 w-48' }) => {
  if (set.state === 'pictures') {
    return <img src={set.srcOf(word)} alt="" draggable={false} data-picture={set.formOf(word)}
      className={`${className} mx-auto max-w-full select-none ${set.formOf(word) === 'photo' ? 'rounded-lg object-cover' : 'object-contain'}`} />;
  }
  // The emoji keeps its place while the set is being looked up, so nothing on the card moves.
  return <span className={`${emojiSize} ${set.state === 'waiting' ? 'opacity-0' : ''}`}>{emoji}</span>;
};
