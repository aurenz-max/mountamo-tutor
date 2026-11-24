/**
 * A practice canvas as a served lesson (2026-11-23): the generator's own builder, on the two canvases the capabilities
 * were built with, as the gate stored them. A canvas written before the capabilities is served as it was.
 */
import { describe, expect, it } from 'vitest';
import { libraryLesson } from './agent-canvas';
import { findCanvas, canvasLine } from './canvasCandidates';

const serve = async (id: string) => libraryLesson(findCanvas(id)!.entry, 'grade 1');

describe('a practice canvas served to a lesson', () => {
  it.each(['egg-orders', 'party-chairs'])('%s keeps its five built problems and its explain item, each with what the gate stored', async (id) => {
    const lesson = await serve(id);
    expect(lesson.challenges).toHaveLength(6);
    const built = lesson.challenges.slice(0, 5), explain = lesson.challenges[5];
    // Code-computed difficulty on every problem, rising from the first to the hardest.
    expect(built.every(c => c.difficulty)).toBe(true);
    expect(Math.max(...built.map(c => c.difficulty!.score))).toBeGreaterThan(built[0].difficulty!.score);
    // Every problem with the structure off the screen carries a help that keeps its params' problem and a simplify.
    const levered = built.filter(c => c.levers?.length);
    expect(levered.length).toBeGreaterThanOrEqual(3);
    for (const c of levered) {
      // One or two helps, then the simplify, in the kit's slots.
      expect(c.levers!.map(l => l.id).filter(id => id !== 'help_2')).toEqual(['help_1', 'simpler_1']);
      const help = c.levers![0], simpler = c.levers!.at(-1)!;
      for (const h of c.levers!.filter(l => l.kind === 'help')) expect(h.item.spoken?.answer).toEqual(c.spoken?.answer);
      expect(help.item.params).not.toEqual(c.params);
      expect(simpler.item.difficulty!.score).toBeLessThan(c.difficulty!.score);
    }
    expect(explain.teach?.character).toBe('Mo');
    expect(explain.spoken).toBeUndefined();
  });

  it('the curator\'s line for a practice canvas says what the learner already knows', () => {
    const entry = findCanvas('egg-orders')!.entry;
    expect(entry.bands).toEqual(['easy', 'medium', 'hard']);
    expect(canvasLine(entry)).toContain(`Practice: the learner already knows ${entry.knows}`);
  });

  it('a canvas written before the capabilities has none of them', async () => {
    const lesson = await serve('ten-first');
    expect(lesson.challenges.some(c => c.difficulty || c.levers || c.teach)).toBe(false);
    expect(canvasLine(findCanvas('ten-first')!.entry)).not.toContain('Practice:');
  });
});
