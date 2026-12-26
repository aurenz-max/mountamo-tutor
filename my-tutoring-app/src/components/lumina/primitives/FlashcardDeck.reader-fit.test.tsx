// @vitest-environment jsdom
/**
 * FlashcardDeck: the child answers each card before it turns over (PRINCIPLES.md principle 1), at both bands.
 * PRE (kindergarten): auto-start, no printed question, the tutor reads a clue with the word taken out
 * ([FLASHCARD_ASK]), the child taps one of three pictures, the card turns and is read aloud
 * ([FLASHCARD_READ_ALOUD]). Reader grades: the term is printed and the child taps its meaning. A miss shows the
 * meaning, waits for Next and comes back once; the record says what was chosen, not what the child claimed.
 */
import React from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const sendText = vi.fn<(m: string, opts?: unknown) => void>();
vi.mock('../hooks/useLuminaAI', () => ({
  useLuminaAI: () => ({ sendText, isConnected: true }),
}));

vi.mock('../utils/SoundManager', () => ({
  SoundManager: {
    tap: vi.fn(), toggle: vi.fn(), select: vi.fn(), pop: vi.fn(),
    playCorrect: vi.fn(), playIncorrect: vi.fn(),
    isEnabled: () => false, getVolume: () => 1, play: vi.fn(),
  },
}));

const submitResult = vi.fn();
vi.mock('../evaluation', () => ({
  usePrimitiveEvaluation: () => ({ submitResult, hasSubmitted: false }),
}));

import FlashcardDeck from './FlashcardDeck';
import type { FlashcardDeckData } from '../types';

const makeData = (over: Partial<FlashcardDeckData> = {}): FlashcardDeckData => ({
  title: 'Farm Animals',
  description: 'Study farm animals.',
  gradeLevel: 'K',
  cards: [
    { id: '1', term: 'Cow', definition: 'A cow says moo.', category: 'Animals', cardEmoji: '🐄' },
    { id: '2', term: 'Pig', definition: 'A pig says oink.', category: 'Animals', cardEmoji: '🐖' },
    { id: '3', term: 'Hen', definition: 'A hen lays eggs.', category: 'Animals', cardEmoji: '🐔' },
  ],
  ...over,
});

const msgs = (tag: string) => sendText.mock.calls.map((c) => String(c[0])).filter((m) => m.startsWith(tag));
const choiceButtons = () => screen.getAllByRole('group', { name: 'Choices' })[0].querySelectorAll('button');
const ID: Record<string, string> = { '🐄': '1', '🐖': '2', '🐔': '3' };
/** The choice button for a card, by its picture (PRE) or its meaning (reader). */
const choiceFor = (text: string) => Array.from(choiceButtons()).find(b => b.getAttribute('data-choice') === ID[text] || b.getAttribute('aria-label') === text)!;

describe('FlashcardDeck @ PRE (kindergarten)', () => {
  beforeEach(() => { sendText.mockClear(); submitResult.mockClear(); vi.useFakeTimers(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('auto-starts with three picture choices and a spoken clue that leaves the word out', () => {
    render(<FlashcardDeck data={makeData()} />);
    expect(screen.queryByText(/Start/i)).toBeNull();
    expect(choiceButtons()).toHaveLength(3);
    const ask = msgs('[FLASHCARD_ASK]');
    expect(ask).toHaveLength(1);
    expect(ask[0]).toContain('It says moo.');
    expect(ask[0]).not.toMatch(/cow/i);
    expect(msgs('[FLASHCARD_READ_ALOUD]')).toHaveLength(0); // nothing read before the tap
  });

  it('a right tap turns the card, reads it aloud and moves on by itself', () => {
    render(<FlashcardDeck data={makeData()} />);
    fireEvent.click(choiceFor('🐄'));
    expect(msgs('[FLASHCARD_READ_ALOUD]')[0]).toContain('A cow says moo.');
    act(() => { vi.advanceTimersByTime(4000); });
    expect(msgs('[FLASHCARD_ASK]').at(-1)).toContain('It says oink.');
  });

  it('a miss waits for Next, and the card comes back once at the end', () => {
    render(<FlashcardDeck data={makeData()} />);
    fireEvent.click(choiceFor('🐖')); // wrong for the cow card
    act(() => { vi.advanceTimersByTime(5000); });
    expect(msgs('[FLASHCARD_ASK]')).toHaveLength(1); // did not move on by itself
    fireEvent.click(screen.getByLabelText('Next card'));
    fireEvent.click(choiceFor('🐖')); act(() => { vi.advanceTimersByTime(4000); });
    fireEvent.click(choiceFor('🐔')); act(() => { vi.advanceTimersByTime(4000); });
    expect(msgs('[FLASHCARD_ASK]').at(-1)).toContain('It says moo.'); // the cow card again
    fireEvent.click(choiceFor('🐄')); act(() => { vi.advanceTimersByTime(4000); });
    expect(screen.getByText('🎉')).toBeTruthy();
    expect(submitResult).toHaveBeenCalledTimes(1);
    const [success, score, metrics] = submitResult.mock.calls[0];
    expect(metrics).toMatchObject({ type: 'flashcard-deck', totalCards: 3, firstTryCorrect: 2, missedCards: 1, rightOnReturn: 1 });
    expect(score).toBe(67);
    expect(success).toBe(false);
  });

  it('choices stay tappable while the tutor talks (no waiting on the voice)', () => {
    render(<FlashcardDeck data={makeData()} />);
    for (const b of Array.from(choiceButtons())) expect((b as HTMLButtonElement).disabled).toBe(false);
  });
});

describe('FlashcardDeck standard (reader grade)', () => {
  beforeEach(() => { sendText.mockClear(); submitResult.mockClear(); vi.useFakeTimers(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('prints the term and asks for its meaning; never voices', () => {
    render(<FlashcardDeck data={makeData({ gradeLevel: '5' })} />);
    fireEvent.click(screen.getByText('Start'));
    expect(screen.getAllByText('Cow').length).toBeGreaterThan(0);
    expect(choiceFor('A cow says moo.')).toBeTruthy();
    expect(choiceButtons()).toHaveLength(3);
    expect(screen.queryByLabelText('I know this')).toBeNull(); // no self-marking
    fireEvent.click(choiceFor('A cow says moo.'));
    act(() => { vi.advanceTimersByTime(2000); });
    expect(msgs('[FLASHCARD')).toHaveLength(0);
  });

  it('a two-card deck still asks, with two choices', () => {
    const data = makeData({ gradeLevel: '3' });
    data.cards = data.cards.slice(0, 2);
    render(<FlashcardDeck data={data} />);
    fireEvent.click(screen.getByText('Start'));
    expect(choiceButtons()).toHaveLength(2);
  });
});
