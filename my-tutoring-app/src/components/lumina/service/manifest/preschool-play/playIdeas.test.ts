import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/authApiClient', () => ({ authApi: {} })); // Firebase needs a key to load; nothing here saves.

import { PLAY_CANVASES } from './playCanvases';
import { PLAY_DAYS } from './playDays';
import { CANVAS_MOTOR, MOTOR_LADDER, type MotorStep } from './playMotor';
import { sessionsOf } from './playSessions';
import { generateComponentContent } from '../../lessonService';
import { BARE_CSS } from '../../gen-display/document';
import { buildPlayDayManifest } from './play-day-manifest';
import { ASK_WORDS, CANVAS_IDEAS, IDEA_LADDER, askWords, ideasIn, type IdeaStep } from './playIdeas';

interface Step { do: string; target?: string; to?: string }
interface Problem { ask?: string; proof?: Step[] }
const specOf = (id: string): { problems: Problem[] } | null => {
  const f = `qa/canvas/specs/${id}/spec.json`;
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
};

/** The day (from 1) each play canvas is first met, in a hand-written day or a session. */
const firstDay = new Map<string, number>();
PLAY_DAYS.forEach((d, i) => sessionsOf(d).forEach(s => s.canvases.forEach(c => { if (!firstDay.has(c.id)) firstDay.set(c.id, i + 1); })));
const ids = Object.keys(PLAY_CANVASES).filter(id => firstDay.has(id));

describe('the ideas a play canvas asks for (playIdeas.ts)', () => {
  it('names a real teaching canvas for every idea', () => {
    for (const [s, rung] of Object.entries(IDEA_LADDER)) {
      expect(PLAY_CANVASES[rung.by], `${s} is taught by ${rung.by}`).toBeDefined();
      expect(firstDay.has(rung.by), `${rung.by} is played on a day`).toBe(true);
    }
  });

  it('asks for an idea only on a later day than the canvas that teaches it', () => {
    const early: string[] = [];
    for (const id of ids) {
      const day = firstDay.get(id)!;
      const asked = new Map<IdeaStep, string>();
      for (const [k, p] of Array.from((specOf(id)?.problems ?? []).entries())) for (const s of ideasIn(p.ask ?? '')) if (!asked.has(s)) asked.set(s, `p${k + 1} "${p.ask}"`);
      for (const s of CANVAS_IDEAS[id] ?? []) if (!asked.has(s)) asked.set(s, 'named in CANVAS_IDEAS');
      for (const [s, where] of Array.from(asked)) {
        const by = IDEA_LADDER[s].by;
        if (by !== id && !(firstDay.get(by)! < day)) early.push(`${id} (day ${day}) asks for ${s}, which ${by} teaches on day ${firstDay.get(by)}: ${where}`);
      }
    }
    expect(early).toEqual([]);
  });

  it('keeps every ask short enough for the child it is for (Bedtime Bear: nine words at age 3)', () => {
    const long: string[] = [];
    for (const id of ids) {
      const max = ASK_WORDS[PLAY_CANVASES[id].tier];
      if (!max) continue;
      for (const [k, p] of Array.from((specOf(id)?.problems ?? []).entries())) if (askWords(p.ask ?? '') > max) long.push(`${id} p${k + 1} (${askWords(p.ask ?? '')} words): ${p.ask}`);
    }
    expect(long).toEqual([]);
  });
});

describe('the move a play canvas really asks for', () => {
  /** What the gate's own solve does, as the least the declared move must cover. */
  const covers = (move: MotorStep, verb: string): boolean => {
    const rung = MOTOR_LADDER[move];
    if (verb === 'click' || verb === 'wait') return true;
    if (verb === 'hold') return move === 'hold' || !!rung.moving || move === 'tap-in-time';
    if (verb === 'drag') return !!rung.moving || move === 'speak'; // a spoken canvas's tap path drags a picture to one place
    if (verb === 'draw') return ['dab', 'draw', 'trace'].includes(move);
    if (verb === 'press') return move === 'keys';
    if (verb === 'hear' || verb === 'voice' || verb === 'voiceHeard') return move === 'speak';
    return false;
  };

  it('declares a move at least as hard as the steps that solve it', () => {
    const under: string[] = [];
    for (const id of ids) {
      const verbs = new Set((specOf(id)?.problems ?? []).flatMap(p => (p.proof ?? []).map(s => s.do)));
      for (const v of Array.from(verbs)) if (!covers(CANVAS_MOTOR[id], v)) under.push(`${id}: declared ${CANVAS_MOTOR[id]}, but its solve does "${v}"`);
    }
    expect(under).toEqual([]);
  });
});

describe('nothing to read on a play day', () => {
  it('serves every play-day canvas without its printed title and caption', async () => {
    const day = PLAY_DAYS[4];
    const m = buildPlayDayManifest(day, { studentId: '1004' });
    for (const item of m.layout!) {
      const { data } = await generateComponentContent(item, m.topic, m.gradeLevel) as { data: { page?: string; challenges: Array<{ html?: string }> } };
      expect(data.page ?? data.challenges[0].html, item.config!.canvasId as string).toContain(BARE_CSS);
    }
  });
});
