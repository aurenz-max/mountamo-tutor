import { describe, it, expect } from 'vitest';
import { drawingFor, firstSize, formatMetres, judgeSize, parseSize, sizeAt, trackOf, GUESS_MAX, GUESS_MIN, SIZE_TOLERANCE } from './sizeItUpModel';

describe('parseSize: reads the size the generator already wrote', () => {
  it.each([
    ['4-5 meters tall', 4.5, 'height'],
    ['12 meters long', 12, 'length'],
    ['1.3 to 1.6 meters tall at the shoulder', 1.45, 'height'],
    ['70.7 m long (232 ft)', 70.7, 'length'],
    ['About 30 feet long', 9.144, 'length'],
    ['1.5 cm long, about as big as a paperclip', 0.015, 'length'],
    ['1,200 millimetres', 1.2, 'length'],
    ['9.5 m long and 3 m tall', 9.5, 'length'],
    ['3 m tall and 9.5 m long', 3, 'height'],
  ])('%s', (text, metres, dim) => {
    const s = parseSize(text, 'length')!;
    expect(s.metres).toBeCloseTo(metres, 3);
    expect(s.dimension).toBe(dim);
    expect(s.source).toBe('measure');
  });

  it.each([
    ['about as tall as a grown-up', 1.7],
    ['As tall as a door', 2],
    ['As long as 2 school buses!', 24],
    ['as long as two school buses', 24],
    ['twice as tall as a grown-up', 3.4],
    ['As tall as a kitchen counter', 0.9],
  ])('reads the K-2 comparison "%s"', (text, metres) => {
    const s = parseSize(text, 'height')!;
    expect(s.metres).toBeCloseTo(metres, 3);
    expect(s.source).toBe('comparison');
  });

  it('gives nothing for text it cannot key', () => {
    expect(parseSize('Heavier than an elephant', 'height')).toBeNull();
    expect(parseSize('very big', 'height')).toBeNull();
    expect(parseSize('', 'height')).toBeNull();
    expect(parseSize('5 million years ago', 'height')).toBeNull();
  });

  it('firstSize takes the first usable field and skips sizes the handle cannot reach', () => {
    expect(firstSize([[undefined, 'height'], ['12 m long', 'length']])!.metres).toBe(12);
    expect(firstSize([['3,000 km long', 'length']])).toBeNull();
  });
});

describe('judgeSize: a factor of 1.5 either way is close', () => {
  it('judges and scores', () => {
    expect(judgeSize(3, 3)).toMatchObject({ ratio: 1, withinTolerance: true, score: 100 });
    expect(judgeSize(4.5, 3).withinTolerance).toBe(true);
    expect(judgeSize(2, 3).withinTolerance).toBe(true);
    expect(judgeSize(4.6, 3).withinTolerance).toBe(false);
    expect(judgeSize(1.9, 3).withinTolerance).toBe(false);
    expect(judgeSize(12, 3).score).toBe(0);
    expect(SIZE_TOLERANCE).toBe(1.5);
  });

  it('the track is the same log scale for every thing', () => {
    expect(sizeAt(0)).toBeCloseTo(GUESS_MIN);
    expect(sizeAt(1)).toBeCloseTo(GUESS_MAX);
    expect(sizeAt(trackOf(3))).toBeCloseTo(3);
  });

  it('formats for readers', () => {
    expect(formatMetres(0.45)).toBe('45 cm');
    expect(formatMetres(3.24)).toBe('3.2 m');
    expect(formatMetres(70.7)).toBe('71 m');
  });
});

describe('drawingFor: library drawings by name, never a word in the middle', () => {
  it('finds the real thing', () => {
    expect(drawingFor('African Elephant')?.id).toBe('elephant');
    expect(drawingFor('Hydraulic Excavator')?.id).toBe('excavator');
    expect(drawingFor('Frogs')?.id).toBe('frog');
    expect(drawingFor('Polar Bear')?.id).toBe('polar-bear');
    expect(drawingFor('Boeing 747', ['airplane'])?.id).toBe('jet');
  });
  it('finds nothing rather than a wrong thing', () => {
    expect(drawingFor('Great White Shark')).toBeNull();
  });
});
