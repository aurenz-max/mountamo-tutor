// @vitest-environment jsdom
import React from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { drawnSet } from '../things/things';
import { LuminaDrawn } from './LuminaDrawn';

const shown = (emoji: string, word?: string, set = drawnSet([emoji])) =>
  render(<LuminaDrawn set={set} emoji={emoji} word={word} />).container;

describe('a word no emoji shows', () => {
  it.each([['mat', '🧘'], ['rug', '🧶'], ['wig', '💇'], ['jam', '🍓'], ['jam', '🍯'], ['lid', '🫙'], ['pan', '🍳']])('%s is drawn as itself, not as its stand-in %s', (word, emoji) => {
    expect(shown(emoji, word).querySelector('img')?.dataset.thing).toBe(word);
    expect(shown(emoji).querySelector('img')?.dataset.thing).not.toBe(word);
  });

  it('stays an emoji while the page does', () => {
    expect(shown('🧘', 'mat', null).textContent).toBe('🧘');
  });
});
