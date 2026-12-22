import { describe, expect, it } from 'vitest';
import { bandOf } from '../surfaces';
import { canvasBand, canvasDifficulty, demandIssues, explainIssues, leverIssues, leverShapeIssues, bandsOf, practiceIssues } from './canvasPractice';
import { canvasLesson, pickProblems, type CanvasProblem } from '../../core/agent-canvas/canvasLesson';
import type { PlayStep } from './stage';

const tap = (target: string): PlayStep => ({ do: 'click', target });
const SOURCE = 'function Display({ params, lumina }) { lumina.goal(false); lumina.scene({ n: params.n }); return <div id="a">{params.n}</div>; }';

describe('canvas difficulty', () => {
  it('is absent without a demand, so a spec written before it is unchanged', () => {
    expect(canvasDifficulty({ proof: [tap('#a')] })).toBeUndefined();
    expect(demandIssues(undefined)).toEqual([]);
    expect(demandIssues({ support: 'lots', case: 'familiar' })[0]).toMatch(/demand is/);
  });

  it('rises as support comes off and the case moves from the taught one, and counts the actions of the proof', () => {
    const score = (support: string, kind: string, acts = 1) => canvasDifficulty({ demand: { support, case: kind }, proof: Array.from({ length: acts }, () => tap('#a')) })!.score;
    const ladder = [score('shown', 'familiar'), score('none', 'familiar'), score('none', 'varied'), score('none', 'tempting'), score('none', 'reversed')];
    expect(ladder).toEqual([...ladder].sort((a, b) => a - b));
    expect(new Set(ladder).size).toBe(5);
    expect(canvasDifficulty({ demand: { support: 'shown', case: 'familiar' }, proof: [tap('#a')] })).toMatchObject({ band: 'easy', score: 0 });
    expect(canvasDifficulty({ demand: { support: 'none', case: 'reversed' }, proof: [tap('#a')] })!.band).toBe('hard');
    expect(score('shown', 'familiar', 4)).toBeGreaterThan(score('shown', 'familiar', 1));
    // A wait is not something the child does.
    expect(canvasDifficulty({ demand: { support: 'shown', case: 'familiar' }, proof: [tap('#a'), { do: 'wait', ms: 300 }] })!.score).toBe(0);
  });

  it('cuts bands where the kit\'s surfaces do', () => {
    for (const s of [0, 1.49, 1.5, 2.49, 2.5, 4]) expect(canvasBand(s)).toBe(bandOf(s));
  });

  it('an explained idea adds what the kit\'s teach surface adds', () => {
    const teach = { character: 'Mo', holds: 'forty one has four ones', idea: 'the first digit counts the tens', presses: ['But the four comes first.'] };
    const plain = canvasDifficulty({ demand: { support: 'none', case: 'familiar' } })!.score;
    expect(canvasDifficulty({ demand: { support: 'none', case: 'familiar' }, teach })!.score).toBeCloseTo(plain + 1.6);
  });
});

describe('canvas levers', () => {
  const easy = canvasDifficulty({ demand: { support: 'shown', case: 'familiar' }, proof: [tap('#a')] });
  const hard = canvasDifficulty({ demand: { support: 'none', case: 'tempting' }, proof: [tap('#a')] });
  const base = { ask: 'How many eggs are in the order?', spoken: { answer: 14 }, difficulty: hard };
  const played = { playIssues: [], sameScreen: false, spoken: { answer: 14 }, difficulty: easy };

  it('a help keeps the answer and changes the screen', () => {
    expect(leverIssues({ kind: 'help', says: 'Here are the cartons.' }, base, played)).toEqual([]);
    expect(leverIssues({ kind: 'help', says: 'Here are the cartons.' }, base, { ...played, sameScreen: true })[0]).toMatch(/changes nothing the child sees/);
    expect(leverIssues({ kind: 'help', says: 'Here are the cartons.' }, base, { ...played, spoken: { answer: 41 } })[0]).toMatch(/changes the answer/);
    expect(leverIssues({ kind: 'help', says: 'There are fourteen.' }, base, played)[0]).toMatch(/names the answer/);
    expect(leverIssues({ kind: 'help', says: 'Look.' }, { ...base, difficulty: easy }, { ...played, difficulty: hard })[0]).toMatch(/harder/);
  });

  it('a help on a said choice may leave the choices out or say them all, and may not single one out', () => {
    const menu = { answer: 'dog', choices: ['cat', 'dog', 'hat'] };
    const says = (line: string) => leverIssues({ kind: 'help', says: line }, { ...base, spoken: menu }, { ...played, spoken: menu });
    expect(says('Tap Owl. He says how two of them end.')).toEqual([]);
    expect(says('Cat, dog, hat. Tap Owl.')).toEqual([]);
    expect(says('Listen to dog.')[0]).toMatch(/names the answer/);
  });

  it('a simplify is easier by the computed difficulty and plays both ways', () => {
    expect(leverIssues({ kind: 'simplify', says: 'Try a smaller order.' }, base, { ...played, spoken: { answer: 12 } })).toEqual([]);
    expect(leverIssues({ kind: 'simplify', says: 'Try a smaller order.' }, base, { ...played, difficulty: hard })[0]).toMatch(/not easier/);
    expect(leverIssues({ kind: 'simplify', says: 'Try a smaller order.' }, { ...base, difficulty: undefined }, played)[0]).toMatch(/needs demand/);
    expect(leverIssues({ kind: 'simplify', says: 'Try a smaller order.' }, base, { ...played, playIssues: ['its proof ends with the goal unmet'] })).toContain('its proof ends with the goal unmet');
  });

  it('refuses a malformed lever and more levers than the kit\'s slots', () => {
    expect(leverShapeIssues(undefined)).toEqual([]);
    expect(leverShapeIssues([{ kind: 'hint', when: 'a', says: 'b', params: { x: 1 } }])[0]).toMatch(/kind is help or simplify/);
    expect(leverShapeIssues([{ kind: 'help', when: 'a', says: 'b', params: {} }])[0]).toMatch(/params/);
    const help = { kind: 'help', when: 'a', says: 'b', params: { x: 1 } };
    expect(leverShapeIssues([help, help, help]).join()).toMatch(/at most 2 help/);
  });
});

describe('explain and practice', () => {
  it('an explain item meets the kit\'s teach rules against the ask and the screen', () => {
    const teach = { character: 'Mo', holds: 'the bigger fish tank has more fish', idea: 'count each group to know which has more', presses: [] };
    expect(explainIssues(undefined, 'Tell Mo.')).toEqual([]);
    expect(explainIssues(teach, 'Tell Mo which tank has more and how you know.')).toEqual([]);
    expect(explainIssues(teach, 'Count each group to know which has more.')[0]).toMatch(/says the idea/);
    expect(explainIssues(teach, 'Tell Mo.', 'Count each group to know which has more')[0]).toMatch(/text on screen/);
  });

  it('a practice spec takes support off, includes a case that is not the taught one, and gets harder', () => {
    const p = (support: string, kind: string, help = true) => {
      const demand = { support, case: kind };
      return { demand, difficulty: canvasDifficulty({ demand, proof: [tap('#a')] }), ...(help ? { levers: [{ kind: 'help' as const }] } : {}) };
    };
    const practice = { bloom: 'apply', knows: 'a teen number is one ten and some ones' };
    const ladder = [p('shown', 'familiar'), p('none', 'familiar'), p('none', 'varied'), p('none', 'tempting')];
    expect(practiceIssues(undefined, [])).toEqual([]);
    expect(practiceIssues(practice, ladder)).toEqual([]);
    expect(practiceIssues({ bloom: 'apply' }, ladder)[0]).toMatch(/knows/);
    expect(practiceIssues(practice, ladder.slice(0, 3))[0]).toMatch(/4 or more/);
    expect(practiceIssues(practice, [...ladder.slice(0, 3), {}])[0]).toMatch(/state no demand/);
    expect(practiceIssues(practice, ladder.map(() => p('shown', 'familiar'))).join(' ')).toMatch(/support "none"[^]*tempting[^]*harder than the first/);
    expect(practiceIssues(practice, [...ladder.slice(0, 3), p('none', 'tempting', false)])[0]).toMatch(/problem 4 has no help lever/);
    expect(bandsOf(ladder)).toEqual(['easy', 'medium']);
  });
});

describe('a lesson built from practice problems', () => {
  const problem = (n: number, extra: Partial<CanvasProblem> = {}): CanvasProblem => ({ params: { n }, ask: `Make ${n}.`, goal: `n is ${n}`, proof: [tap('#a')], miss: [tap('#b')], ...extra });

  it('carries each problem\'s difficulty, its levers in the kit\'s slots, and an explain item with no playthrough', () => {
    const difficulty = canvasDifficulty({ demand: { support: 'none', case: 'familiar' }, proof: [tap('#a')] })!;
    const lesson = canvasLesson({ title: 'Egg Orders', ask: '', goal: '', html: '', source: SOURCE, params: {}, proof: [], scene: null, agentDebug: {} as never, problems: [
      problem(14, { difficulty, levers: [
        { kind: 'help', when: 'the learner reverses the digits', says: 'Here are the cartons.', params: { n: 14, frames: true }, proof: [tap('#a')], miss: [tap('#b')] },
        { kind: 'simplify', when: 'the help did not land', says: 'Try a smaller order.', params: { n: 12 }, ask: 'Make 12.', proof: [tap('#a')], miss: [tap('#b')] },
      ] }),
      problem(41),
      { params: { n: 14 }, ask: 'Tell Mo what the 1 in 14 means.', goal: 'explains the ten', proof: [], miss: [],
        teach: { character: 'Mo', holds: 'fourteen is one egg and four eggs', idea: 'the one stands for one full carton of ten', presses: [] } },
    ] });
    const [first, second, third] = lesson.challenges;
    expect(first.difficulty).toEqual(difficulty);
    expect(first.levers?.map(l => [l.id, l.kind, l.item.params])).toEqual([['help_1', 'help', { n: 14, frames: true }], ['simpler_1', 'simplify', { n: 12 }]]);
    expect(first.levers?.[1].item.ask).toBe('Make 12.');
    expect(second.levers).toBeUndefined();
    expect(second.difficulty).toBeUndefined();
    expect(third.teach?.character).toBe('Mo');
  });

  it('shows the run of problems nearest the asked band only when there are more than a lesson holds', () => {
    const scored = [0, 0.6, 1.2, 1.8, 2.4, 3].map(score => ({ difficulty: { band: canvasBand(score), score, reasons: [] } }));
    expect(pickProblems(scored, 5)).toEqual(scored.slice(0, 5));
    expect(pickProblems(scored, 5, 'hard')).toEqual(scored.slice(1));
    expect(pickProblems(scored, 5, 'easy')).toEqual(scored.slice(0, 5));
    expect(pickProblems(scored.slice(0, 4), 5, 'hard')).toHaveLength(4);
    expect(pickProblems([...scored.slice(0, 5), {}], 5, 'hard')).toHaveLength(5);
  });
});
