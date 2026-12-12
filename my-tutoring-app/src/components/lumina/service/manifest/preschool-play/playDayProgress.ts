/**
 * Which play days a child has played. A signed-in child's log is on the backend (`students/{id}/play_progress/days`),
 * so any device shows the same days. The browser keeps a copy too: it is all a visitor has, and it covers a save that
 * did not get through. Reading takes the later date of the two.
 */
import { authApi } from '@/lib/authApiClient';
import { PLAY_DAYS, type PlayDay } from './playDays';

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
  const local = readLocal(studentId);
  try {
    const { days } = await authApi.get<{ days: PlayLog }>(endpoint(studentId));
    return mergeLogs(local, days ?? {});
  } catch {
    return local;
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
