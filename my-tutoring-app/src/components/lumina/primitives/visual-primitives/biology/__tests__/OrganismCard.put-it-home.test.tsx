// @vitest-environment jsdom
/**
 * OrganismCard: Put it home (PRINCIPLES.md principle 1). Before the card says where the organism lives and what it
 * eats, the child drags it onto its home from three, then its food from three (a tap on a place works too). Keyed by
 * the card's own habitat and diet; judged on the drop; the record says what the child chose and how.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { installPointerEvent, rect } from '../../../profile-acts/testPointer';

const sendText = vi.fn();
vi.mock('../../../../hooks/useLuminaAI', () => ({
  useLuminaAI: () => ({ sendText, isAudioPlaying: false, isConnected: true }),
}));
vi.mock('../../../../utils/SoundManager', () => ({
  SoundManager: new Proxy({}, { get: () => vi.fn() }),
}));
const submitResult = vi.fn();
vi.mock('../../../../evaluation', () => ({
  usePrimitiveEvaluation: () => ({ submitResult, hasSubmitted: false }),
}));

import OrganismCard, { type OrganismCardData } from '../OrganismCard';

const frog = (over: Partial<OrganismCardData> = {}): OrganismCardData => ({
  organism: { commonName: 'Frog', kingdom: 'Animalia', imagePrompt: '' },
  attributes: { habitat: 'Ponds, lakes and wet meadows', diet: 'Insects, worms and spiders', locomotion: 'Hopping and swimming', lifespan: 'About 10 years', size: '7 cm long' },
  funFact: 'A frog drinks through its skin.',
  gradeBand: 'K-2',
  visibleFields: ['habitat', 'diet', 'size', 'locomotion', 'funFact'],
  instanceId: 'frog-1',
  ...over,
});
const g4 = () => frog({ gradeBand: '3-5' });
const sent = () => sendText.mock.calls.map((c) => String(c[0]));
const choice = (id: string) => document.querySelector(`[data-choice="${id}"]`) as HTMLButtonElement;
const choices = () => Array.from(document.querySelectorAll('[data-choice]')).map((b) => b.getAttribute('data-choice'));

beforeEach(() => {
  installPointerEvent();
  // Lay the three places out side by side, 100px wide each, below the token.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const id = this.getAttribute('data-choice');
    if (!id) return rect(0, 0, 0, 0);
    const i = choices().indexOf(id);
    return rect(i * 100, 200, 100, 100);
  });
  sendText.mockClear();
  submitResult.mockClear();
  vi.useFakeTimers();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('OrganismCard: Put it home', () => {
  it('asks home first, with three places from the library, and hides where it lives and what it eats', () => {
    render(<OrganismCard data={g4()} />);
    expect(screen.getByText('Where does the Frog live? Drag it to its home.')).toBeTruthy();
    expect(choices()).toHaveLength(3);
    expect(choices()).toContain('pond');
    expect(screen.queryByText('Ponds, lakes and wet meadows')).toBeNull();
    expect(screen.queryByText('Insects, worms and spiders')).toBeNull();
    for (const id of choices()) expect(choice(id!).disabled).toBe(false); // never locked while the tutor talks
  });

  it('dragging the frog onto its home judges itself, shows the habitat, then asks for food; the record says how', () => {
    render(<OrganismCard data={g4()} />);
    const token = screen.getByTestId('home-token');
    const pond = choices().indexOf('pond');
    fireEvent.pointerDown(token, { clientX: 150, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(token, { clientX: pond * 100 + 50, clientY: 250, pointerId: 1 });
    fireEvent.pointerUp(token, { clientX: pond * 100 + 50, clientY: 250, pointerId: 1 });
    expect(screen.getAllByText('Ponds, lakes and wet meadows').length).toBeGreaterThan(0);
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.getByText('What does the Frog eat? Drag it to its food.')).toBeTruthy();
    const wrong = choices().find((id) => id !== 'insects')!;
    fireEvent.click(choice(wrong)); // a tap counts too
    expect(screen.getAllByText('Insects, worms and spiders').length).toBeGreaterThan(0);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(submitResult).not.toHaveBeenCalled(); // a miss waits for the child
    fireEvent.click(screen.getByLabelText('Next'));
    expect(submitResult).toHaveBeenCalledTimes(1);
    const [success, score, metrics] = submitResult.mock.calls[0];
    expect(success).toBe(false);
    expect(score).toBe(50);
    expect(metrics).toMatchObject({
      type: 'organism-card', organismName: 'Frog', questions: 2, correct: 1,
      answers: [
        { kind: 'home', answerId: 'pond', chosenId: 'pond', correct: true, how: 'drag', fieldText: 'Ponds, lakes and wet meadows' },
        { kind: 'food', answerId: 'insects', chosenId: wrong, correct: false, how: 'tap' },
      ],
    });
    expect(screen.queryByTestId('put-it-home')).toBeNull();
  });

  it('a drop outside every place is not an answer', () => {
    render(<OrganismCard data={g4()} />);
    const token = screen.getByTestId('home-token');
    fireEvent.pointerDown(token, { clientX: 150, clientY: 50, pointerId: 1 });
    fireEvent.pointerUp(token, { clientX: 900, clientY: 900, pointerId: 1 });
    expect(screen.queryByText('Ponds, lakes and wet meadows')).toBeNull();
    expect(screen.getByTestId('home-token')).toBeTruthy();
  });

  it('a pre-reader sees pictures only and hears each question, never the answer', () => {
    const { container } = render(<OrganismCard data={frog()} />);
    expect(container.textContent).not.toMatch(/Where does/);
    expect(container.textContent).not.toMatch(/A pond or river/);
    const ask = sent().find((m) => m.startsWith('[HOME_ASK]'))!;
    expect(ask).toMatch(/Where does the Frog live\?/);
    expect(ask).not.toMatch(/pond|lake/i);
    expect(sent().find((m) => m.startsWith('[ORGANISM_ORIENT]'))).not.toMatch(/pond|insect/i);
    fireEvent.click(choice('pond'));
    expect(sent().find((m) => m.startsWith('[HOME_REVEAL]'))).toMatch(/The Frog lives in Ponds, lakes and wet meadows/);
    act(() => { vi.advanceTimersByTime(4000); });
    expect(sent().find((m) => m.startsWith('[FOOD_ASK]'))).toBeTruthy();
    fireEvent.click(choice('insects'));
    act(() => { vi.advanceTimersByTime(4000); });
    expect(submitResult.mock.calls[0].slice(0, 2)).toEqual([true, 100]);
  });

  it('with neither field keyable there is no act and nothing is recorded', () => {
    render(<OrganismCard data={g4()} />);
    cleanup();
    const d = g4();
    d.attributes = { ...d.attributes, habitat: 'Many places', diet: 'tiny shrimp called krill' };
    render(<OrganismCard data={d} />);
    expect(screen.queryByTestId('put-it-home')).toBeNull();
    expect(screen.getByText('Many places')).toBeTruthy();
    expect(submitResult).not.toHaveBeenCalled();
  });
});
