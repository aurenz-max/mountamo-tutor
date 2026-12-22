/**
 * Which play days a child has played. A signed-in child's log is on the backend (`students/{id}/play_progress/days`),
 * so any device shows the same days. The browser keeps a copy too: it is all a visitor has, and it covers a save that
 * did not get through. Reading takes the later date of the two.
 */
import { authApi } from '@/lib/authApiClient';
import { PLAY_DAYS, type PlayDay } from './playDays';
import { PLAY_CANVASES, type PlayTier } from './playCanvases';
import { getPlaySession, sessionsOf, type PlaySession } from './playSessions';
import type { PlayCanvasResult, PlayResults } from './playSets';
import type { AgentCanvasMetrics, PrimitiveEvaluationResult } from '../../../evaluation/types';

export interface PlayDayRecord { started_on?: string; finished_on?: string }
/** Keyed by play day id, and by session id for each session of a day (`playSessions.ts`). Dates are the child's local calendar days, YYYY-MM-DD. */
export type PlayLog = Record<string, PlayDayRecord>;

const key = (studentId: string) => `lumina-play-days:${studentId}`;
const endpoint = (studentId: string) => `/api/daily-activities/play-days/${studentId}`;

/** The local calendar date: a child's "tomorrow" is not UTC's. */
export const localDate = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const lastPlayed = (r?: PlayDayRecord): string => [r?.started_on ?? '', r?.finished_on ?? ''].sort()[1];

/**
 * The first day the child has not had. A day opened today and left is offered again today; from tomorrow it counts as
 * had, so there is something new. When every day has been had, the one played longest ago comes round. A child who
 * starts at a level (`start`, chosen by the grown-up) begins on that level's first day; the order after it is the same.
 */
export function todaysPlayDay(log: PlayLog, today = localDate(), start?: PlayTier | null): PlayDay {
  const days = start ? PLAY_DAYS.slice(PLAY_DAYS.findIndex(d => d.tier === start)) : PLAY_DAYS;
  const had = (d: PlayDay) => !!log[d.id]?.finished_on || (!!log[d.id]?.started_on && log[d.id].started_on !== today);
  return days.find(d => !had(d))
    ?? [...days].sort((a, b) => lastPlayed(log[a.id]).localeCompare(lastPlayed(log[b.id])))[0];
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

/**
 * A day is started when any of its sessions is, and finished when all of them are: the day's own record says so too,
 * so a log saved before sessions existed still reads the same.
 */
export function rollUpSessions(log: PlayLog): PlayLog {
  const out: PlayLog = { ...log };
  for (const day of PLAY_DAYS) {
    const sessions = sessionsOf(day).map(s => log[s.id]);
    if (!sessions.some(Boolean)) continue;
    const started = sessions.map(r => r?.started_on).filter((d): d is string => !!d).sort()[0];
    const finished = sessions.every(r => r?.finished_on) ? sessions.map(r => r!.finished_on!).sort().at(-1) : undefined;
    out[day.id] = { started_on: later(out[day.id]?.started_on, started), finished_on: later(out[day.id]?.finished_on, finished) };
  }
  return out;
}

/** The session to play next on a day: the first one not finished, or the first when all are. */
export const nextSession = (log: PlayLog, day: PlayDay): PlaySession | undefined => {
  const sessions = sessionsOf(day);
  return sessions.find(s => !log[s.id]?.finished_on) ?? sessions[0];
};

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
    return { days: rollUpSessions(mergeLogs(local, days ?? {})), canvases: mergeResults(localResults, canvases ?? {}) };
  } catch {
    return { days: rollUpSessions(local), canvases: localResults };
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

async function saveDayEvent(studentId: string, dayId: string, event: 'started' | 'finished', date: string): Promise<void> {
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

/**
 * Save that a play day, or one session of it, was opened or finished. A session also saves its day: started with its
 * session, finished with its last. One canvas played on its own is not a day and is not saved.
 */
export async function recordPlayDay(studentId: string, dayId: string, event: 'started' | 'finished'): Promise<void> {
  const session = getPlaySession(dayId);
  if (!session && !PLAY_DAYS.some(d => d.id === dayId)) return;
  const date = localDate();
  await saveDayEvent(studentId, dayId, event, date);
  if (!session) return;
  if (event === 'started' || rollUpSessions(readLocal(studentId))[session.dayId]?.finished_on === date) {
    await saveDayEvent(studentId, session.dayId, event, date);
  }
}

/** A finished play canvas, from the evaluation it submitted (`EvaluationContext`): saved for tomorrow's runs. */
export function notePlayCanvasResult(studentId: string | undefined, r: Pick<PrimitiveEvaluationResult, 'primitiveType' | 'activityId' | 'metrics'>): void {
  if (!studentId || r.primitiveType !== 'agent-canvas' || !r.activityId || !PLAY_CANVASES[r.activityId]) return;
  const m = r.metrics as AgentCanvasMetrics;
  if (!m.totalChallenges) return;
  void recordPlayCanvas(studentId, r.activityId, { ...(m.set ? { set: m.set } : {}), of: m.totalChallenges, solved: m.correctCount, firstTry: m.firstTryCount });
}
