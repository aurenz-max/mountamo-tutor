import { describe, expect, it } from 'vitest';
import { ageFitFindings, bandOf, preschoolFindings } from './canvasProbes';

const ok = { targets: [{ id: 'bear-1', w: 90, h: 80 }], words: ['3'], rootH: 600, scrollW: 720 };
const probes = (rest: typeof ok, ask = 'Give each bear one cup.', source = '') => preschoolFindings('PK', { ask }, rest, source).map(f => f.probe);

describe('preschool age fit', () => {
  it('reads PK as its own band, the youngest', () => {
    expect(bandOf(['PK'])).toBe('PK');
    expect(bandOf(['K', 'PK'])).toBe('PK');
    expect(bandOf(['K'])).toBe('K-1');
  });

  it('flags small targets, scrolling, a camera, reading and quantities past 5, each on its own', () => {
    expect(probes(ok)).toEqual([]);
    expect(probes({ ...ok, targets: [{ id: 'cup', w: 50, h: 90 }] })).toEqual(['pk-touch-target']);
    expect(probes({ ...ok, rootH: 700 })).toEqual(['pk-scroll']);
    expect(probes(ok, undefined, '<svg onWheel={zoom}>')).toEqual(['pk-camera']);
    expect(probes({ ...ok, words: ['Start'] })).toEqual(['pk-reading']);
    expect(probes(ok, 'Put seven apples in.')).toEqual(['pk-quantity']);
    expect(preschoolFindings('K-1', { ask: 'Put 9 apples in.' }, { ...ok, rootH: 900 })).toEqual([]);
  });

  it('holds a PK canvas to one hand action', () => {
    const drag = (n: number) => ({ do: 'drag' as const, target: `#cup-${n}`, to: `#bear-${n}` });
    expect(ageFitFindings('PK', { ask: 'Give each bear one cup.', proof: [drag(1), drag(2)] }, ['cup-1', 'cup-2'])).toEqual([]);
    const two = ageFitFindings('PK', { ask: 'Go', proof: [drag(1), { do: 'click', target: '#horn' }] }, []);
    expect(two.map(f => [f.probe, f.severity])).toEqual([['age-phases', 'major'], ['age-moves', 'major']]);
  });
});
