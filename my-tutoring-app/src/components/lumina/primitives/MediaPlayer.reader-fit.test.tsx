// @vitest-environment jsdom
/**
 * MediaPlayer as the child meets it: film, question, reward (contract docs/contracts/media-player.md).
 *
 * PRE (gradeLevel 'K'): the tutor reads the film's words, the picture question comes by itself when the film is over, and
 * [MEDIA_CHECK_READ_ALOUD] voices only the question and its choices, so nothing is said twice.
 * Readers (gradeLevel '2'): the words are on the screen, the child opens the question, picks and checks; three tries.
 */
import React from 'react';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const sendText = vi.fn<(m: string, opts?: unknown) => void>();
const live = { isConnected: true, conversation: [] as { role: string; content: string; timestamp: number }[], isAudioPlaying: false };
vi.mock('../hooks/useLuminaAI', () => ({ useLuminaAI: () => ({ sendText, ...live }) }));
const drawPicture = vi.fn(async (_: unknown) => 'data:image/png;base64,AAAA');
vi.mock('../service/lessonApi', () => ({ drawPicture: (r: unknown) => drawPicture(r) }));

const submitEvaluation = vi.fn();
vi.mock('../evaluation', () => ({
  usePrimitiveEvaluation: () => ({
    submitResult: submitEvaluation, hasSubmitted: false, submittedResult: null,
    elapsedMs: 0, resetAttempt: vi.fn(),
  }),
  useEvaluationContext: () => null,
}));

vi.mock('../utils/SoundManager', () => ({
  SoundManager: {
    tap: vi.fn(), select: vi.fn(), pop: vi.fn(),
    playCorrect: vi.fn(), playIncorrect: vi.fn(), playStreak: vi.fn(),
    isEnabled: () => false, getVolume: () => 1, play: vi.fn(),
  },
}));

import MediaPlayer from './MediaPlayer';
import type { MediaPlayerData } from '../types';
import { shownText } from '../components/live-activity/runtime/testing/shownText';

// jsdom has no IntersectionObserver — capture instances to drive visibility.
type IOCallback = (entries: Array<{ isIntersecting: boolean }>) => void;
const observers: Array<{ cb: IOCallback; observed: boolean; disconnected: boolean }> = [];
class MockIntersectionObserver {
  private entry: { cb: IOCallback; observed: boolean; disconnected: boolean };
  constructor(cb: IOCallback) { this.entry = { cb, observed: false, disconnected: false }; observers.push(this.entry); }
  observe() { this.entry.observed = true; }
  unobserve() {}
  disconnect() { this.entry.disconnected = true; }
}
const intersectAll = () => act(() => {
  observers.forEach((o) => { if (o.observed && !o.disconnected) o.cb([{ isIntersecting: true }]); });
});

const makeData = (gradeLevel: string): MediaPlayerData => ({
  title: 'Helpers Around Town',
  description: 'A narrated walkthrough.',
  gradeLevel,
  evalMode: gradeLevel === 'K' ? 'listen_and_look' : 'story_analysis',
  imageResolution: '1K',
  instanceId: 'test-media-player',
  segments: [
    {
      title: 'The Firefighter',
      script: 'Firefighters put out fires. They ride a big red truck.',
      imagePrompt: 'A friendly firefighter next to a red truck',
      audioBase64: null,
      imageUrl: null,
      knowledgeCheck: {
        question: 'What does a firefighter ride?',
        options: ['A red truck', 'A boat', 'A plane'],
        correctOptionIndex: 0,
        explanation: 'Firefighters ride the big red truck.',
        optionEmojis: ['🚒', '⛵', '✈️'],
      },
    },
    {
      title: 'The Doctor',
      script: 'Doctors help us feel better when we are sick.',
      imagePrompt: 'A kind doctor with a stethoscope',
      audioBase64: null,
      imageUrl: null,
      knowledgeCheck: {
        question: 'Who helps us when we are sick?',
        options: ['A doctor', 'A pilot', 'A chef'],
        correctOptionIndex: 0,
        explanation: 'Doctors help sick people.',
        optionEmojis: ['🩺', '🧑‍✈️', '🧑‍🍳'],
      },
    },
  ],
});

const tagged = (tag: string) =>
  sendText.mock.calls.map((c) => String(c[0])).filter((m) => m.startsWith(tag));
const begin = () => fireEvent.click(screen.getByLabelText('Start the story'));
const pass = (seconds: number) => act(() => { vi.advanceTimersByTime(seconds * 1000); });
const film = () => document.querySelector('[data-film]');
const visible = (el: Element | null) => !!el && !el.closest('[hidden]');

beforeEach(() => {
  vi.useFakeTimers();
  observers.length = 0;
  sendText.mockClear();
  submitEvaluation.mockClear();
  drawPicture.mockClear();
  Object.assign(live, { isConnected: true, conversation: [], isAudioPlaying: false });
  vi.stubGlobal('IntersectionObserver', MockIntersectionObserver as unknown as typeof IntersectionObserver);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

/** The firefighter's film: a truck that is the answer, beside a firefighter who is not. */
const withFilm = (gradeLevel: string): MediaPlayerData => {
  const data = makeData(gradeLevel);
  data.segments[0].shots = [
    { line: 'Firefighters put out fires.', view: 'scene', place: 'park', actors: [{ thing: 'firefighter', act: 'stays', size: 'large', count: 1 }] },
    { line: 'They ride a big red truck.', view: 'scene', place: 'park', actors: [{ thing: 'fire-truck', act: 'comes in', size: 'large', count: 1 }, { thing: 'firefighter', act: 'stays', size: 'medium', count: 1 }] },
  ];
  data.segments[0].secrets = ['fire-truck'];
  return data;
};
const onStage = () => Array.from(document.querySelectorAll('[data-actor]'), e => e.getAttribute('data-actor'));

describe('MediaPlayer @ PRE (kindergarten)', () => {
  it('plays the film first, with its words heard and not printed, and no question yet', () => {
    render(<MediaPlayer data={withFilm('K')} />);
    expect(tagged('[READ_ALOUD]')).toHaveLength(0);
    begin();
    expect(tagged('[READ_ALOUD]')).toHaveLength(1);
    expect(tagged('[READ_ALOUD]')[0]).toContain('They ride a big red truck');
    expect(onStage()).toEqual(['firefighter']);
    expect(screen.queryByText(/They ride a big red truck/i)).toBeNull();
    expect(screen.queryByText(/What does a firefighter ride/i)).toBeNull();
  });

  it('brings the question by itself once the film is over, takes the film away, and voices only the question', () => {
    render(<MediaPlayer data={withFilm('K')} />);
    begin();
    pass(30);
    expect(film()).toBeNull();
    expect(screen.getByAltText('🚒')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    intersectAll();
    const read = tagged('[MEDIA_CHECK_READ_ALOUD]');
    expect(read).toHaveLength(1);
    for (const said of ['What does a firefighter ride?', 'A red truck', 'A boat', 'A plane']) expect(read[0]).toContain(said);
    expect(read[0]).not.toContain('They ride a big red truck');
    intersectAll();
    expect(tagged('[MEDIA_CHECK_READ_ALOUD]')).toHaveLength(1);
  });

  it('keeps the thing that is the answer out of the film until it is found', () => {
    render(<MediaPlayer data={withFilm('K')} />);
    begin();
    for (let i = 0; i < 40 && film(); i++) { expect(onStage()).not.toContain('fire-truck'); pass(0.5); }
    expect(film()).toBeNull();
    fireEvent.click(screen.getByAltText('⛵'));
    const retries = tagged('[MEDIA_CHECK_RETRY]');
    expect(retries).toHaveLength(1);
    expect(retries[0]).not.toContain('A red truck');
    fireEvent.click(screen.getByAltText('🚒'));
    expect(tagged('[ANSWER_CORRECT]')).toHaveLength(1);
    pass(2);
    expect(onStage()).toContain('fire-truck');
    expect(screen.getByText(/Firefighters ride the big red truck/i)).toBeTruthy();
    fireEvent.click(screen.getByText('Next →'));
    expect(tagged('[READ_ALOUD]')).toHaveLength(2);
    expect(tagged('[READ_ALOUD]')[1]).toContain('Doctors help us feel better');
  });

  it('watching again does not forgive a wrong tap', () => {
    render(<MediaPlayer data={withFilm('K')} />);
    begin();
    pass(30);
    fireEvent.click(screen.getByAltText('⛵'));
    fireEvent.click(screen.getByText('Watch again'));
    expect(film()).toBeTruthy();
    expect(visible(screen.getByAltText('🚒'))).toBe(false);
    expect(tagged('[READ_ALOUD]')).toHaveLength(2);
    pass(30);
    expect(visible(screen.getByAltText('🚒'))).toBe(true);
    fireEvent.click(screen.getByAltText('🚒'));
    expect(tagged('[ANSWER_CORRECT]')[0]).not.toContain('first try');
  });

  it('prints the words for a grown-up when no tutor is there to read them', () => {
    live.isConnected = false;
    render(<MediaPlayer data={withFilm('K')} />);
    begin();
    expect(screen.getByText(/They ride a big red truck/i)).toBeTruthy();
    pass(30);
    expect(screen.getByAltText('🚒')).toBeTruthy();
  });
});

describe('MediaPlayer follows the voice', () => {
  const lit = () => document.querySelector('[data-now="true"]')?.textContent?.trim();
  it('waits for the tutor to reach the first line, and holds the last shot until the tutor is quiet', () => {
    const data = withFilm('2');
    const { rerender } = render(<MediaPlayer data={data} />);
    begin();
    pass(3);
    expect(lit()).toBe('Firefighters put out fires.');
    Object.assign(live, { isAudioPlaying: true, conversation: [{ role: 'assistant', content: 'Firefighters put out fires. They', timestamp: Date.now() }] });
    rerender(<MediaPlayer data={{ ...data }} />);
    pass(1.5);
    expect(lit()).toBe('Firefighters put out fires.');
    pass(2);
    expect(lit()).toBe('They ride a big red truck.');
    pass(5);
    expect(lit()).toBe('They ride a big red truck.');
    live.isAudioPlaying = false;
    rerender(<MediaPlayer data={{ ...data }} />);
    pass(2);
    expect(lit()).toBeUndefined();
  });
});

describe('MediaPlayer @ Grade 2 (readers)', () => {
  const openQuestion = () => fireEvent.click(screen.getByText(/ready for the question/i));
  const answer = (text: string) => { fireEvent.click(screen.getByText(text)); fireEvent.click(screen.getByText('Check Answer')); };

  it('shows the words, opens the question when asked, and picks nothing beforehand', () => {
    render(<MediaPlayer data={withFilm('2')} />);
    begin();
    expect(screen.getByText(/They ride a big red truck/i)).toBeTruthy();
    pass(60);
    expect(screen.queryByRole('radio')).toBeNull();
    openQuestion();
    expect(film()).toBeNull();
    expect(screen.queryByText(/They ride a big red truck/i)).toBeNull();
    expect(screen.getAllByRole('radio').map(r => r.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false']);
    expect(shownText(document.body)).not.toContain('🚒');
    expect(tagged('[READ_ALOUD]')).toHaveLength(1);
    expect(tagged('[READ_KNOWLEDGE_CHECK]')).toHaveLength(1);
  });

  it('gives three tries, then tells the answer and goes on; submits once at the end', () => {
    render(<MediaPlayer data={withFilm('2')} />);
    begin();
    openQuestion();
    answer('A boat');
    expect(screen.getByText(/Not that one/i).textContent).not.toMatch(/red truck/i);
    answer('A plane');
    answer('A boat');
    expect(screen.getByText(/Here's the answer/i)).toBeTruthy();
    expect(screen.getByText(/A red truck\./)).toBeTruthy();
    expect(tagged('[MAX_ATTEMPTS]')).toHaveLength(1);
    fireEvent.click(screen.getByText('Next →'));
    openQuestion();
    answer('A doctor');
    fireEvent.click(screen.getByText('Finish'));
    expect(submitEvaluation).toHaveBeenCalledTimes(1);
    const [success, score, metrics] = submitEvaluation.mock.calls[0];
    expect([success, score, metrics.skippedSegments, metrics.segmentResults[0].attempts, metrics.segmentResults[1].isCorrect]).toEqual([false, 50, 1, 3, true]);
  });

  it('asks for one picture when nothing in the library fits, and only once the player is in view', async () => {
    render(<MediaPlayer data={makeData('2')} />); // saved before films: no shots
    expect(drawPicture).not.toHaveBeenCalled();
    intersectAll();
    expect(drawPicture).toHaveBeenCalledTimes(1);
    begin();
    expect(drawPicture).toHaveBeenCalledTimes(1);
    await act(async () => { await Promise.resolve(); });
    expect(document.querySelector('[data-picture="drawn"]')).toBeTruthy();
    fireEvent.click(screen.getByText('Watch again'));
    expect(drawPicture).toHaveBeenCalledTimes(1);
  });
});
