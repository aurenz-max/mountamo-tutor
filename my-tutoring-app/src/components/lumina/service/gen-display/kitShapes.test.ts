/**
 * The kit's stroke reader (`shapeOf`, `crossOf`, `encloses` in sdkSource.ts) on strokes drawn the way a child's finger
 * draws them: wobbly, started anywhere, closed roughly. The kit runs in the page, so it is loaded here the same way,
 * from its compiled source, with a stand-in window.
 */
import { describe, expect, it } from 'vitest';
import { compiledSdk } from './compile';

type P = { x: number; y: number };
type Kit = {
  shapeOf: (s: P[]) => { kind: string; dir?: string; closed: boolean; corners: number };
  crossOf: (a: P[], b: P[]) => P | null;
  encloses: (s: P[], p: P) => boolean;
};
const kit = (() => {
  const window = {} as { LuminaDisplay?: Kit };
  new Function('window', 'React', compiledSdk())(window, { createElement: () => null });
  return window.LuminaDisplay as Kit;
})();

/** A seeded wobble, so a stroke looks hand-drawn and the test is the same every run. */
const wobble = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s / 2147483647 - 0.5) * 8; }; };
const line = (a: P, b: P, seed = 1, n = 30): P[] => { const w = wobble(seed); return Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + (b.x - a.x) * i / n + w(), y: a.y + (b.y - a.y) * i / n + w() })); };
const poly = (pts: P[], seed = 2): P[] => pts.slice(1).flatMap((p, i) => line(pts[i], p, seed + i, 20).slice(i ? 1 : 0));
const circle = (c: P, r: number, from = 0, turn = 1, seed = 3): P[] => { const w = wobble(seed); return Array.from({ length: 49 }, (_, i) => { const t = from + 2 * Math.PI * turn * i / 48; return { x: c.x + r * Math.cos(t) + w(), y: c.y + r * Math.sin(t) + w() }; }); };

describe('shapeOf', () => {
  it('reads a wobbly line by its direction', () => {
    expect(kit.shapeOf(line({ x: 100, y: 50 }, { x: 104, y: 200 }))).toMatchObject({ kind: 'line', dir: 'down' });
    expect(kit.shapeOf(line({ x: 50, y: 100 }, { x: 300, y: 110 }))).toMatchObject({ kind: 'line', dir: 'across' });
    expect(kit.shapeOf(line({ x: 50, y: 50 }, { x: 200, y: 200 }))).toMatchObject({ kind: 'line', dir: 'slant' });
  });
  it('reads a tap as a dot', () => {
    expect(kit.shapeOf([{ x: 10, y: 10 }, { x: 12, y: 11 }]).kind).toBe('dot');
  });
  it('reads a closed round line as a circle, wherever it starts, and an open one as not', () => {
    expect(kit.shapeOf(circle({ x: 200, y: 200 }, 60)).kind).toBe('circle');
    expect(kit.shapeOf(circle({ x: 200, y: 200 }, 40, 2)).kind).toBe('circle');
    expect(kit.shapeOf(circle({ x: 200, y: 200 }, 60, 0, 0.55)).kind).not.toBe('circle');
  });
  it('reads a square and a triangle by their corners, wherever the finger starts', () => {
    const sq = [{ x: 100, y: 100 }, { x: 180, y: 100 }, { x: 180, y: 180 }, { x: 100, y: 180 }, { x: 100, y: 102 }];
    expect(kit.shapeOf(poly(sq)).kind).toBe('square');
    const midSide = [{ x: 140, y: 100 }, { x: 180, y: 100 }, { x: 180, y: 180 }, { x: 100, y: 180 }, { x: 100, y: 100 }, { x: 138, y: 100 }];
    expect(kit.shapeOf(poly(midSide, 7)).kind).toBe('square');
    const tri = [{ x: 150, y: 60 }, { x: 220, y: 180 }, { x: 80, y: 180 }, { x: 148, y: 62 }];
    expect(kit.shapeOf(poly(tri)).kind).toBe('triangle');
  });
  it('reads a zigzag', () => {
    const z = [{ x: 50, y: 100 }, { x: 90, y: 50 }, { x: 130, y: 100 }, { x: 170, y: 50 }, { x: 210, y: 100 }];
    expect(kit.shapeOf(poly(z)).kind).toBe('zigzag');
  });
});

describe('crossOf and encloses', () => {
  it('finds a down line and an across line that cross in their middles, and not two that miss', () => {
    const down = line({ x: 150, y: 50 }, { x: 150, y: 250 }), across = line({ x: 50, y: 150 }, { x: 250, y: 150 }, 5);
    expect(kit.crossOf(down, across)).not.toBeNull();
    expect(kit.crossOf(down, line({ x: 160, y: 150 }, { x: 350, y: 150 }, 6))).toBeNull();
    expect(kit.crossOf(across, line({ x: 50, y: 200 }, { x: 250, y: 200 }, 8))).toBeNull();
  });
  it('tells whether a closed stroke goes round a point', () => {
    const c = circle({ x: 200, y: 200 }, 60);
    expect(kit.encloses(c, { x: 200, y: 200 })).toBe(true);
    expect(kit.encloses(c, { x: 300, y: 200 })).toBe(false);
  });
});

describe('settleStack', () => {
  const stack = (kit as unknown as { settleStack: (d: unknown[], g: number) => Array<{ id: string; y: number; fell: boolean; on: string | null }> & { height: number } }).settleStack;
  const box = (id: string, x: number, w = 100, shape = 'box') => ({ id, x, w, h: 60, shape });
  it('stacks blocks let go over each other and reports the height', () => {
    const s = stack([box('a', 300), box('b', 310), box('c', 290)], 400);
    expect(s.map(b => [b.y, b.fell, b.on])).toEqual([[400, false, null], [340, false, 'a'], [280, false, 'b']]);
    expect(s.height).toBe(180);
  });
  it('drops a block whose middle hangs off what holds it', () => {
    const s = stack([box('a', 300), box('b', 370)], 400);
    expect(s[1].fell).toBe(true);
    expect(s.height).toBe(60);
  });
  it('lets nothing stand on a ball or a cone, though either may go on top', () => {
    expect(stack([box('a', 300), box('ball', 300, 60, 'ball'), box('b', 300)], 400).map(b => b.fell)).toEqual([false, false, true]);
    expect(stack([box('a', 300), box('cone', 300, 80, 'cone')], 400).height).toBe(120);
  });
  it('puts blocks let go apart side by side on the floor', () => {
    const s = stack([box('a', 150), box('b', 400)], 400);
    expect(s.map(b => b.y)).toEqual([400, 400]);
    expect(s.height).toBe(60);
  });
});
