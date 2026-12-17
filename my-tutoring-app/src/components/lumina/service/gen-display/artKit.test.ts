/**
 * The art kit (`artSource.ts`): it compiles into the kit, is published as the one name `Art`, every piece it publishes
 * is described to the authors, and a scene renders in every place and time without throwing. The kit runs in the page,
 * so it is loaded here from its compiled source with a stand-in React that only records elements.
 */
import { describe, expect, it } from 'vitest';
import { compiledSdk, compileDisplay } from './compile';
import { ART_REFERENCE, ART_SOURCE } from './artSource';
import { SDK_NAMES, SDK_REFERENCE } from './sdkSource';

type El = { type: unknown; props: Record<string, unknown>; children: unknown[] };
const React = {
  createElement: (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): El => ({ type, props: props ?? {}, children }),
  useRef: (v: unknown) => ({ current: v }),
  useEffect: () => undefined,
};
type Art = Record<string, unknown> & { places: string[]; Scene: (p: Record<string, unknown>) => El };
const kit = (() => {
  const window = {} as { LuminaDisplay?: { Art: Art } };
  new Function('window', 'React', compiledSdk())(window, React);
  return window.LuminaDisplay!;
})();

/** Render a tree of stand-in elements all the way down, calling function components. */
function expand(node: unknown, depth = 0): number {
  if (depth > 60 || node == null || typeof node !== 'object') return 0;
  if (Array.isArray(node)) return node.reduce((n: number, c) => n + expand(c, depth + 1), 0);
  const el = node as El;
  if (typeof el.type === 'function') return expand((el.type as (p: unknown) => unknown)({ ...el.props, children: el.children.length === 1 ? el.children[0] : el.children }), depth + 1);
  return 1 + expand(el.children, depth + 1);
}

describe('art kit', () => {
  it('is one kit name and its source is a safe raw literal', () => {
    expect(SDK_NAMES).toContain('Art');
    expect(ART_SOURCE).not.toMatch(/`|\$\{/);
    expect(SDK_REFERENCE).toContain(ART_REFERENCE);
  });

  it('describes every piece it publishes to the authors', () => {
    const pieces = Object.keys(kit.Art).filter((k) => /^[A-Z]/.test(k));
    for (const p of pieces) expect(ART_REFERENCE, p).toContain('Art.' + p);
    expect(ART_REFERENCE).toContain('Art.fill');
  });

  it('draws a scene in every place and time', () => {
    for (const place of kit.Art.places) for (const time of ['day', 'dusk', 'night']) {
      const n = expand(React.createElement(kit.Art.Scene, { w: 680, h: 440, place, time, rug: true, front: true }));
      expect(n, place + ' ' + time).toBeGreaterThan(20);
    }
  });

  it('plays a burst only once something has happened', () => {
    const Burst = kit.Art.Burst as (p: Record<string, unknown>) => El | null;
    expect(Burst({ x: 0, y: 0, kind: 'pop', play: 0 })).toBeNull();
    for (const kind of ['pop', 'sparkle', 'dust', 'splash', 'hearts', 'notes', 'leaves']) expect(expand(Burst({ x: 0, y: 0, kind, play: 3 })), kind).toBeGreaterThan(3);
  });

  it('refuses a program that redeclares Art', () => {
    const r = compileDisplay('function Display() { const Art = 1; return null; }');
    expect(r.ok).toBe(false);
  });
});
