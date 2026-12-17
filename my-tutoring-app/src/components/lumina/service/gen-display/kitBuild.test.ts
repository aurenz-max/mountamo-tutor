/**
 * The kit's building world (`settleBlocks`, `buildTop` in sdkSource.ts) on builds a child makes at a river: a plank
 * across two banks, a plank too short to reach, a pier in the water, a roof that nothing stands on. The kit runs in the
 * page, so it is loaded here from its compiled source, with a stand-in window.
 */
import { describe, expect, it } from 'vitest';
import { compiledSdk } from './compile';

type Piece = { id: string; col: number; row: number; w: number; h: number; cap?: boolean; round?: boolean; fell?: boolean; on?: string[]; side?: number };
type Kit = {
  settleBlocks: (p: Piece[], o: { ground: number | number[]; cols: number }) => Piece[];
  buildTop: (p: Piece[], o: { ground: number | number[]; cols: number }) => { top: number[]; built: number[]; height: number; filled: (c: number, r: number) => boolean; open: (c: number, a: number, b: number) => boolean; path: (a: number, b: number, step?: number) => boolean };
};
const kit = (() => {
  const window = {} as { LuminaDisplay?: Kit };
  new Function('window', 'React', compiledSdk())(window, { createElement: () => null });
  return window.LuminaDisplay as Kit;
})();

// Twelve columns: banks 3 high, a river two columns wide at 5 and 6 (bed at 0).
const COLS = 12;
const river = [3, 3, 3, 3, 3, 0, 0, 3, 3, 3, 3, 3];
const at = (id: string, col: number, row: number, w: number, h = 1, more: Partial<Piece> = {}): Piece => ({ id, col, row, w, h, ...more });
const settle = (ps: Piece[], ground: number | number[] = river) => kit.settleBlocks(ps, { ground, cols: COLS });

describe('settleBlocks', () => {
  it('rests a long block on both banks, from wherever it was let go above them', () => {
    const [b] = settle([at('long', 4, 6, 4)]);
    expect(b).toMatchObject({ row: 3, fell: false, on: [] });
  });
  it('drops a plank that reaches only one bank into the river', () => {
    const [b] = settle([at('plank', 4, 3, 2)]);
    expect(b.fell).toBe(true);
    expect(b.side).toBe(1);
  });
  it('stands a block on the river bed, and a plank across from the bank to that pier', () => {
    const s = settle([at('p1', 5, 0, 1), at('p2', 5, 1, 1), at('p3', 5, 2, 1), at('deck', 4, 3, 3)]);
    expect(s.map(b => [b.row, b.fell])).toEqual([[0, false], [1, false], [2, false], [3, false]]);
    expect(s[3].on).toEqual(['p3']);
  });
  it('lets a piece let go high fall to what is under it, and a piece under an arch stay under it', () => {
    const s = settle([at('l', 0, 0, 1, 2), at('r', 3, 0, 1, 2), at('roof', 0, 2, 4), at('in', 1, 0, 1)], 0);
    expect(s.map(b => [b.row, b.fell])).toEqual([[0, false], [0, false], [2, false], [0, false]]);
  });
  it('lets nothing stand on a cap or on something round', () => {
    expect(settle([at('roof', 0, 0, 2, 1, { cap: true }), at('b', 0, 1, 1)], 0)[1].fell).toBe(true);
    expect(settle([at('wheel', 0, 0, 1, 1, { round: true }), at('b', 0, 1, 1)], 0)[1].fell).toBe(true);
  });
  it('holds a block on a pile whose middle is under it, and drops one that hangs half off', () => {
    expect(settle([at('a', 0, 0, 2), at('b', 1, 1, 2)], 0)[1].fell).toBe(true);
    expect(settle([at('a', 0, 0, 3), at('b', 1, 1, 2)], 0)[1].fell).toBe(false);
  });
  it('drops what stood on a piece that fell', () => {
    const s = settle([at('plank', 4, 3, 2), at('top', 4, 4, 1)]);
    expect(s[0].fell).toBe(true);
    expect(s[1]).toMatchObject({ row: 3, fell: false });
  });
});

describe('buildTop', () => {
  it('finds a rolling path across a bridge and none across the open river', () => {
    expect(kit.buildTop([], { ground: river, cols: COLS }).path(0, COLS - 1)).toBe(false);
    const built = kit.buildTop(settle([at('long', 4, 3, 4)]), { ground: river, cols: COLS });
    expect(built.path(0, COLS - 1)).toBe(true);
    expect(built.top.slice(3, 9)).toEqual([3, 4, 4, 4, 4, 3]);
    expect(built.open(5, 0, 3)).toBe(true);
  });
  it('sees a river filled to the top as a path with no water left open', () => {
    const fill = [at('a', 5, 0, 2), at('b', 5, 1, 2), at('c', 5, 2, 2)];
    const s = settle(fill);
    const t = kit.buildTop(s, { ground: river, cols: COLS });
    expect(t.path(0, COLS - 1)).toBe(true);
    expect([5, 6].some(c => t.open(c, 0, 2))).toBe(false);
  });
  it('ignores fallen pieces', () => {
    const t = kit.buildTop(settle([at('plank', 4, 3, 2)]), { ground: river, cols: COLS });
    expect(t.path(0, COLS - 1)).toBe(false);
    expect(t.height).toBe(0);
  });
});
