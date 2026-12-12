/**
 * Which play day a child is on, per student, on this device. A day played to its end is done; a day that was opened and
 * left is offered again until the date changes, then the next one is. After the last day the run starts over.
 */
import { PLAY_DAYS, type PlayDay } from './playDays';

interface Progress { dayId: string; startedOn: string; finished: boolean }

const key = (studentId: string) => `lumina-play-day:${studentId}`;

/** The local calendar date: a child's "tomorrow" is not UTC's. */
export const localDate = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function playDayAfter(progress: Progress | null, today: string): PlayDay {
  const at = progress ? PLAY_DAYS.findIndex(d => d.id === progress.dayId) : -1;
  if (at < 0) return PLAY_DAYS[0];
  return progress!.finished || progress!.startedOn !== today ? PLAY_DAYS[(at + 1) % PLAY_DAYS.length] : PLAY_DAYS[at];
}

function read(studentId: string): Progress | null {
  try {
    const p = JSON.parse(window.localStorage.getItem(key(studentId)) ?? 'null') as Progress | null;
    return p && typeof p.dayId === 'string' ? p : null;
  } catch {
    return null;
  }
}

function write(studentId: string, p: Progress): void {
  try { window.localStorage.setItem(key(studentId), JSON.stringify(p)); } catch { /* storage blocked: the run stays on day 1 */ }
}

export const todaysPlayDay = (studentId: string): PlayDay => playDayAfter(read(studentId), localDate());

/** Called when the day is on screen, so a failed build does not use a day up. */
export const markPlayDayStarted = (studentId: string, dayId: string): void =>
  write(studentId, { dayId, startedOn: localDate(), finished: false });

export const markPlayDayFinished = (studentId: string, dayId: string): void =>
  write(studentId, { dayId, startedOn: localDate(), finished: true });
