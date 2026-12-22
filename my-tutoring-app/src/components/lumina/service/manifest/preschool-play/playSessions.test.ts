import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/authApiClient', () => ({ authApi: {} })); // Firebase needs a key to load; nothing here saves.

import { PLAY_CANVASES } from './playCanvases';
import { PLAY_DAYS, REST_DAYS, getPlayDay } from './playDays';
import { BAR, CANVAS_MOTOR, MOTOR_LADDER } from './playMotor';
import { readFileSync } from 'node:fs';
import { PLAY_TRACKS, SESSION_NEW, SESSION_SIZE, TRACK_ORDER, getPlaySession, sessionsOf, trackOf } from './playSessions';
import { nextSession, rollUpSessions } from './playDayProgress';
import { buildPlayDayManifest } from './play-day-manifest';
import { planPlayDay } from './playSets';
import { LITERACY_NEEDS } from './literacySteps';

const TIERS = ['age-3', 'age-4', 'ready-for-k', 'kindergarten'];

describe('play sessions', () => {
  it('puts every ladder strand in exactly one track', () => {
    const strands = new Set(Object.values(PLAY_CANVASES).map(c => c.strand));
    for (const s of Array.from(strands)) expect(TRACK_ORDER.filter(t => PLAY_TRACKS[t].strands.includes(s)), s).toHaveLength(1);
  });

  it('gives each day its sessions in track order, every canvas in its own track, none twice in a day', () => {
    for (const day of PLAY_DAYS) {
      const sessions = sessionsOf(day);
      expect(sessions.map(s => s.track)).toEqual(TRACK_ORDER.filter(t => sessions.some(s => s.track === t)));
      const ids = sessions.flatMap(s => s.canvases.map(c => c.id));
      expect(new Set(ids).size, day.title).toBe(ids.length);
      for (const s of sessions) {
        expect(s.canvases.length, s.id).toBeGreaterThan(0);
        expect(s.canvases.length, s.id).toBeLessThanOrEqual(SESSION_SIZE);
        for (const c of s.canvases) expect(trackOf(c.id), `${c.id} in ${s.id}`).toBe(s.track);
        // Never a whole session of holding the mouse down and moving it.
        if (s.canvases.length === SESSION_SIZE) expect(s.canvases.filter(c => MOTOR_LADDER[CANVAS_MOTOR[c.id]].moving).length, s.id).toBeLessThan(SESSION_SIZE);
      }
      // The hand-written day is all there.
      for (const id of day.canvases) expect(ids, day.title).toContain(id);
    }
  });

  it('has all three sessions once the first week is over', () => {
    PLAY_DAYS.slice(0, 5).forEach(d => expect(sessionsOf(d).length).toBeGreaterThan(0));
    PLAY_DAYS.slice(5).forEach(d => expect(sessionsOf(d).map(s => s.track), d.title).toEqual([...TRACK_ORDER]));
  });

  it('brings a canvas back only after a rest, at or below the day\'s level, and with a settled hand skill', () => {
    const last = new Map<string, number>();
    const moves: Record<string, number> = {};
    PLAY_DAYS.forEach((day, i) => {
      const today = sessionsOf(day).flatMap(s => s.canvases);
      for (const c of today) {
        expect(c.isNew, `${c.id} on ${day.title}`).toBe(!last.has(c.id));
        expect(TIERS.indexOf(PLAY_CANVASES[c.id].tier), c.id).toBeLessThanOrEqual(TIERS.indexOf(day.tier));
        if (last.has(c.id)) expect(i - last.get(c.id)!, `${c.id} on ${day.title}`).toBeGreaterThanOrEqual(REST_DAYS);
        if (!c.ofDay && !c.isNew) {
          const move = CANVAS_MOTOR[c.id];
          if (MOTOR_LADDER[move].after) expect(moves[move] ?? 0, `${c.id} on ${day.title}: ${move} is not settled`).toBeGreaterThanOrEqual(BAR);
        }
      }
      for (const c of today) { last.set(c.id, i); moves[CANVAS_MOTOR[c.id]] = (moves[CANVAS_MOTOR[c.id]] ?? 0) + 1; }
    });
  });

  it('brings in every session-only canvas new, on its day', () => {
    for (const [id, dayId] of Object.entries(SESSION_NEW)) {
      expect(PLAY_CANVASES[id], id).toBeDefined();
      expect(PLAY_DAYS.some(d => d.canvases.includes(id)), `${id} is on a hand-written day`).toBe(false);
      const c = sessionsOf(dayId).flatMap(s => s.canvases).find(x => x.id === id);
      expect(c, `${id} on ${dayId}`).toMatchObject({ isNew: true, ofDay: false });
    }
  });

  it('plays a letter, sound or reading canvas only on a later day than every canvas it needs (literacySteps.ts)', () => {
    const first = new Map<string, number>();
    PLAY_DAYS.forEach((d, i) => sessionsOf(d).forEach(s => s.canvases.forEach(c => { if (!first.has(c.id)) first.set(c.id, i); })));
    const early = Object.entries(LITERACY_NEEDS).flatMap(([id, needs]) => needs
      .filter(n => !(first.get(n)! < first.get(id)!)).map(n => `${id} (day ${first.get(id)! + 1}) needs ${n} (day ${first.get(n)! + 1})`));
    expect(early).toEqual([]);
    const literacy = Object.entries(PLAY_CANVASES).filter(([id, c]) => c.tier !== 'age-3' && (c.strand === 'Letters' || c.strand === 'Sounds' || /^(trace-(?!the)|book-)/.test(id)));
    expect(literacy.map(([id]) => id).filter(id => !LITERACY_NEEDS[id]), 'every literacy canvas from age 4 names what it needs').toEqual([]);
  });

  it('asks a child to read only letters and words an earlier day taught', () => {
    interface P { text?: string; word?: string; read?: boolean; words?: string[]; letters?: string; frame?: string; boxes?: string[]; start?: string; want?: { pictures?: string[]; rhymes?: string; starts?: string }; target?: string; tags?: Array<{ word: string }> }
    const problems = (id: string): P[] => JSON.parse(readFileSync(`qa/canvas/specs/${id}/spec.json`, 'utf8')).problems.map((p: { params: P }) => p.params);
    const known = new Set<string>(), words = new Set<string>(), wrong: string[] = [];
    // Each is the one box or tag left over once the taught ones are placed: the cat's tail, and the queen's qu.
    // A canvas that spells a whole word: its other letters are only there to be left out.
    const SPELL = /^(short-|make-a-word)/;
    const shown = new Set(['tail', 'qu']);
    for (const d of PLAY_DAYS) {
      const today = Array.from(new Set(sessionsOf(d).flatMap(s => s.canvases.filter(c => c.isNew).map(c => c.id))));
      for (const id of today) {
        const reads = /^(read-|book-|peg-|slide-and|label-it|first-letter|finish-the-word|letter-post|all-letter-post|last-letter|middle-letter|short-|change-a|word-family|make-a-word|more-)/.test(id);
        if (reads) for (const p of problems(id)) {
          const printed = [p.text, p.word, ...(p.words ?? []), ...(p.tags ?? []).map(t => t.word), ...(p.boxes ?? []), SPELL.test(id) ? p.want?.pictures?.join(' ') : p.letters?.split('').join(' '), p.want?.rhymes, p.want?.starts, p.start, p.frame?.replace(/_/g, '')].filter(Boolean).join(' ');
          for (const w of printed.toLowerCase().replace(/[^a-z ]/g, ' ').split(' ').filter(Boolean)) {
            if (words.has(w) || shown.has(w)) continue;
            const missing = w.split('').filter(l => !known.has(l) && !(l === 'x' && (id === 'read-x-at-the-end' || known.has('x'))));
            if (missing.length) wrong.push(`${id}: ${w} (${missing.join('')})`);
          }
        }
      }
      for (const id of today) {
        if (id.startsWith('letter-sounds-')) id.slice(14).split('').forEach(l => known.add(l));
        if (id === 'read-two-letters') problems(id).forEach(p => words.add(String(p.target)));
        if (id.startsWith('sight-words-')) problems(id).forEach(p => words.add(String(p.target).toLowerCase()));
        if (id === 'read-x-at-the-end') known.add('x');
      }
    }
    expect(Array.from(new Set(wrong))).toEqual([]);
  });

  it('brings in at most two new things in one Letters and words session', () => {
    const crowded = PLAY_DAYS.slice(5).flatMap(d => sessionsOf(d).filter(s => s.track === 'words' && s.canvases.filter(c => c.isNew).length > 2).map(s => s.id));
    expect(crowded).toEqual([]);
  });

  it('plays every canvas in some session', () => {
    const met = new Set(PLAY_DAYS.flatMap(d => sessionsOf(d).flatMap(s => s.canvases.map(c => c.id))));
    expect(Object.keys(PLAY_CANVASES).filter(id => !met.has(id))).toEqual([]);
  });
});

describe('a session as a lesson', () => {
  const day = PLAY_DAYS.find(d => d.canvases[1] === 'feed-the-hippo')!;
  const numbers = sessionsOf(day).find(s => s.track === 'numbers')!;

  it('opens by its id like a day, and builds its own canvases', () => {
    expect(getPlaySession(numbers.id)).toBe(numbers);
    const asDay = getPlayDay(numbers.id)!;
    expect(asDay).toMatchObject({ id: numbers.id, emoji: day.emoji, track: 'numbers', title: `${day.title}: Numbers and shapes` });
    expect(buildPlayDayManifest(asDay).layout!.map(i => i.config!.canvasId)).toEqual(numbers.canvases.map(c => c.id));
    expect(getPlaySession(`${day.id}--nope`)).toBeUndefined();
    expect(getPlayDay(day.id)).toBe(day);
  });

  it('swaps in a Number review only in the Numbers session', () => {
    const hands = getPlayDay(sessionsOf(day)[0].id)!;
    const results = { 'how-many-bugs': { on: '2026-12-10', of: 4, solved: 2, firstTry: 1 }, 'count-the-chicks': { on: '2026-12-01', of: 4, solved: 4, firstTry: 4 } };
    expect(planPlayDay(hands, results, '2026-12-11').review).toBeUndefined();
  });
});

describe('a day of sessions in the log', () => {
  const day = PLAY_DAYS[10];
  const [a, b, c] = sessionsOf(day);

  it('starts the day with its first session and finishes it with its last', () => {
    expect(rollUpSessions({ [a.id]: { started_on: '2026-12-12' } })[day.id]).toEqual({ started_on: '2026-12-12', finished_on: undefined });
    const two = { [a.id]: { finished_on: '2026-12-12' }, [b.id]: { finished_on: '2026-12-12' } };
    expect(rollUpSessions(two)[day.id]?.finished_on).toBeUndefined();
    expect(nextSession(two, day)).toBe(c);
    const all = { ...two, [c.id]: { finished_on: '2026-12-13' } };
    expect(rollUpSessions(all)[day.id]?.finished_on).toBe('2026-12-13');
    expect(nextSession(all, day)).toBe(a);
    expect(nextSession({}, day)).toBe(a);
  });
});
