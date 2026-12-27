// @vitest-environment jsdom
/**
 * ConceptCardGrid: after the child opens every card, a "which card?" round asks which card each clue belongs to
 * (PRINCIPLES.md principle 1), at both bands. The clue comes from the card's own content with its name taken out.
 * A tap judges itself: right moves on by itself, a miss shows the right card and waits for Next. The record says
 * what was chosen. PRE: the tutor reads the clue ([CARD_ROUND_ASK]) and the child taps a picture.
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
vi.mock('../service/lessonApi', () => ({ drawPicture: vi.fn(async () => null) }));
const submitResult = vi.fn();
vi.mock('../evaluation', () => ({
  usePrimitiveEvaluation: () => ({ submitResult, hasSubmitted: false }),
}));

import ConceptCardGrid from './ConceptCardGrid';
import type { ConceptCardData } from '../types';

const card = (title: string, definition: string, emoji: string, grade: string): ConceptCardData => ({
  title, subheading: '', definition, originStory: '', conceptElements: [{ label: 'Part', detail: 'a part', type: 'primary' }],
  timelineContext: 'Today', curiosityNote: `${title} fact.`, visualPrompt: title, themeColor: '#22d3ee', gradeLevel: grade, cardEmoji: emoji,
});
const cards = (grade: string) => [
  card('Cow', 'A cow says moo and gives milk.', '🐄', grade),
  card('Pig', 'A pig rolls in the mud.', '🐖', grade),
  card('Hen', 'A hen lays eggs in a nest.', '🐔', grade),
];

const msgs = (tag: string) => sendText.mock.calls.map((c) => String(c[0])).filter((m) => m.startsWith(tag));
const choiceButtons = () => Array.from(screen.getByRole('group', { name: 'Choices' }).querySelectorAll('button'));
const choice = (cardIndex: number) => choiceButtons().find(b => b.getAttribute('data-choice') === String(cardIndex))!;
/** Opens every card (each card's root is the click target), then starts the round. */
const openAll = (container: HTMLElement) => {
  container.querySelectorAll('.perspective-1000').forEach(el => fireEvent.click(el));
};

describe('ConceptCardGrid standard (reader grade)', () => {
  beforeEach(() => { sendText.mockClear(); submitResult.mockClear(); vi.useFakeTimers(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('offers the round only after every card is opened', () => {
    const { container } = render(<ConceptCardGrid data={{ cards: cards('3') }} />);
    expect(screen.queryByLabelText('Which card is it?')).toBeNull();
    const roots = container.querySelectorAll('.perspective-1000');
    fireEvent.click(roots[0]); fireEvent.click(roots[1]);
    expect(screen.queryByLabelText('Which card is it?')).toBeNull();
    fireEvent.click(roots[2]);
    expect(screen.getByLabelText('Which card is it?')).toBeTruthy();
  });

  it('asks with the name masked, judges the tap itself and records what was chosen', () => {
    const { container } = render(<ConceptCardGrid data={{ cards: cards('3') }} />);
    openAll(container);
    fireEvent.click(screen.getByLabelText('Which card is it?'));
    // The cards are gone while the round asks, so the answer is not on screen.
    expect(container.querySelectorAll('.perspective-1000')).toHaveLength(0);
    expect(screen.getByTestId('card-clue').textContent).toBe('It says moo and gives milk.');
    expect(choiceButtons()).toHaveLength(3);
    expect(screen.queryByText(/^Check$/)).toBeNull();
    for (const b of choiceButtons()) expect((b as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(choice(0)); // right
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.getByTestId('card-clue').textContent).toBe('It rolls in the mud.');

    fireEvent.click(choice(2)); // wrong: Hen for the pig clue
    expect(screen.getByTestId('card-clue').textContent).toBe('A pig rolls in the mud.'); // the right answer shows
    act(() => { vi.advanceTimersByTime(5000); });
    expect(screen.getByTestId('card-clue').textContent).toBe('A pig rolls in the mud.'); // waits for Next
    fireEvent.click(screen.getByLabelText('Next clue'));

    fireEvent.click(choice(2)); // right
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.getByText('2 / 3')).toBeTruthy();
    expect(submitResult).toHaveBeenCalledTimes(1);
    const [success, score, metrics] = submitResult.mock.calls[0];
    expect(metrics).toMatchObject({ type: 'concept-card-grid', totalCards: 3, cardsOpened: 3, cluesAsked: 3, correct: 2 });
    expect(metrics.answers[1]).toMatchObject({ cardIndex: 1, title: 'Pig', chosenIndex: 2, correct: false, clueFrom: 'definition' });
    expect(score).toBe(67);
    expect(success).toBe(false);
    expect(msgs('[CARD_ROUND')).toHaveLength(0); // readers read the clue themselves
  });
});

describe('ConceptCardGrid @ PRE (kindergarten)', () => {
  beforeEach(() => { sendText.mockClear(); submitResult.mockClear(); vi.useFakeTimers(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it('the tutor reads a clue without the name; the child taps a picture and hears the answer after', () => {
    const { container } = render(<ConceptCardGrid data={{ cards: cards('K') }} />);
    openAll(container);
    expect(msgs('[CARD_READ_ALOUD]')).toHaveLength(3); // each card read on opening, through the grid's tutor
    fireEvent.click(screen.getByLabelText('Which card is it?'));
    expect(screen.queryByTestId('card-clue')).toBeNull(); // nothing to read
    const ask = msgs('[CARD_ROUND_ASK]');
    expect(ask).toHaveLength(1);
    expect(ask[0]).toContain('It says moo and gives milk.');
    expect(ask[0]).not.toMatch(/cow/i);
    expect(choiceButtons().every(b => /^Picture \d$/.test(b.getAttribute('aria-label') || ''))).toBe(true);
    expect(msgs('[CARD_ROUND_REVEAL]')).toHaveLength(0);
    fireEvent.click(choice(0));
    expect(msgs('[CARD_ROUND_REVEAL]')[0]).toContain('It is Cow!');
    act(() => { vi.advanceTimersByTime(4000); });
    expect(msgs('[CARD_ROUND_ASK]').at(-1)).toContain('It rolls in the mud.');
  });
});
