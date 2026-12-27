/**
 * Shape builder's Pip's tries and outline scenes on the open build, `make_shape` (USER 2026-12-27: the old maths
 * tools are "relatively ancient primitives compared to AI now"; pilot: Ten Frame, commit 0f8be85c).
 *
 * - **Pip's try.** From the third make_shape item on, every other one opens with Pip's shape already on the grid, and
 *   Pip has it wrong in a known way: a triangle left open, dots on a straight side counted as corners, a pushed-over
 *   shape called square-cornered, a turned square whose corners are still square, a shape with parallel sides thought
 *   to fold in half. The child checks Pip's shape against the ask and fixes it with the board's own taps (take a corner
 *   out, add one on the nearest side, Clear Shape). The ask, the judge (`shapeMakeMiss`) and the misses are unchanged.
 * - **Outline scenes.** Where an ask is the outline of a real thing a child knows, the ask says so and the thing's
 *   Lumina drawing stands beside the grid: the front of a tent (3 sides), a window (4 sides, all the same length), a
 *   door (4 square corners), the front of a house (5 sides, 2 square corners; or folding in half). Other asks have no
 *   scene: an open "shape with 4 sides and exactly 1 right angle" is the outline of nothing in particular.
 *
 * Code picks both, after every gate in the generator. Pure: the generator, the boss, the levers and the component read it.
 */
import type { ShapeBuilderChallenge } from './ShapeBuilder';
import { isSimple, readShape, shapeMakeMiss, shapeWithText, tapDot, type Pt, type ShapeAsk, type ShapeBand,
  type ShapeBuild, type ShapeMakeMiss } from './shapeMakeBuild';

/** Pip's start on the grid: the corners in order, and whether Pip closed the shape. */
export interface PipStart { points: Pt[]; closed: boolean }

export interface PipTry extends PipStart {
  ask: ShapeAsk;
  /** The miss the board's own check names on Pip's shape; absent when Pip left it open (nothing to check yet). */
  miss?: ShapeMakeMiss;
  /** What Pip got wrong, for the tutor. Names no shape: naming it can be the skill. */
  mistake: string;
  /** Taps that fix Pip's shape (the harness's right play), proved by `pipTries.test` through `tapDot`. */
  fix: Pt[];
  /** Taps of a fix the wrong way (the harness's wrong play); empty means agreeing with Pip and pressing done. */
  wrong: Pt[];
}

/** Points one dot in from the grid's corner, so every try and its fixes sit inside the board. */
const P = (...xy: number[]): Pt[] => Array.from({ length: xy.length / 2 }, (_, i) => ({ x: xy[2 * i] + 1, y: xy[2 * i + 1] + 1 }));

const PUSHED_OVER = P(0, 0, 3, 0, 4, 2, 1, 2);
const FOUR_SQUARE_CORNERS = P(0, 0, 3, 0, 3, 2, 0, 2);
const ONE_SLANT = P(0, 0, 3, 0, 2, 2, 0, 2);

/** One try per ask in the menu (`SHAPE_ASK_MENU`); each is a real geometry misconception, not a random slip. */
export const PIP_TRIES: readonly PipTry[] = [
  // K-2
  { ask: { sides: 3 }, points: P(0, 0, 2, 0, 0, 2), closed: false,
    mistake: 'Pip left a gap: the last corner is not joined back to the first, so it is not a closed shape yet.',
    fix: P(0, 0), wrong: P(-1, 1, 0, 0) },
  { ask: { sides: 4 }, points: P(0, 0, 2, 0, 4, 0, 2, 2), closed: true, miss: 'sides_off',
    mistake: 'Pip counted 4 dots as 4 corners, but one dot sits on a straight side, so the shape has only 3 sides.',
    fix: P(0, 2), wrong: P(2, 0) },
  { ask: { sides: 5 }, points: P(0, 0, 1, 0, 2, 0, 2, 2, 0, 2), closed: true, miss: 'sides_off',
    mistake: 'Pip counted 5 dots as 5 corners, but one dot sits on a straight side, so the shape has only 4 sides.',
    fix: P(1, 3), wrong: P(1, 0) },
  { ask: { sides: 6 }, points: P(1, 0, 2, 0, 3, 0, 4, 2, 2, 3, 0, 2), closed: true, miss: 'sides_off',
    mistake: 'Pip counted 6 dots as 6 corners, but one dot sits on a straight side, so the shape has only 5 sides.',
    fix: P(3, 3), wrong: P(2, 0) },
  { ask: { sides: 3, rightAngles: 1 }, points: P(0, 0, 3, 0, 1, 3), closed: true, miss: 'right_angles_off',
    mistake: 'Pip judged the bottom corner by eye: it looks like a square corner, but it leans a little, so the shape has no square corner.',
    fix: P(0, 3, 1, 3), wrong: P(2, 3, 1, 3) },
  { ask: { sides: 4, rightAngles: 4 }, points: PUSHED_OVER, closed: true, miss: 'right_angles_off',
    mistake: 'Pip pushed the shape over: the sides slant, so none of its corners is a square corner.',
    fix: P(0, 2, 4, 2, 3, 2), wrong: P(0, 2, 4, 2) },
  { ask: { sides: 4, equalSides: 'all' }, points: FOUR_SQUARE_CORNERS, closed: true, miss: 'equal_sides_off',
    mistake: 'Pip made every corner a square corner and thought that was enough, but two sides are longer than the other two.',
    fix: P(2, 2, 3, 2, 2, 0, 3, 0), wrong: P(2, 2, 3, 2) },
  { ask: { sides: 4, rightAngles: 0 }, points: P(0, 0, 4, 0, 2, 2, 0, 1), closed: true, miss: 'right_angles_off',
    mistake: 'Pip saw slanted sides and stopped looking, but one corner is still a square corner.',
    fix: P(0, 0, 1, 0), wrong: P(2, 2, 3, 2) },
  { ask: { sides: 5, rightAngles: 2 }, points: P(0, 1, 2, 0, 4, 1, 5, 3, 0, 3), closed: true, miss: 'right_angles_off',
    mistake: 'One wall of Pip\'s shape leans out, so the bottom corner on that side is not a square corner.',
    fix: P(4, 3, 5, 3), wrong: P(2, 0) },
  // 3-5
  { ask: { sides: 4, rightAngles: 1 }, points: ONE_SLANT, closed: true, miss: 'right_angles_off',
    mistake: 'Pip found one right angle and stopped checking; the shape has two.',
    fix: P(0, 2, 0, 3), wrong: P(0, 2, 0, 1) },
  { ask: { sides: 4, rightAngles: 2 }, points: FOUR_SQUARE_CORNERS, closed: true, miss: 'right_angles_off',
    mistake: 'Pip read "2 right angles" as "at least 2": every corner of Pip\'s shape is a right angle.',
    fix: P(3, 2, 2, 2), wrong: [] },
  { ask: { sides: 4, parallelPairs: 1 }, points: PUSHED_OVER, closed: true, miss: 'parallel_off',
    mistake: 'Pip read "1 pair of parallel sides" as "at least 1": both pairs of Pip\'s sides are parallel.',
    fix: P(5, 2, 4, 2), wrong: [] },
  { ask: { sides: 4, parallelPairs: 2, rightAngles: 0 }, points: P(0, 0, 4, 0, 3, 2, 1, 2), closed: true, miss: 'parallel_off',
    mistake: 'Pip saw slanted sides and thought they were parallel; only the top and bottom are.',
    fix: P(5, 2), wrong: P(0, 2) },
  { ask: { sides: 4, parallelPairs: 1, rightAngles: 2 }, points: FOUR_SQUARE_CORNERS, closed: true, miss: 'right_angles_off',
    mistake: 'Pip made the most familiar four-sided shape; it has four right angles and two pairs of parallel sides.',
    fix: P(3, 2, 2, 2), wrong: [] },
  { ask: { sides: 4, equalSides: 'all', rightAngles: 0 }, points: P(1, 0, 2, 1, 1, 2, 0, 1), closed: true, miss: 'right_angles_off',
    mistake: 'Pip stood a shape on its point and thought that changed its corners; they are all still right angles.',
    fix: P(3, 1, 2, 1, -1, 1, 0, 1), wrong: [] },
  { ask: { sides: 3, linesOfSymmetry: 1 }, points: P(0, 0, 4, 0, 1, 2), closed: true, miss: 'symmetry_off',
    mistake: 'Pip put the top corner off to one side, so no fold line matches the two halves.',
    fix: P(2, 2, 1, 2), wrong: P(3, 2, 1, 2) },
  { ask: { sides: 4, linesOfSymmetry: 1 }, points: PUSHED_OVER, closed: true, miss: 'symmetry_off',
    mistake: 'Pip thought a shape with two pairs of parallel sides always folds in half; this slanted one has no fold line.',
    fix: P(-1, 2), wrong: P(0, 2) },
  { ask: { sides: 4, linesOfSymmetry: 2 }, points: PUSHED_OVER, closed: true, miss: 'symmetry_off',
    mistake: 'Pip thought this slanted shape folds along its middle like one with right angles; it has no fold line.',
    fix: P(0, 2, 4, 2, 3, 2), wrong: P(0, 2) },
  { ask: { sides: 4, parallelPairs: 1, linesOfSymmetry: 1 }, points: ONE_SLANT, closed: true, miss: 'symmetry_off',
    mistake: 'Pip has one pair of parallel sides, but one side slants and the other stands straight, so it does not fold in half.',
    fix: P(1, 2, 0, 2), wrong: [] },
  { ask: { sides: 5, rightAngles: 3 }, points: P(0, 1, 2, 0, 4, 1, 4, 3, 0, 3), closed: true, miss: 'right_angles_off',
    mistake: 'Pip counted the right angles along the bottom only; the shape has two, and the ask is three.',
    fix: P(0, 0), wrong: [] },
  { ask: { sides: 5, linesOfSymmetry: 1 }, points: P(0, 0, 2, 0, 2, 2, 1, 3, 0, 1), closed: true, miss: 'symmetry_off',
    mistake: 'One wall of Pip\'s shape is shorter than the other, so the two halves do not match when it folds.',
    fix: P(0, 2), wrong: P(0, 1) },
  { ask: { sides: 6, parallelPairs: 3 }, points: P(1, 0, 3, 0, 4, 1, 4, 3, 1, 3, 0, 1), closed: true, miss: 'parallel_off',
    mistake: 'Pip thought every six-sided shape has its opposite sides parallel; only one pair of Pip\'s sides is.',
    fix: P(2, 3, 1, 3, 1, 2, 0, 1), wrong: P(2, 3, 1, 3) },
];

const sameAsk = (a: ShapeAsk, b: ShapeAsk) => a.sides === b.sides && a.rightAngles === b.rightAngles
  && a.parallelPairs === b.parallelPairs && a.equalSides === b.equalSides && a.linesOfSymmetry === b.linesOfSymmetry;

export const pipTryFor = (ask: ShapeAsk): PipTry | undefined => PIP_TRIES.find(t => sameAsk(t.ask, ask));

/** Whether a start is a real try at this ask on this grid: inside the board, a simple shape, and wrong. */
export function pipStartIsWrong(ask: ShapeAsk, start: PipStart, gridSize: number): boolean {
  const pts = start.points;
  if (!Array.isArray(pts) || pts.length < 2 || pts.length > 8) return false;
  if (!pts.every(p => Number.isInteger(p?.x) && Number.isInteger(p?.y) && p.x >= 0 && p.y >= 0 && p.x <= gridSize && p.y <= gridSize)) return false;
  if (!start.closed) return isSimple(pts, false);
  return pts.length >= 3 && isSimple(pts, true) && !!readShape(pts) && !!shapeMakeMiss(ask, readShape(pts));
}

/** Plays taps on a build through the board's own rule; null when the board refuses one. */
export function playTaps(start: ShapeBuild, taps: readonly Pt[]): ShapeBuild | null {
  let b: ShapeBuild | null = start;
  for (const t of taps) { if (!b) return null; b = tapDot(b, t); }
  return b;
}

// ── Outline scenes: the ask is the outline of a real thing, drawn beside the grid ───────────────────────────────

export interface ShapeOutline {
  /** The library drawing's id (`drawnThing(':' + id)`, things/things.ts). */
  thing: string;
  /** What is drawn, as said after "draw": "the front of a tent". Names no shape. */
  what: string;
}

export const SHAPE_OUTLINES: ReadonlyArray<{ ask: ShapeAsk; outline: ShapeOutline }> = [
  { ask: { sides: 3 }, outline: { thing: 'tent', what: 'the front of a tent' } },
  { ask: { sides: 3, linesOfSymmetry: 1 }, outline: { thing: 'tent', what: 'the front of a tent' } },
  { ask: { sides: 4, equalSides: 'all' }, outline: { thing: 'window', what: 'a window' } },
  { ask: { sides: 4, rightAngles: 4 }, outline: { thing: 'door', what: 'a door' } },
  { ask: { sides: 5, rightAngles: 2 }, outline: { thing: 'house', what: 'the front of a house' } },
  { ask: { sides: 5, linesOfSymmetry: 1 }, outline: { thing: 'house', what: 'the front of a house' } },
];

export const outlineFor = (ask: ShapeAsk): ShapeOutline | undefined => SHAPE_OUTLINES.find(o => sameAsk(o.ask, ask))?.outline;
export const outlineById = (thing: unknown): ShapeOutline | undefined =>
  SHAPE_OUTLINES.find(o => o.outline.thing === thing)?.outline;

/**
 * The make_shape ask in words. The properties are always stated (they are the task). A scene names the thing; Pip's
 * try says Pip tried and asks the child to check it and fix it.
 */
export function makeShapeText(ask: ShapeAsk, band: ShapeBand, o: { outline?: ShapeOutline; pip?: boolean } = {}): string {
  const shape = shapeWithText(ask, band);
  if (o.pip) {
    return o.outline
      ? `Pip tried to draw ${o.outline.what}: ${shape}. Check Pip's shape and fix it.`
      : `Pip tried to make ${shape}. Check Pip's shape and fix it.`;
  }
  return o.outline ? `Draw ${o.outline.what}: ${shape}.` : `Make ${shape}.`;
}

/**
 * Stamps the scenes and Pip's tries on a lesson's make_shape items and rewrites their asks. Runs after every gate:
 * from the third make_shape item on, every other one opens with Pip's try (the first ones stay the child's own, so
 * checking comes after making). A try that does not fit this grid is skipped.
 */
export function stampShapeScenesAndPip(challenges: ShapeBuilderChallenge[], band: ShapeBand, gridSize: number): void {
  let made = 0;
  for (const ch of challenges) {
    if (ch.type !== 'make_shape' || !ch.targetProperties) continue;
    made += 1;
    delete ch.pipStart; delete ch.outline;
    const ask = askOfTarget(ch.targetProperties);
    const outline = outlineFor(ask);
    if (outline) ch.outline = outline.thing;
    const pip = made >= 3 && made % 2 === 1 ? pipTryFor(ask) : undefined;
    if (pip && pipStartIsWrong(ask, pip, gridSize)) ch.pipStart = { points: pip.points.map(p => ({ ...p })), closed: pip.closed };
    ch.instruction = makeShapeText(ask, band, { outline, pip: !!ch.pipStart });
  }
}

const askOfTarget = (t: NonNullable<ShapeBuilderChallenge['targetProperties']>): ShapeAsk => ({
  sides: t.sides ?? 3,
  ...(t.rightAngles != null ? { rightAngles: t.rightAngles } : {}),
  ...(t.parallelPairs != null ? { parallelPairs: t.parallelPairs } : {}),
  ...(t.equalSides === 'all' ? { equalSides: 'all' as const } : {}),
  ...(t.linesOfSymmetry != null ? { linesOfSymmetry: t.linesOfSymmetry } : {}),
});

/** Whether the shape on the grid is still exactly Pip's try (the child has not changed it yet). */
export const isPipsTry = (start: PipStart | undefined, view: { points: readonly Pt[]; closed: boolean }): boolean =>
  !!start && start.closed === view.closed && start.points.length === view.points.length
    && start.points.every((p, i) => p.x === view.points[i].x && p.y === view.points[i].y);
