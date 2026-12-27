import { describe, it, expect } from 'vitest';
import { judgePlacement, positionFromX, summarize, toleranceFor, trayOrder } from './scaleSpectrumScoring';

const item = (id: number, correctPosition: number, tolerance?: number) => ({ id, title: `Item ${id}`, correctPosition, tolerance });

describe('scaleSpectrumScoring', () => {
  it('holds the generator tolerance to 10-20, 15 when missing', () => {
    expect(toleranceFor(item(1, 50, 5))).toBe(10);
    expect(toleranceFor(item(1, 50, 14))).toBe(14);
    expect(toleranceFor(item(1, 50, 40))).toBe(20);
    expect(toleranceFor(item(1, 50))).toBe(15);
  });

  it('judges by distance, inclusive at the tolerance', () => {
    expect(judgePlacement(item(1, 50, 15), 65)).toMatchObject({ placed: 65, truePosition: 50, distance: 15, within: true });
    expect(judgePlacement(item(1, 50, 15), 66).within).toBe(false);
    expect(judgePlacement(item(1, 90, 8), 140)).toMatchObject({ placed: 100, distance: 10, tolerance: 10, within: true });
  });

  it('maps a pointer x to 0-100, clamped at the ends', () => {
    const rect = { left: 100, width: 400 };
    expect(positionFromX(300, rect)).toBe(50);
    expect(positionFromX(50, rect)).toBe(0);
    expect(positionFromX(900, rect)).toBe(100);
    expect(positionFromX(300, { left: 0, width: 0 })).toBe(50);
  });

  it('summarizes how many were close; 60 is success', () => {
    const ps = [judgePlacement(item(1, 10), 12), judgePlacement(item(2, 50), 90), judgePlacement(item(3, 80), 70)];
    expect(summarize(ps, 3)).toEqual({ totalItems: 3, withinTolerance: 2, meanDistance: 17, score: 67, success: true });
    expect(summarize(ps.slice(0, 1), 3).success).toBe(false);
  });

  it('never leaves the tray in spectrum order', () => {
    for (let n = 3; n <= 6; n++) {
      const sorted = Array.from({ length: n }, (_, i) => item(i + 1, i * 20));
      for (const input of [sorted, sorted.slice().reverse()]) {
        const pos = trayOrder(input).map(i => i.correctPosition);
        const asc = pos.every((p, i) => i === 0 || pos[i - 1] <= p);
        const desc = pos.every((p, i) => i === 0 || pos[i - 1] >= p);
        expect(asc || desc).toBe(false);
        expect(trayOrder(input)).toEqual(trayOrder(input)); // stable
      }
    }
  });
});
