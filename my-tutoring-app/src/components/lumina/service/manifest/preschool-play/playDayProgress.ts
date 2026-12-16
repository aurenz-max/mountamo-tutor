/**
 * Which play days a child has played. A signed-in child's log is on the backend (`students/{id}/play_progress/days`),
 * so any device shows the same days. The browser keeps a copy too: it is all a visitor has, and it covers a save that
 * did not get through. Reading takes the later date of the two.
 */
import { authApi } from '@/lib/authApiClient';
import { PLAY_DAYS, type PlayDay } from './playDays';
import { PLAY_CANVASES } from './playCanvases';
import type { PlayCanvasResult, PlayResults } from './playSets';
import type { AgentCanvasMetrics, PrimitiveEvaluationResult } from '../../../evaluation/types';

export interface PlayDayRecord { started_on?: string; finished_on?: string }
/** Keyed by play day id. Dates are the child's local calendar days, YYYY-MM-DD. */
export type PlayLog = Record<string, PlayDayRecord>;

const key = (studentId: string) => `lumina-play-days:${studentId}`;
const endpoint = (studentId: string) => `/api/daily-activities/play-days/${studentId}`;

/** The local calendar date: a child's "tomorrow" is not UTC's. */
export const localDate = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const lastPlayed = (r?: PlayDayRecord): string => [r?.started_on ?? '', r?.finished_on ?? ''].sort()[1];

/**
 * The first day the child has not had. A day opened today and left is offered again today; from tomorrow it counts as
 * had, so there is something new. When every day has been had, the one played longest ago comes round.
 */
export function todaysPlayDay(log: PlayLog, today = localDate()): PlayDay {
  const had = (d: PlayDay) => !!log[d.id]?.finished_on || (!!log[d.id]?.started_on && log[d.id].started_on !== today);
  return PLAY_DAYS.find(d => !had(d))
    ?? [...PLAY_DAYS].sort((a, b) => lastPlayed(log[a.id]).localeCompare(lastPlayed(log[b.id])))[0];
}

/** Finished days, the latest first. */
export const finishedPlayDays = (log: PlayLog): Array<{ day: PlayDay; on: string }> =>
  PLAY_DAYS.flatMap(day => (log[day.id]?.finished_on ? [{ day, on: log[day.id].finished_on! }] : []))
    .sort((a, b) => b.on.localeCompare(a.on));

function readLocal(studentId: string): PlayLog {
  try {
    const log = JSON.parse(window.localStorage.getItem(key(studentId)) ?? '{}');
    return log && typeof log === 'object' && !Array.isArray(log) ? log : {};
  } catch {
    return {};
  }
}

const later = (a?: string, b?: string) => (a && b ? (a > b ? a : b) : a ?? b);

export function mergeLogs(a: PlayLog, b: PlayLog): PlayLog {
  return Object.fromEntries(Array.from(new Set([...Object.keys(a), ...Object.keys(b)])).map(id => [id, {
    started_on: later(a[id]?.started_on, b[id]?.started_on),
    finished_on: later(a[id]?.finished_on, b[id]?.finished_on),
  }]));
}

export async function loadPlayLog(studentId: string): Promise<PlayLog> {
  return (await loadPlayProgress(studentId)).days;
}

const resultsKey = (studentId: string) => `lumina-play-canvases:${studentId}`;

function readLocalResults(studentId: string): PlayResults {
  try {
    const r = JSON.parse(window.localStorage.getItem(resultsKey(studentId)) ?? '{}');
    return r && typeof r === 'object' && !Array.isArray(r) ? r : {};
  } catch {
    return {};
  }
}

/** Each canvas keeps its latest result: the profile's or this browser's, whichever was played later. */
export function mergeResults(a: PlayResults, b: PlayResults): PlayResults {
  const out: PlayResults = { ...a };
  for (const [id, r] of Object.entries(b)) if (!out[id] || r.on > out[id].on) out[id] = r;
  return out;
}

/** The days a child has had and the latest result of each play canvas. */
export async function loadPlayProgress(studentId: string): Promise<{ days: PlayLog; canvases: PlayResults }> {
  const local = readLocal(studentId), localResults = readLocalResults(studentId);
  try {
    const { days, canvases } = await authApi.get<{ days: PlayLog; canvases?: PlayResults }>(endpoint(studentId));
    return { days: mergeLogs(local, days ?? {}), canvases: mergeResults(localResults, canvases ?? {}) };
  } catch {
    return { days: local, canvases: localResults };
  }
}

/**
 * Save how a play canvas went, wherever it was played: the next play day picks its run from it (`playSets.ts`).
 * A canvas that is not a play canvas is not saved.
 */
export async function recordPlayCanvas(studentId: string, canvasId: string, result: Omit<PlayCanvasResult, 'on'>): Promise<void> {
  if (!PLAY_CANVASES[canvasId]) return;
  const entry: PlayCanvasResult = { ...result, on: localDate() };
  try {
    window.localStorage.setItem(resultsKey(studentId), JSON.stringify({ ...readLocalResults(studentId), [canvasId]: entry }));
  } catch { /* storage blocked */ }
  try {
    await authApi.post(`${endpoint(studentId)}/canvases/${canvasId}`, { date: entry.on, set: entry.set ?? null, of: entry.of, solved: entry.solved, first_try: entry.firstTry });
  } catch (e) {
    console.warn('[play] canvas result not saved to the profile; this browser has it', e);
  }
}

/** Save that a play day was opened or finished. One canvas played on its own is not a day and is not saved. */
export async function recordPlayDay(studentId: string, dayId: string, event: 'started' | 'finished'): Promise<void> {
  if (!PLAY_DAYS.some(d => d.id === dayId)) return;
  const date = localDate();
  try {
    const log = readLocal(studentId);
    window.localStorage.setItem(key(studentId), JSON.stringify({ ...log, [dayId]: { ...log[dayId], [`${event}_on`]: date } }));
  } catch { /* storage blocked */ }
  try {
    await authApi.post(`${endpoint(studentId)}/${dayId}`, { event, date });
  } catch (e) {
    console.warn('[play] day not saved to the profile; this browser has it', e);
  }
}

/** A finished play canvas, from the evaluation it submitted (`EvaluationContext`): saved for tomorrow's runs. */
export function notePlayCanvasResult(studentId: string | undefined, r: Pick<PrimitiveEvaluationResult, 'primitiveType' | 'activityId' | 'metrics'>): void {
  if (!studentId || r.primitiveType !== 'agent-canvas' || !r.activityId || !PLAY_CANVASES[r.activityId]) return;
  const m = r.metrics as AgentCanvasMetrics;
  if (!m.totalChallenges) return;
  void recordPlayCanvas(studentId, r.activityId, { ...(m.set ? { set: m.set } : {}), of: m.totalChallenges, solved: m.correctCount, firstTry: m.firstTryCount });
}
