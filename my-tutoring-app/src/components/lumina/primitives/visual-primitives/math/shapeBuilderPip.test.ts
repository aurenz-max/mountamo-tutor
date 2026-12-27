/**
 * Pip's tries and outline scenes on make_shape (`shapeBuilderPip.ts`): every menu ask has a try that the board's own
 * judge calls wrong, a right fix and a wrong fix played through the board's taps (`tapDot`), and the stamp gives the
 * tries to the third, fifth... make_shape items only. USER 2026-12-27 (elevate the old maths tools).
 */
import { describe, expect, it } from 'vitest';
import type { ShapeBuilderChallenge } from './ShapeBuilder';
import { readShape, shapeMakeMiss, SHAPE_ASK_MENU } from './shapeMakeBuild';
import { drawnThing } from '../../../things/things';
import { PIP_TRIES, SHAPE_OUTLINES, makeShapeText, pipStartIsWrong, pipTryFor, playTaps, stampShapeScenesAndPip } from './shapeBuilderPip';
import { shapeBuilderBoss } from './shapeBuilder.boss';

const SHAPE_NAME = /\b(triangles?|squares?|rectangles?|rhomb\w*|diamonds?|trapez\w*|parallelograms?|kites?|quadrilaterals?|pentagons?|hexagons?)\b/i;

describe("Pip's tries", () => {
  it('every ask in the menu has one try', () => {
    for (const e of SHAPE_ASK_MENU) expect(pipTryFor(e.ask), JSON.stringify(e.ask)).toBeTruthy();
    expect(PIP_TRIES.length).toBe(SHAPE_ASK_MENU.length);
  });

  it.each(PIP_TRIES.map(t => [JSON.stringify(t.ask), t] as const))('%s: wrong as listed, fixed by its taps, and the wrong fix is wrong', (_k, t) => {
    expect(pipStartIsWrong(t.ask, t, 10)).toBe(true);
    // The miss the board's own check names on Pip's shape is the one listed (an open shape is not checked yet).
    expect(t.closed ? shapeMakeMiss(t.ask, readShape(t.points)) : undefined).toBe(t.miss);
    const fixed = playTaps({ points: t.points, closed: t.closed }, t.fix);
    expect(fixed?.closed).toBe(true);
    expect(shapeMakeMiss(t.ask, readShape(fixed!.points))).toBeUndefined();
    const wrong = playTaps({ points: t.points, closed: t.closed }, t.wrong);
    expect(wrong?.closed).toBe(true);
    expect(shapeMakeMiss(t.ask, readShape(wrong!.points))).toBeTruthy();
    // "square corner" is the K-2 word for a right angle, not a shape name (as the oracle reads it).
    expect(t.mistake.replace(/square corners?/gi, '')).not.toMatch(SHAPE_NAME);
  });
});

describe('outline scenes', () => {
  it('each outline has a Lumina drawing and its ask says the thing and every property, naming no shape', () => {
    for (const { ask, outline } of SHAPE_OUTLINES) {
      expect(drawnThing(`:${outline.thing}`), outline.thing).toBeTruthy();
      for (const pip of [false, true]) {
        const text = makeShapeText(ask, '3-5', { outline, pip });
        expect(text).toContain(outline.what);
        expect(text).toContain(`${ask.sides} sides`);
        expect(text.replace(/square corners?/gi, '')).not.toMatch(SHAPE_NAME);
      }
    }
  });
});

describe('the stamp', () => {
  const lesson = (asks: Array<NonNullable<ShapeBuilderChallenge['targetProperties']>>): ShapeBuilderChallenge[] =>
    asks.map((t, i) => ({ id: `c${i + 1}`, type: 'make_shape', instruction: 'x', hint: '', narration: '', targetProperties: t }));

  it("gives Pip's tries to the third and fifth make_shape items, says so in the ask, and the boss accepts the lesson", () => {
    const cs = lesson([{ sides: 3 }, { sides: 4 }, { sides: 5, rightAngles: 2 }, { sides: 6 }, { sides: 4, rightAngles: 4 }]);
    stampShapeScenesAndPip(cs, 'K-2', 10);
    expect(cs.map(c => !!c.pipStart)).toEqual([false, false, true, false, true]);
    expect(cs[2].instruction).toBe("Pip tried to draw the front of a house: a shape with 5 sides and exactly 2 square corners. Check Pip's shape and fix it.");
    expect(cs[1].instruction).toBe('Make a shape with 4 sides.');
    expect(cs[0]).toMatchObject({ outline: 'tent', instruction: 'Draw the front of a tent: a shape with 3 sides.' });
    expect(cs[3].outline).toBeUndefined();
    const data = { title: 'Shapes', mode: 'build', grid: { type: 'dot', size: { rows: 10, columns: 10 }, showCoordinates: false },
      tools: { ruler: false, protractor: false, symmetryLine: false, parallelMarker: false }, challenges: cs };
    expect(() => shapeBuilderBoss.validate(data)).not.toThrow();
    // A try that passes the ask is not a try.
    const bad = { ...data, challenges: [{ ...cs[2], pipStart: { points: [{ x: 1, y: 2 }, { x: 3, y: 1 }, { x: 5, y: 2 }, { x: 5, y: 4 }, { x: 1, y: 4 }], closed: true } }] };
    expect(() => shapeBuilderBoss.validate(bad)).toThrow(/Pip/);
  });
});
