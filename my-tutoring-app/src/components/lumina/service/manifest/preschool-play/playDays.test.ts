import { letterAsk } from '../../core/agent-canvas/letterAsk';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/authApiClient', () => ({ authApi: {} })); // Firebase needs a key to load; nothing here saves.

import { CANVAS_LIBRARY } from '../../core/agent-canvas/library';
import { CANVAS_PILOT } from '../../core/agent-canvas/library/pilot';
import { PRESCHOOL_LESSON, findCanvas, isPreschoolCanvas, preschoolRun } from '../../core/agent-canvas/canvasCandidates';
import { generateComponentContent } from '../../lessonService';
import { PLAY_CANVASES } from './playCanvases';
import { PLAY_DAYS, PLAY_PROBLEMS_PER_CANVAS, REST_DAYS, getPlayDay, oneCanvasPlayId, playableCanvases } from './playDays';
import { buildPlayDayBrief, buildPlayDayManifest } from './play-day-manifest';
import { BAR, CANVAS_MOTOR, MOTOR_LADDER, type MotorStep } from './playMotor';
import { CANVAS_NUMBER, NUMBER_LADDER, type NumberStep } from './playSteps';
import { SESSION_NEW } from './playSessions';
import { finishedPlayDays, localDate, mergeLogs, todaysPlayDay } from './playDayProgress';

const THINKING = ['Number', 'Size, shape and pattern', 'Letters', 'Sorting and the world', 'Memory and attention', 'Building'];
const FINISHERS = ['Listening and doing', 'Words', 'Stories', 'Feelings and friends'];
const TIERS = ['age-3', 'age-4', 'ready-for-k', 'kindergarten'] as const;
const rank = (t: (typeof TIERS)[number]) => TIERS.indexOf(t);
const ladder = JSON.parse(readFileSync('qa/canvas/ladder/ladder.json', 'utf8')) as Array<
  { strand: string } & Record<'three' | 'four' | 'five', Array<[string, string]>> & { k: string[] }>;

describe('play canvases', () => {
  it('describes every ladder canvas as the ladder and the library do', () => {
    const rungs = ladder.flatMap(s => (['three', 'four', 'five'] as const).flatMap((age, i) =>
      s[age].map(([id]) => ({ id, strand: s.strand, tier: TIERS[i] }))));
    for (const s of ladder) for (const id of s.k) if (PLAY_CANVASES[id]) expect(PLAY_CANVASES[id], id).toMatchObject({ strand: s.strand, tier: 'kindergarten' });
    // A rung still being built has no library entry, so it cannot be played yet.
    for (const r of rungs.filter(r => findCanvas(r.id))) expect(PLAY_CANVASES[r.id], `${r.id} is on the ladder: add it to playCanvases.ts and a play day`).toMatchObject({ strand: r.strand, tier: r.tier });
    const library = [...CANVAS_LIBRARY, ...CANVAS_PILOT];
    for (const [id, c] of Object.entries(PLAY_CANVASES)) {
      const entry = library.find(e => e.id === id);
      expect(entry, id).toBeDefined();
      expect(c.tier === 'kindergarten' ? entry!.grades.includes('K') : isPreschoolCanvas(entry!), id).toBe(true);
      expect({ title: c.title, subject: c.subject }).toEqual({ title: entry!.title, subject: entry!.subject });
    }
  });
});

describe('play days', () => {
  it('plays every canvas at least once, and something new every day', () => {
    const met = new Set<string>();
    for (const d of PLAY_DAYS) {
      expect(met.has(d.canvases[1]), `${d.title}: the middle canvas is new`).toBe(false);
      d.canvases.forEach(id => met.add(id));
    }
    // A session brings in the rest (`playSessions.test.ts`).
    expect(Object.keys(PLAY_CANVASES).filter(id => !met.has(id) && !SESSION_NEW[id])).toEqual([]);
  });

  it('rests a canvas before it comes back', () => {
    const last = new Map<string, number>();
    PLAY_DAYS.forEach((d, i) => d.canvases.forEach(id => {
      if (last.has(id)) expect(i - last.get(id)!, `${id} on ${d.title}`).toBeGreaterThanOrEqual(REST_DAYS);
      last.set(id, i);
    }));
  });

  it('runs hands, thinking, calm; climbs the tiers; and fits a preschool lesson', () => {
    const met = new Set<string>();
    PLAY_DAYS.forEach((d, i) => {
      const [warm, think, finish] = d.canvases.map(id => PLAY_CANVASES[id]);
      if (THINKING.includes(warm.strand) || FINISHERS.includes(warm.strand)) expect(met.has(d.canvases[0]), `${d.title}: warm-up is an old friend`).toBe(true);
      expect(THINKING, d.title).toContain(think.strand);
      expect(FINISHERS, d.title).toContain(finish.strand);
      expect(Math.max(...[warm, think, finish].map(c => rank(c.tier))), d.title).toBeLessThanOrEqual(rank(d.tier));
      if (i) expect(rank(d.tier)).toBeGreaterThanOrEqual(rank(PLAY_DAYS[i - 1].tier));
      expect(preschoolRun(d.canvases.map(id => findCanvas(id)!)), d.title).toHaveLength(3);
      d.canvases.forEach(id => met.add(id));
    });
    expect(PLAY_PROBLEMS_PER_CANVAS).toBe(PRESCHOOL_LESSON.perCanvas);
  });
});

describe('the hand-skill ladder (playMotor.ts)', () => {
  /** The first mouse week climbs a rung a day; the later rules start after it. */
  const FIRST_WEEK = 5;
  /** A move is new until it has been played on this many canvases. */
  const NEW = 2;
  /** Days a half-learned move may rest before it must come back. */
  const FILL_WITHIN = 8;

  it('names the move every play canvas needs, and every move has its easiest canvas', () => {
    expect(Object.keys(CANVAS_MOTOR).sort()).toEqual(Object.keys(PLAY_CANVASES).sort());
    for (const [step, rung] of Object.entries(MOTOR_LADDER)) {
      if (rung.intro) expect(CANVAS_MOTOR[rung.intro], `${step} comes in with ${rung.intro}`).toBe(step);
      if (rung.after) expect(MOTOR_LADDER[rung.after], step).toBeDefined();
    }
  });

  it('brings each move in on its easiest canvas, after the move below it, one new move a day and never on the new idea', () => {
    const met: Partial<Record<MotorStep, number>> = {};
    const lastDay: Partial<Record<MotorStep, number>> = {};
    PLAY_DAYS.forEach((d, i) => {
      for (const [s, n] of Object.entries(met) as Array<[MotorStep, number]>) {
        if (MOTOR_LADDER[s].after && n < BAR) expect(i - lastDay[s]!, `${d.title}: ${s} was left half learned`).toBeLessThanOrEqual(FILL_WITHIN);
      }
      const before = { ...met };
      const fresh = new Set<MotorStep>();
      d.canvases.forEach((id, k) => {
        const s = CANVAS_MOTOR[id], rung = MOTOR_LADDER[s], seen = met[s] ?? 0;
        if (!seen && rung.intro) expect(id, `${d.title}: ${s} comes in with ${rung.intro}`).toBe(rung.intro);
        if (!seen && rung.after) expect(met[rung.after] ?? 0, `${d.title}: ${id} needs ${rung.after} first`).toBeGreaterThanOrEqual(rung.bar!);
        // After the first week the thinking canvas only uses a move from an earlier day, not one met minutes ago.
        if (k === 1 && s !== 'tap') expect((i < FIRST_WEEK - 1 ? met[s] : before[s]) ?? 0, `${d.title}: ${s} is new on the new idea`).toBeGreaterThan(0);
        if (rung.after && seen < NEW) fresh.add(s);
        met[s] = seen + 1;
        lastDay[s] = i;
      });
      expect(fresh.size, `${d.title}: two new moves in a day`).toBeLessThanOrEqual(1);
    });
  });

  it('mixes the hands after the first week', () => {
    PLAY_DAYS.slice(FIRST_WEEK).forEach(d => {
      const steps = d.canvases.map(id => CANVAS_MOTOR[id]);
      expect(new Set(steps).size, `${d.title}: one move three times`).toBeGreaterThan(1);
      expect(steps.filter(s => MOTOR_LADDER[s].moving).length, `${d.title}: three canvases of holding and moving`).toBeLessThan(3);
    });
  });
});

describe('the number ladder (playSteps.ts)', () => {
  it('names the step of every age 3 and age 4 Number canvas, and every step builds on a step', () => {
    const number = Object.entries(PLAY_CANVASES).filter(([, c]) => c.strand === 'Number' && c.tier !== 'ready-for-k').map(([id]) => id);
    expect(Object.keys(CANVAS_NUMBER).sort()).toEqual(number.sort());
    for (const [s, rung] of Object.entries(NUMBER_LADDER)) {
      if (rung.after) expect(NUMBER_LADDER[rung.after], s).toBeDefined();
      if (rung.review) expect(PLAY_CANVASES[rung.review], `${s} reviews ${rung.review}`).toBeDefined();
    }
  });

  it('brings in a step only after the step it builds on, and a review canvas before the step that reviews it', () => {
    const met = new Map<NumberStep, number>(), seen = new Map<string, number>();
    PLAY_DAYS.forEach((d, i) => d.canvases.forEach(id => {
      if (!seen.has(id)) seen.set(id, i);
      const s = CANVAS_NUMBER[id];
      if (!s || met.has(s)) return;
      const after = NUMBER_LADDER[s].after;
      if (after) expect(met.get(after), `${d.title}: ${id} (${s}) needs ${after} on an earlier day`).toBeLessThan(i);
      met.set(s, i);
    }));
    for (const [s, rung] of Object.entries(NUMBER_LADDER)) {
      if (rung.review && met.has(s as NumberStep)) expect(seen.get(rung.review)!, `${s} reviews ${rung.review}`).toBeLessThanOrEqual(met.get(s as NumberStep)!);
    }
  });
});

describe('play-day manifest', () => {
  it('lays out one canvas per block, with its own skill and no intro or quiz', () => {
    const day = PLAY_DAYS[0];
    const m = buildPlayDayManifest(day, { studentId: '1004' });
    expect(m.layout!.map(i => i.componentId)).toEqual(['agent-canvas', 'agent-canvas', 'agent-canvas']);
    expect(m.layout!.map(i => i.config!.canvasId)).toEqual([...day.canvases]);
    expect(m.layout![0].config).toMatchObject({
      maxProblems: 4, pilotStudentId: '1004', objectiveId: 'obj1', objectiveGrade: 'preschool',
      ownSkill: { title: 'Pop the Bubbles', subject: 'LANGUAGE_ARTS' },
    });
    expect(buildPlayDayBrief(day).objectives.map(o => o.id)).toEqual(m.objectiveBlocks.map(b => b.objectiveId));
  });

  it('plays one canvas on its own', () => {
    const m = buildPlayDayManifest(getPlayDay(oneCanvasPlayId('quick-look'))!);
    expect(m.topic).toBe('Quick Look');
    expect(m.layout!.map(i => i.config!.canvasId)).toEqual(['quick-look']);
    expect(getPlayDay(oneCanvasPlayId('no-such-canvas'))).toBeUndefined();
  });

  it('asks each canvas for the run the plan gives it', () => {
    const day = PLAY_DAYS.find(d => d.canvases[1] === 'feed-the-hippo')!;
    const m = buildPlayDayManifest(day, { sets: { 'feed-the-hippo': 'easy' } });
    expect(m.layout!.map(i => i.config!.set)).toEqual([undefined, 'easy', undefined]);
  });

  it('leaves out a held canvas, but never empties a day', () => {
    const day = PLAY_DAYS[0];
    expect(buildPlayDayManifest(day, { held: [day.canvases[1]] }).layout!.map(i => i.config!.canvasId)).toEqual([day.canvases[0], day.canvases[2]]);
    expect(playableCanvases(day, day.canvases)).toEqual([...day.canvases]);
  });

  it('builds every day into playable canvases with the real generator', async () => {
    const lettersAsked = new Set<string>();
    for (const day of PLAY_DAYS) {
      const m = buildPlayDayManifest(day, { studentId: '1004' });
      for (const item of m.layout!) {
        const { data } = await generateComponentContent(item, m.topic, m.gradeLevel) as { data: { canvasId: string; gradeBand?: string; challenges: Array<{ params?: Record<string, unknown> }> } };
        expect(data.canvasId).toBe(item.config!.canvasId);
        expect(data.gradeBand ?? '', data.canvasId).not.toMatch(/Use simple/);
        expect(data.challenges.length, data.canvasId).toBeGreaterThan(0);
        // A letter canvas asks every one of its letters; the others stop at the cap.
        const letters = data.challenges.every(c => letterAsk(c.params));
        if (letters) expect(data.challenges.length, data.canvasId).toBe(findCanvas(data.canvasId)!.entry.problems);
        else expect(data.challenges.length, data.canvasId).toBeLessThanOrEqual(PLAY_PROBLEMS_PER_CANVAS);
        if (letters) lettersAsked.add(data.canvasId);
      }
    }
    expect(Array.from(lettersAsked)).toEqual(expect.arrayContaining(['say-the-sounds-nmdch', 'letter-sounds-keh', 'say-the-names-nmdck']));
  });
});

describe('which day is today', () => {
  const [one, two, three] = PLAY_DAYS;
  const today = '2026-12-12';
  it('gives every day its own id', () => expect(new Set(PLAY_DAYS.map(d => d.id)).size).toBe(PLAY_DAYS.length));

  it('is the first day not had: one left half way comes back today only', () => {
    expect(todaysPlayDay({}, today)).toBe(one);
    expect(todaysPlayDay({ [one.id]: { started_on: today } }, today)).toBe(one);
    expect(todaysPlayDay({ [one.id]: { started_on: today, finished_on: today } }, today)).toBe(two);
    expect(todaysPlayDay({ [one.id]: { started_on: '2026-12-11' } }, today)).toBe(two);
    // A day picked out of order is skipped when its turn comes.
    expect(todaysPlayDay({ [one.id]: { finished_on: '2026-12-10' }, [two.id]: { finished_on: '2026-12-01' } }, today)).toBe(three);
    const all = Object.fromEntries(PLAY_DAYS.map((d, i) => [d.id, { finished_on: i === 4 ? '2026-10-01' : '2026-11-01' }]));
    expect(todaysPlayDay(all, today)).toBe(PLAY_DAYS[4]);
    expect(localDate(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });

  it('starts at the level the child starts at, then keeps the same order', () => {
    const at = PLAY_DAYS.findIndex(d => d.tier === 'age-4');
    expect(todaysPlayDay({}, today, 'age-3')).toBe(one);
    expect(todaysPlayDay({}, today, 'age-4')).toBe(PLAY_DAYS[at]);
    expect(todaysPlayDay({ [PLAY_DAYS[at].id]: { finished_on: today } }, today, 'age-4')).toBe(PLAY_DAYS[at + 1]);
    // The days below the start never come up, even when every other day has been had.
    const all = Object.fromEntries(PLAY_DAYS.slice(at).map((d, i) => [d.id, { finished_on: i === 3 ? '2026-10-01' : '2026-11-01' }]));
    expect(todaysPlayDay(all, today, 'age-4')).toBe(PLAY_DAYS[at + 3]);
  });

  it('joins the profile and this browser, and lists finished days latest first', () => {
    const log = mergeLogs({ [one.id]: { started_on: '2026-12-01' }, [two.id]: { finished_on: '2026-12-03' } }, { [one.id]: { finished_on: '2026-12-02' } });
    expect(log[one.id]).toEqual({ started_on: '2026-12-01', finished_on: '2026-12-02' });
    expect(finishedPlayDays(log).map(f => f.day.id)).toEqual([two.id, one.id]);
  });
});
