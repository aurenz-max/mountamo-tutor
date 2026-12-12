import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/authApiClient', () => ({ authApi: {} })); // Firebase needs a key to load; nothing here saves.

import { CANVAS_LIBRARY } from '../../core/agent-canvas/library';
import { CANVAS_PILOT } from '../../core/agent-canvas/library/pilot';
import { PRESCHOOL_LESSON, findCanvas, isPreschoolCanvas, preschoolRun } from '../../core/agent-canvas/canvasCandidates';
import { generateComponentContent } from '../../geminiService';
import { PLAY_CANVASES } from './playCanvases';
import { PLAY_DAYS, PLAY_PROBLEMS_PER_CANVAS, REST_DAYS, getPlayDay, oneCanvasPlayId, playableCanvases } from './playDays';
import { buildPlayDayBrief, buildPlayDayManifest } from './play-day-manifest';
import { finishedPlayDays, localDate, mergeLogs, todaysPlayDay } from './playDayProgress';

const THINKING = ['Number', 'Size, shape and pattern', 'Letters', 'Sorting and the world', 'Memory and attention'];
const FINISHERS = ['Listening and doing', 'Words', 'Stories', 'Feelings and friends'];
const TIERS = ['age-3', 'age-4', 'ready-for-k'] as const;
const rank = (t: (typeof TIERS)[number]) => TIERS.indexOf(t);
const ladder = JSON.parse(readFileSync('qa/canvas/ladder/ladder.json', 'utf8')) as Array<
  { strand: string } & Record<'three' | 'four' | 'five', Array<[string, string]>>>;

describe('play canvases', () => {
  it('describes every ladder canvas as the ladder and the library do', () => {
    const rungs = ladder.flatMap(s => (['three', 'four', 'five'] as const).flatMap((age, i) =>
      s[age].map(([id]) => ({ id, strand: s.strand, tier: TIERS[i] }))));
    // A rung still being built has no library entry, so it cannot be played yet.
    for (const r of rungs.filter(r => findCanvas(r.id))) expect(PLAY_CANVASES[r.id], `${r.id} is on the ladder: add it to playCanvases.ts and a play day`).toMatchObject({ strand: r.strand, tier: r.tier });
    const library = [...CANVAS_LIBRARY, ...CANVAS_PILOT];
    for (const [id, c] of Object.entries(PLAY_CANVASES)) {
      const entry = library.find(e => e.id === id);
      expect(entry, id).toBeDefined();
      expect(isPreschoolCanvas(entry!), id).toBe(true);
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
    expect(Object.keys(PLAY_CANVASES).filter(id => !met.has(id))).toEqual([]);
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

describe('play-day manifest', () => {
  it('lays out one canvas per block, with its own skill and no intro or quiz', () => {
    const day = PLAY_DAYS[0];
    const m = buildPlayDayManifest(day, { studentId: '1004' });
    expect(m.layout!.map(i => i.componentId)).toEqual(['agent-canvas', 'agent-canvas', 'agent-canvas']);
    expect(m.layout!.map(i => i.config!.canvasId)).toEqual([...day.canvases]);
    expect(m.layout![0].config).toMatchObject({
      maxProblems: 4, pilotStudentId: '1004', objectiveId: 'obj1', objectiveGrade: 'preschool',
      ownSkill: { title: 'Ball in the Box', subject: 'LANGUAGE_ARTS' },
    });
    expect(buildPlayDayBrief(day).objectives.map(o => o.id)).toEqual(m.objectiveBlocks.map(b => b.objectiveId));
  });

  it('plays one canvas on its own', () => {
    const m = buildPlayDayManifest(getPlayDay(oneCanvasPlayId('quick-look'))!);
    expect(m.topic).toBe('Quick Look');
    expect(m.layout!.map(i => i.config!.canvasId)).toEqual(['quick-look']);
    expect(getPlayDay(oneCanvasPlayId('no-such-canvas'))).toBeUndefined();
  });

  it('leaves out a held canvas, but never empties a day', () => {
    const day = PLAY_DAYS[0];
    expect(buildPlayDayManifest(day, { held: [day.canvases[1]] }).layout!.map(i => i.config!.canvasId)).toEqual([day.canvases[0], day.canvases[2]]);
    expect(playableCanvases(day, day.canvases)).toEqual([...day.canvases]);
  });

  it('builds every day into playable canvases with the real generator', async () => {
    for (const day of PLAY_DAYS) {
      const m = buildPlayDayManifest(day, { studentId: '1004' });
      for (const item of m.layout!) {
        const { data } = await generateComponentContent(item, m.topic, m.gradeLevel) as { data: { canvasId: string; gradeBand?: string; challenges: unknown[] } };
        expect(data.canvasId).toBe(item.config!.canvasId);
        expect(data.gradeBand ?? '', data.canvasId).not.toMatch(/Use simple/);
        expect(data.challenges.length, data.canvasId).toBeGreaterThan(0);
        expect(data.challenges.length, data.canvasId).toBeLessThanOrEqual(PLAY_PROBLEMS_PER_CANVAS);
      }
    }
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

  it('joins the profile and this browser, and lists finished days latest first', () => {
    const log = mergeLogs({ [one.id]: { started_on: '2026-12-01' }, [two.id]: { finished_on: '2026-12-03' } }, { [one.id]: { finished_on: '2026-12-02' } });
    expect(log[one.id]).toEqual({ started_on: '2026-12-01', finished_on: '2026-12-02' });
    expect(finishedPlayDays(log).map(f => f.day.id)).toEqual([two.id, one.id]);
  });
});
