import { describe, expect, it } from 'vitest';
import { activityView, hasEmptyTaskList } from './activityView';
import { decideFit, secondIsBetter, type FitVerdict } from './fitGate';

describe('activityView', () => {
  it('keeps prompts and answer keys, drops scaffolding text and ids', () => {
    const view = activityView({ type: 'ten-frame', data: { title: 'Teens', challenges: [
      { id: 'c1', type: 'build_teen', targetCount: 11, hint: 'Count on from ten.', narration: 'Here we go', instruction: 'Make 11!' },
    ] } });
    expect(view.title).toBe('Teens');
    expect(view.tasks).toEqual(['build_teen | Make 11! | targetCount=11']);
    expect(JSON.stringify(view)).not.toMatch(/Count on from ten|Here we go|c1/);
  });

  it('reads an answer key written in ids as labels', () => {
    const view = activityView({ challenges: [{ type: 'sequence', instruction: 'Order the day.',
      events: [{ id: 'e1', label: 'Wake up' }, { id: 'e2', label: 'Lunch' }], correctOrder: ['e2', 'e1'] }] });
    expect(view.tasks[0]).toContain('correctOrder=[Lunch, Wake up]');
  });

  it('caps the number of tasks', () => {
    const view = activityView({ challenges: Array.from({ length: 10 }, (_, i) => ({ type: 't', instruction: `Q${i}` })) });
    expect(view.tasks).toHaveLength(6);
    expect(view.more).toBe(4);
  });
});

describe('decideFit', () => {
  const ok = { teaches: { noul: 0.6 }, numbers: { choice: 'all_inside', probabilities: { all_inside: 0.9 } }, grade_fit: { noul: 0.9 } };

  it('passes an activity that teaches the objective inside its numbers', () => {
    expect(decideFit(ok, []).pass).toBe(true);
  });

  it('fails a different skill, numbers outside the objective, or an out-of-grade task', () => {
    expect(decideFit({ ...ok, teaches: { noul: 0.05 } }, []).pass).toBe(false);
    expect(decideFit({ ...ok, numbers: { choice: 'some_outside', probabilities: { some_outside: 0.95 } } }, []).pass).toBe(false);
    expect(decideFit({ ...ok, grade_fit: { noul: 0.1 } }, []).pass).toBe(false);
  });

  it('fails on a blocking oracle violation even when Jev is unavailable', () => {
    const v = decideFit(null, [{ check: 'scope', where: 'c2', detail: 'target 49 > ceiling 20' }]);
    expect(v.pass).toBe(false);
    expect(v.notes[0]).toContain('scope');
  });

  it('never fails for lack of a judgment', () => {
    expect(decideFit(null, []).pass).toBe(true);
  });

  it('fails an activity with no tasks, so the slot is redrawn', () => {
    expect(decideFit(null, [], undefined, true).pass).toBe(false);
  });
});

describe('secondIsBetter', () => {
  const v = (notes: number, teaches: number | null) => ({ notes: Array(notes).fill('x'), teaches }) as unknown as FitVerdict;

  it('prefers fewer failures, then the attempt closer to the objective', () => {
    expect(secondIsBetter(v(2, 0.1), v(1, 0.05))).toBe(true);
    expect(secondIsBetter(v(1, 0.05), v(2, 0.19))).toBe(false);
    // The excavator quiz of 2026-12-23: both failed, and the redraw had lost the card-ordering task.
    expect(secondIsBetter(v(1, 0.17), v(1, 0.07))).toBe(false);
    expect(secondIsBetter(v(1, 0.07), v(1, 0.17))).toBe(true);
    expect(secondIsBetter(v(1, null), v(1, null))).toBe(true);
  });
});

describe('hasEmptyTaskList', () => {
  it('reads a present-but-empty task list as empty, wrapped or not', () => {
    expect(hasEmptyTaskList({ title: 'Say Why', items: [] })).toBe(true);
    expect(hasEmptyTaskList({ data: { challenges: [] } })).toBe(true);
    expect(hasEmptyTaskList({ items: [{ ask: 'Why?' }] })).toBe(false);
    expect(hasEmptyTaskList({ title: 'A card with no list' })).toBe(false);
  });

  it('finds the tasks of a build mode, which ships an empty challenges list beside them', () => {
    const pairs = { challenges: [], pairItems: [{ id: 'p1', ask: 'Find two words that rhyme.' }] };
    expect(hasEmptyTaskList(pairs)).toBe(false);
    expect(activityView(pairs).tasks[0]).toContain('Find two words that rhyme.');
    expect(hasEmptyTaskList({ data: { challenges: [], buildItems: [{ id: 'b1', word: 'cat' }] } })).toBe(false);
    expect(hasEmptyTaskList({ challenges: [], buildItems: [] })).toBe(true);
  });
});
