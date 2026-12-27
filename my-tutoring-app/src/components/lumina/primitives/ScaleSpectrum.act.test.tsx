// @vitest-environment jsdom
/**
 * ScaleSpectrum: the child places each item on the bar before its position shows (PRINCIPLES.md principle 1).
 * Nothing shows a true position before the placement; the last placement finishes the activity and submits the
 * record (principle 2, no Check button); tray items are never disabled (principle 3).
 */
import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../utils/SoundManager', () => ({
  SoundManager: {
    tap: vi.fn(), toggle: vi.fn(), select: vi.fn(), pop: vi.fn(),
    playCorrect: vi.fn(), playIncorrect: vi.fn(),
    isEnabled: () => false, getVolume: () => 1, play: vi.fn(),
  },
}));

const submitResult = vi.fn();
vi.mock('../evaluation', () => ({
  usePrimitiveEvaluation: () => ({ submitResult, hasSubmitted: false, resetAttempt: vi.fn() }),
}));

import ScaleSpectrum from './ScaleSpectrum';
import type { ScaleSpectrumData } from '../types';

const data: ScaleSpectrumData = {
  title: 'How much light gets through?',
  description: 'Place each material.',
  spectrum: {
    leftLabel: 'All light', rightLabel: 'No light', leftColor: '#fde68a', rightColor: '#1e293b',
    anchors: [
      { position: 0, label: 'Clear', example: 'air' },
      { position: 50, label: 'Some', example: 'a lampshade' },
      { position: 100, label: 'None', example: 'a brick wall' },
    ],
  },
  items: [
    { id: 1, title: 'Window glass', description: 'A clear pane.', correctPosition: 5, tolerance: 8, explanation: 'Glass lets almost all light through.' },
    { id: 2, title: 'Wax paper', description: 'Paper coated in wax.', correctPosition: 55, tolerance: 15, explanation: 'Wax paper lets some light through.' },
    { id: 3, title: 'Wooden door', description: 'A thick door.', correctPosition: 100, tolerance: 6, explanation: 'Wood blocks the light.' },
  ],
};

const chip = (title: string) => screen.getByText(title).closest('button') as HTMLButtonElement;
const bar = () => screen.getByTestId('spectrum-bar');
/** Tap an item, then tap the bar at a position 0-100 (the bar is 0..1000 px wide in these tests). */
const placeAt = (title: string, position: number) => {
  fireEvent.click(chip(title));
  fireEvent.click(bar(), { clientX: position * 10, clientY: 20 });
};

describe('ScaleSpectrum: the child places before the position shows', () => {
  beforeEach(() => {
    submitResult.mockClear();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0, right: 1000, top: 0, bottom: 56, width: 1000, height: 56, x: 0, y: 0, toJSON: () => ({}),
    } as DOMRect);
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it('starts with every item in the tray and no position, explanation or percent shown', () => {
    const { container } = render(<ScaleSpectrum data={data} />);
    for (const i of data.items) expect(chip(i.title).disabled).toBe(false);
    expect(screen.queryByTestId('mark-true')).toBeNull();
    expect(screen.queryByTestId('explanation')).toBeNull();
    expect(container.textContent).not.toMatch(/%/);
    expect(container.textContent).not.toContain('Glass lets almost all light through.');
    expect(screen.queryByText(/check/i)).toBeNull();
  });

  it('the tray does not list the items in spectrum order', () => {
    render(<ScaleSpectrum data={data} />);
    const order = Array.from(document.querySelectorAll('[data-item]')).map(b => Number(b.getAttribute('data-item')));
    expect(order).not.toEqual([1, 2, 3]);
    expect(order).not.toEqual([3, 2, 1]);
  });

  it('tapping the bar with nothing chosen places nothing', () => {
    render(<ScaleSpectrum data={data} />);
    fireEvent.click(bar(), { clientX: 300 });
    expect(screen.queryByTestId('mark-true')).toBeNull();
  });

  it('a placement reveals the true mark and the explanation, and leaves the tray', () => {
    render(<ScaleSpectrum data={data} />);
    placeAt('Wax paper', 40);
    expect(screen.getByTestId('mark-placed').style.left).toBe('40%');
    expect(screen.getByTestId('mark-true').style.left).toBe('55%');
    expect(screen.getByTestId('explanation').textContent).toContain('Wax paper lets some light through.');
    expect(screen.getByText(/Wax paper: close/)).toBeTruthy(); // 15 off, tolerance 15
    expect(document.querySelector('[data-item="2"]')).toBeNull();
    expect(submitResult).not.toHaveBeenCalled();
  });

  it('the last placement finishes it and submits placed and true positions', () => {
    render(<ScaleSpectrum data={data} />);
    placeAt('Window glass', 10);
    placeAt('Wooden door', 60); // 40 off
    placeAt('Wax paper', 50);
    expect(screen.getByRole('status').textContent).toContain('2 of 3');
    expect(submitResult).toHaveBeenCalledTimes(1);
    const [success, score, metrics] = submitResult.mock.calls[0];
    expect(success).toBe(true);
    expect(score).toBe(67);
    expect(metrics).toMatchObject({ type: 'scale-spectrum', totalItems: 3, withinTolerance: 2 });
    expect(metrics.placements.map((p: { itemId: number; placed: number; truePosition: number; within: boolean }) => [p.itemId, p.placed, p.truePosition, p.within]))
      .toEqual([[1, 10, 5, true], [3, 60, 100, false], [2, 50, 55, true]]);
    expect(screen.getByText(/Wax paper: close/)).toBeTruthy(); // the last placed is the one open
  });
});
