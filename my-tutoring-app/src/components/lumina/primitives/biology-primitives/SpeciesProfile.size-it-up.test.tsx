// @vitest-environment jsdom
/**
 * SpeciesProfile: Size it up (PRINCIPLES.md principle 1). The child drags the animal to the size they think beside a
 * child figure before the profile shows its size; on release the real size shows, the guess stays, and the record
 * says what the child did. Pre-readers hear the question and never read; readers read it. With no size code can key,
 * there is no act and nothing is recorded.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { installPointerEvent, rect } from '../profile-acts/testPointer';
import { trackOf } from '../profile-acts/sizeItUpModel';

const sendText = vi.fn();
vi.mock('../../hooks/useLuminaAI', () => ({
  useLuminaAI: () => ({ sendText, isAudioPlaying: false, isConnected: true }),
}));
vi.mock('../../utils/SoundManager', () => ({
  SoundManager: new Proxy({}, { get: () => vi.fn() }),
}));
const submitResult = vi.fn();
vi.mock('../../evaluation', () => ({
  usePrimitiveEvaluation: () => ({ submitResult, hasSubmitted: false }),
}));

import SpeciesProfile, { type SpeciesProfileData } from './SpeciesProfile';

const elephant = (over: Partial<SpeciesProfileData> = {}): SpeciesProfileData => ({
  commonName: 'African Elephant',
  scientificName: 'Loxodonta africana',
  gradeBand: '3-5',
  category: 'mammal',
  physicalStats: { height: '3 to 3.3 meters tall', heightComparison: 'Taller than a basketball hoop', weight: '6,000 kilograms' },
  ...over,
});
const sent = () => sendText.mock.calls.map((c) => String(c[0]));
const W = 1000;
const at = (metres: number) => trackOf(metres) * W;

beforeEach(() => {
  installPointerEvent();
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(0, 0, W, 56));
  sendText.mockClear();
  submitResult.mockClear();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('SpeciesProfile: Size it up, reader grade', () => {
  it('asks before the size shows, with the library drawing beside a child figure', () => {
    const { container } = render(<SpeciesProfile data={elephant()} />);
    expect(screen.getByText(/How tall is the African Elephant\?/)).toBeTruthy();
    expect(container.textContent).not.toMatch(/3 to 3\.3 meters/);
    expect(container.textContent).not.toMatch(/basketball hoop/);
    expect(container.textContent).toMatch(/6,000 kilograms/); // weight is not the act
    expect(screen.getByTestId('size-thing').getAttribute('src')).toMatch(/\/things\/elephant/);
    expect(screen.getByTestId('size-child').getAttribute('src')).toMatch(/\/things\/child-standing/);
    expect(screen.getByRole('slider').getAttribute('aria-disabled')).toBe('false'); // never locked while the tutor talks
  });

  it('a drag and release judges itself: close guess, real size shows, guess kept, record says what happened', () => {
    const { container } = render(<SpeciesProfile data={elephant()} />);
    const track = screen.getByRole('slider');
    fireEvent.pointerDown(track, { clientX: at(1), pointerId: 1 });
    fireEvent.pointerMove(track, { clientX: at(2.8), pointerId: 1 });
    expect(submitResult).not.toHaveBeenCalled(); // nothing is judged until the child lets go
    fireEvent.pointerUp(track, { clientX: at(2.8), pointerId: 1 });
    expect(submitResult).toHaveBeenCalledTimes(1);
    const [success, score, metrics] = submitResult.mock.calls[0];
    expect(success).toBe(true);
    expect(score).toBeGreaterThan(80);
    expect(metrics).toMatchObject({ type: 'species-profile', commonName: 'African Elephant', dimension: 'height', trueMetres: 3.15, withinTolerance: true, tolerance: 1.5, sizeSource: 'measure', sizeText: '3 to 3.3 meters tall' });
    expect(metrics.guessMetres).toBeCloseTo(2.8, 1);
    expect(screen.getByText('That is close!')).toBeTruthy();
    expect(screen.getByTestId('size-guess')).toBeTruthy();
    expect(container.textContent).toMatch(/3 to 3\.3 meters tall/);
    expect(container.textContent).toMatch(/basketball hoop/);
    expect(screen.getByRole('slider').getAttribute('aria-disabled')).toBe('true');
  });

  it('a far guess is recorded as a miss, with its ratio', () => {
    render(<SpeciesProfile data={elephant()} />);
    const track = screen.getByRole('slider');
    fireEvent.pointerDown(track, { clientX: at(30), pointerId: 1 });
    fireEvent.pointerUp(track, { clientX: at(30), pointerId: 1 });
    const [success, , metrics] = submitResult.mock.calls[0];
    expect(success).toBe(false);
    expect(metrics.ratio).toBeGreaterThan(5);
    expect(screen.getByText('It is smaller than you made it.')).toBeTruthy();
  });

  it('with no size code can key there is no act, the stats show, and nothing is recorded', () => {
    const { container } = render(<SpeciesProfile data={elephant({ physicalStats: { height: 'very tall', weight: '6,000 kilograms' } })} />);
    expect(screen.queryByRole('slider')).toBeNull();
    expect(container.textContent).toMatch(/very tall/);
    expect(submitResult).not.toHaveBeenCalled();
  });
});

describe('SpeciesProfile: Size it up, pre-reader (K-2)', () => {
  const k = () => elephant({ gradeBand: 'K-2', physicalStats: { height: 'about as tall as two grown-ups', heightComparison: 'Taller than a basketball hoop' } });

  it('prints no question; the tutor asks it and is told never to give the size', () => {
    const { container } = render(<SpeciesProfile data={k()} />);
    expect(container.textContent).not.toMatch(/How tall/);
    const orient = sent().find((m) => m.startsWith('[SPECIES_ORIENT]'))!;
    expect(orient).toMatch(/How big is the African Elephant\? Drag/);
    expect(orient).toMatch(/Never say how big it really is/);
    expect(orient).not.toMatch(/grown-ups|basketball/);
    for (const c of sendText.mock.calls) expect((c[1] as { silent?: boolean }).silent).toBe(true);
  });

  it('keys a comparison, and the reveal is spoken without a number', () => {
    render(<SpeciesProfile data={k()} />);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'Enter' }); // keyboard release at the start size (1.2 m)
    const [success, , metrics] = submitResult.mock.calls[0];
    expect(metrics).toMatchObject({ sizeSource: 'comparison', trueMetres: 3.4 });
    expect(success).toBe(false);
    const reveal = sent().find((m) => m.startsWith('[SIZE_REVEAL]'))!;
    expect(reveal).toMatch(/bigger than they made it/);
    expect(reveal).toMatch(/Taller than a basketball hoop/);
    expect(reveal).not.toMatch(/\d/);
  });
});
