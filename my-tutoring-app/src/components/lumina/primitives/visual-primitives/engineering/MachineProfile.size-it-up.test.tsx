// @vitest-environment jsdom
/**
 * MachineProfile: Size it up (PRINCIPLES.md principle 1). Before the profile shows the machine's size, the child drags
 * it to the size they think beside a child figure; on release the real size shows and the record says what the child
 * did. The key is the profile's own quickStats.size, read by code.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { installPointerEvent, rect } from '../../profile-acts/testPointer';
import { trackOf } from '../../profile-acts/sizeItUpModel';

const sendText = vi.fn();
vi.mock('../../../hooks/useLuminaAI', () => ({
  useLuminaAI: () => ({ sendText, isAudioPlaying: false, isConnected: true }),
}));
vi.mock('../../../utils/SoundManager', () => ({
  SoundManager: new Proxy({}, { get: () => vi.fn() }),
}));
const submitResult = vi.fn();
vi.mock('../../../evaluation', () => ({
  usePrimitiveEvaluation: () => ({ submitResult, hasSubmitted: false }),
}));

import MachineProfile, { type MachineProfileData } from './MachineProfile';

const excavator = (over: Partial<MachineProfileData> = {}): MachineProfileData => ({
  machineName: 'Excavator',
  category: 'construction',
  gradeBand: '3-5',
  quickStats: { size: '9.5 m long and 3 m tall', sizeComparison: 'About as long as a school bus', weight: '20 tonnes' },
  ...over,
});
const W = 1000;
const at = (m: number) => trackOf(m) * W;
const sent = () => sendText.mock.calls.map((c) => String(c[0]));

beforeEach(() => {
  installPointerEvent();
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(0, 0, W, 56));
  sendText.mockClear();
  submitResult.mockClear();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('MachineProfile: Size it up', () => {
  it('hides the size and its comparison until the child lets go, then shows them and records the guess', () => {
    const { container } = render(<MachineProfile data={excavator()} />);
    expect(screen.getByText(/How long is the Excavator\?/)).toBeTruthy();
    expect(container.textContent).not.toMatch(/9\.5 m long/);
    expect(container.textContent).not.toMatch(/school bus/);
    expect(screen.getByTestId('size-thing').getAttribute('src')).toMatch(/\/things\/excavator/);
    const track = screen.getByRole('slider');
    fireEvent.pointerDown(track, { clientX: at(20), pointerId: 1 });
    fireEvent.pointerUp(track, { clientX: at(20), pointerId: 1 });
    const [success, , metrics] = submitResult.mock.calls[0];
    expect(success).toBe(false);
    expect(metrics).toMatchObject({ type: 'machine-profile', machineName: 'Excavator', dimension: 'length', trueMetres: 9.5, withinTolerance: false, sizeSource: 'measure' });
    expect(metrics.ratio).toBeCloseTo(20 / 9.5, 1);
    expect(container.textContent).toMatch(/9\.5 m long/);
    expect(screen.getByText('It is smaller than you made it.')).toBeTruthy();
  });

  it('a category drawing stands in when the name finds none', () => {
    render(<MachineProfile data={excavator({ machineName: 'Boeing 747', category: 'airplane', quickStats: { size: '70.7 m long' } })} />);
    expect(screen.getByTestId('size-thing').getAttribute('src')).toMatch(/\/things\/jet/);
  });

  it('a pre-reader hears the question (never the size) and sees no printed question', () => {
    const { container } = render(<MachineProfile data={excavator({ gradeBand: 'K-2', quickStats: { size: 'As long as a school bus' } })} />);
    expect(container.textContent).not.toMatch(/How long is/);
    const ask = sent().find((m) => m.startsWith('[SIZE_ASK]'))!;
    expect(ask).toMatch(/Drag to make it as big as you think/);
    expect(ask).not.toMatch(/bus/);
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'Enter' });
    expect(submitResult.mock.calls[0][2]).toMatchObject({ sizeSource: 'comparison', trueMetres: 12 });
  });

  it('with no readable size there is no act and nothing is recorded', () => {
    const { container } = render(<MachineProfile data={excavator({ quickStats: { size: 'Huge!', weight: '20 tonnes' } })} />);
    expect(screen.queryByRole('slider')).toBeNull();
    expect(container.textContent).toMatch(/Huge!/);
    expect(submitResult).not.toHaveBeenCalled();
  });
});
