import { describe, expect, it } from 'vitest';
import {
  addTry, choiceProblems, currentObjective, pickProblems, pieceManifest, pieceMenu, recordResult, resultOf, startObjectives, type PiecePick,
} from './pieces';

const objectives = [
  { id: 'o1', text: 'Count objects from 5 to 10', verb: 'apply', grade: 'K' },
  { id: 'o2', text: 'Show a number on a number line', verb: 'apply', grade: 'K' },
];

const pick = (more: Partial<PiecePick> = {}): PiecePick => ({
  componentId: 'ten-frame', evalMode: 'build', title: 'Eggs in the carton',
  intent: 'Build 6 to 9 on a ten frame of eggs, starting with five given.',
  open: 'Look, an egg carton with ten spots!',
  teach: ['Five eggs fill the top row. One more starts the next row, and that makes six.'],
  handOver: 'Now you try. Fill the carton!',
  right: 'Yes! Five and two more make seven.',
  miss: 'Let us count again. Five on top, then one at a time on the bottom.',
  ...more,
});

describe('the beta tutor menu', () => {
  it('offers every mode a lesson can judge, spoken boss modes included', () => {
    const menu = pieceMenu('Kindergarten');
    expect(menu.some(o => o.componentId === 'ten-frame' && o.evalMode === 'build')).toBe(true);
    // Spoken answers go through the item's own boss path (Chris, 12-28): the director writes Pip's reply, the observer judges it.
    expect(menu.some(o => o.componentId === 'ten-frame' && o.evalMode === 'subitize')).toBe(true);
    expect(menu.some(o => o.componentId === 'counting-board' && o.evalMode === 'count')).toBe(true);
    // A pre-reader gets no 3D camera to steer and nothing to type.
    expect(menu.some(o => o.componentId === 'construction-site-diorama')).toBe(false);
    expect(pieceMenu('Grade 3').some(o => o.componentId === 'construction-site-diorama')).toBe(true);
    // The whole catalog, not a hand-picked few: an excavator lesson has its own activities.
    expect(pieceMenu('Grade 3').some(o => o.componentId === 'excavator-arm-simulator')).toBe(true);
    expect(menu.some(o => o.componentId === 'foundation-explorer')).toBe(true);
    expect(new Set(menu.map(o => o.componentId)).size).toBeGreaterThan(100);
    expect(new Set(pieceMenu('Grade 3').map(o => o.componentId)).size).toBeGreaterThan(new Set(menu.map(o => o.componentId)).size);
  });
});

describe('a pick', () => {
  const menu = pieceMenu();
  it('passes when it is on the menu and its lines follow the rules', () => {
    expect(pickProblems(pick(), menu)).toEqual([]);
  });
  it('is refused off the menu, or when it repeats the piece just missed', () => {
    expect(pickProblems(pick({ componentId: 'bar-model' }), menu).join(' ')).toMatch(/menu/);
    expect(pickProblems(pick(), menu, [{ componentId: 'ten-frame', evalMode: 'build' }]).join(' ')).toMatch(/just missed/);
  });
  it('holds Pip\'s lines to the director\'s rules', () => {
    expect(pickProblems(pick({ miss: 'Great job! Try again.' }), menu).join(' ')).toMatch(/praises/);
    expect(pickProblems(pick({ teach: ['How many eggs are there?'] }), menu).join(' ')).toMatch(/must not ask/);
    expect(pickProblems(pick({ open: 'Click the button on the screen.' }), menu).join(' ')).toMatch(/talks about the app/);
    expect(pickProblems(pick({ handOver: 'Find the number Pip asks for.' }), menu).join(' ')).toMatch(/names Pip/);
    expect(pickProblems(pick({ teach: ['Five fill the top row.', 'One more starts the next row.'] }), menu).join(' ')).toMatch(/exactly one/);
    expect(pickProblems(pick({ open: '' }), menu)).toEqual([]);
  });
  it('lets the tutor say nothing on the menu teaches the objective', () => {
    expect(choiceProblems({ componentId: 'none', evalMode: 'none', title: 'none', intent: 'none' }, menu)).toEqual([]);
  });
});

describe('deciding after a piece', () => {
  it('a right piece closes the objective and goes to the next', () => {
    let runs = addTry(startObjectives(objectives), 'o1', { instanceId: 'p1', componentId: 'ten-frame', evalMode: 'build' });
    const [after, decision] = recordResult(runs, 'p1', 'right');
    runs = after;
    expect(runs[0].status).toBe('got');
    expect(decision).toEqual({ next: 'objective', objectiveId: 'o2', because: 'got' });
  });
  it('a miss stays on the objective; the second miss moves on', () => {
    let runs = addTry(startObjectives(objectives), 'o1', { instanceId: 'p1', componentId: 'ten-frame', evalMode: 'build' });
    let decision;
    [runs, decision] = recordResult(runs, 'p1', 'miss');
    expect(decision).toEqual({ next: 'again', objectiveId: 'o1' });
    expect(currentObjective(runs)?.objective.id).toBe('o1');
    runs = addTry(runs, 'o1', { instanceId: 'p2', componentId: 'counting-board', evalMode: 'give_me_n' });
    [runs, decision] = recordResult(runs, 'p2', 'miss');
    expect(runs[0].status).toBe('moved_on');
    expect(decision).toEqual({ next: 'objective', objectiveId: 'o2', because: 'moved_on' });
  });
  it('the last objective done ends the lesson', () => {
    let runs = startObjectives(objectives.slice(0, 1));
    runs = addTry(runs, 'o1', { instanceId: 'p1', componentId: 'ten-frame', evalMode: 'build' });
    expect(recordResult(runs, 'p1', 'right')[1]).toEqual({ next: 'done' });
  });
  it('reads the activity\'s score (0-100): most items right is a pass', () => {
    expect(resultOf({ success: true, score: 100 })).toBe('right');
    expect(resultOf({ success: true, score: 60 })).toBe('miss');
    expect(resultOf(undefined)).toBe('miss');
  });
});

describe('building a piece', () => {
  it('is a one-item manifest stamped with its objective, as a lesson item is', () => {
    const m = pieceManifest({ topic: 'Counting', gradeLevel: 'kindergarten', objective: objectives[0], pick: pick(), instanceId: 'beta-1' });
    expect(m.layout).toHaveLength(1);
    expect(m.layout?.[0]).toMatchObject({ componentId: 'ten-frame', instanceId: 'beta-1', objectiveIds: ['o1'],
      config: { targetEvalMode: 'build', objectiveId: 'o1', objectiveText: 'Count objects from 5 to 10', objectiveGrade: 'K' } });
  });
});
