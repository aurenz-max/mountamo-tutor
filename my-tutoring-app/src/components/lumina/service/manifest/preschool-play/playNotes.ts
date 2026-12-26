/**
 * The play note: what happened in one play session, for the grown-up (USER 2026-12-22: the tutor should get to know each
 * child, and needs more of what happens in play). It records each game's wrong picks, moves, time and whether the child
 * stopped early, and the grown-up's one tap: loved it, too easy or too hard.
 *
 * It is a record only. It changes nothing about which day or game comes next: at 3 and 4 steady practice in one order is
 * the goal (USER 2026-12-22).
 *
 * A note is written here as the child plays, so a closed tab still leaves one, and saved to the child's profile
 * (`students/{id}/play_notes/{note id}`) after each problem.
 */
import { authApi } from '@/lib/authApiClient';
import { onHands, type HandsEvent } from '../../../primitives/visual-primitives/core/agent-canvas/canvasHands';
import { setCardLines } from '../../childAgent/cardLines';
import type { PlayCard } from '../../childAgent/playCard';
import { PLAY_CANVASES } from './playCanvases';
import { localDate } from './playDayProgress';

export type PlayReaction = 'loved' | 'too-easy' | 'too-hard';

/** One game of the session. */
export interface PlayNoteGame {
  id: string;
  /** Problems in it (0 until it is finished), problems solved, and how many of those with no wrong pick. */
  of: number;
  solved: number;
  clean: number;
  /** Taps and drags made, and how many the right play takes on the solved problems (0: this game has no such count). */
  moves: number;
  needed: number;
  /** How many wrong picks, and the first few in words. */
  wrong: number;
  picks: string[];
  /** Whether a wrong pick can be told in this game (`canvasHands.ts`). When not, no wrong pick is not a clean game. */
  tells: boolean;
  /** Time spent on it. A pause counts for at most a minute. */
  seconds: number;
  finished: boolean;
  /** What the child agent wrote for this game (`childAgent/playCard.ts`). `ready`: the child missed that problem, so Pip had the line to say. */
  card?: { watch: string; from: 'results' | 'plan'; lines: Array<{ problem: string; say: string; ready?: boolean }> };
}

export interface PlayNote {
  id: string;
  /** The session, day or single canvas that was played (`getPlayDay`). */
  play: string;
  title: string;
  /** The child's local date. */
  on: string;
  startedAt: string;
  games: PlayNoteGame[];
  finished: boolean;
  reaction?: PlayReaction | null;
  /** The child agent's line on how the session leads to the next ones. */
  ahead?: string;
}

const MAX_PAUSE_MS = 60_000;
const MAX_PICKS = 5;
/** Notes kept in this browser per child. */
const KEEP = 30;

// ── Storage ──────────────────────────────────────────────────────────────────────────────────────────────────────

const key = (studentId: string) => `lumina-play-notes:${studentId}`;
const endpoint = (studentId: string) => `/api/daily-activities/play-notes/${studentId}`;
/** `unsaved`: the profile does not have this version yet. */
type LocalNote = PlayNote & { unsaved?: boolean };

function readLocal(studentId: string): LocalNote[] {
  try {
    const notes = JSON.parse(window.localStorage.getItem(key(studentId)) ?? '[]');
    return Array.isArray(notes) ? notes : [];
  } catch {
    return [];
  }
}

function writeLocal(studentId: string, note: LocalNote): void {
  try {
    const rest = readLocal(studentId).filter(n => n.id !== note.id);
    window.localStorage.setItem(key(studentId), JSON.stringify([note, ...rest].sort(newestFirst).slice(0, KEEP)));
  } catch { /* storage blocked */ }
}

const newestFirst = (a: PlayNote, b: PlayNote) => b.startedAt.localeCompare(a.startedAt);
const bare = ({ unsaved: _unsaved, ...note }: LocalNote): PlayNote => note;

// One save at a time, so an earlier version of a note never lands on top of a later one.
let saving: Promise<void> = Promise.resolve();
function save(studentId: string, note: PlayNote): Promise<void> {
  const text = JSON.stringify(note);
  writeLocal(studentId, { ...note, unsaved: true });
  saving = saving.then(async () => {
    try {
      await authApi.put(`${endpoint(studentId)}/${note.id}`, JSON.parse(text));
      const now = readLocal(studentId).find(n => n.id === note.id);
      if (now && JSON.stringify(bare(now)) === text) writeLocal(studentId, note);
    } catch (e) {
      console.warn('[play] note not saved to the profile; this browser has it', e);
    }
  });
  return saving;
}

/** The child's latest notes, newest first. A note this browser could not save before is saved again. */
export async function loadPlayNotes(studentId: string): Promise<PlayNote[]> {
  await saving;
  const local = readLocal(studentId);
  let remote: PlayNote[] = [];
  try {
    remote = (await authApi.get<{ notes?: PlayNote[] }>(endpoint(studentId))).notes ?? [];
    for (const n of local) if (n.unsaved) void save(studentId, bare(n));
  } catch { /* this browser's own notes */ }
  const byId = new Map(remote.map(n => [n.id, n]));
  // This browser's copy wins only while the profile does not have it: another device may have added the tap since.
  for (const n of local) if (n.unsaved || !byId.has(n.id)) byId.set(n.id, bare(n));
  return Array.from(byId.values()).sort(newestFirst);
}

export function reactToPlay(studentId: string, note: PlayNote, reaction: PlayReaction | null): PlayNote {
  // The session on screen may have moved on since this copy was read.
  const latest = playing?.studentId === studentId && playing.note.id === note.id ? playing.note : note;
  const next = { ...latest, reaction };
  if (playing?.note.id === note.id) playing.note = next;
  void save(studentId, next);
  return next;
}

// ── The session being played ─────────────────────────────────────────────────────────────────────────────────────

let playing: { studentId: string; note: PlayNote; last: number; ms: Record<string, number>; wrongHere: Set<string> } | null = null;

export const currentPlayNote = (): PlayNote | null => playing?.note ?? null;

/** A play session opens: its games in order, none played. */
export function startPlayNote(studentId: string, day: { id: string; title: string }, canvases: readonly string[]): void {
  const at = new Date();
  setCardLines([]);
  playing = {
    studentId, last: at.getTime(), ms: {}, wrongHere: new Set(),
    note: {
      id: `${localDate(at)}-${at.getTime().toString(36)}`, play: day.id, title: day.title, on: localDate(at), startedAt: at.toISOString(), finished: false,
      games: canvases.map(id => ({ id, of: 0, solved: 0, clean: 0, moves: 0, needed: 0, wrong: 0, picks: [], tells: false, seconds: 0, finished: false })),
    },
  };
  onHands(heard);
}

/** The child agent's card arrives while the child plays. A card for a session that is over is left out. */
export function attachCard(noteId: string, card: PlayCard): void {
  if (playing?.note.id !== noteId) return;
  const games = playing.note.games.map(g => {
    const c = card.games.find(x => x.game === g.id);
    return c ? { ...g, card: { watch: c.watch, from: c.from, lines: c.lines } } : g;
  });
  playing.note = { ...playing.note, games, ...(card.ahead ? { ahead: card.ahead } : {}) };
  setCardLines(card.games);
  // Opened and not touched yet, it is saved with the first problem.
  writeLocal(playing.studentId, { ...playing.note, unsaved: true });
}

function heard(e: HandsEvent): void {
  if (!playing) return;
  const i = playing.note.games.findIndex(g => g.id === e.canvasId);
  if (i < 0) return;
  const now = Date.now();
  playing.ms[e.canvasId] = (playing.ms[e.canvasId] ?? 0) + Math.min(MAX_PAUSE_MS, Math.max(0, now - playing.last));
  playing.last = now;
  const was = playing.note.games[i];
  const game: PlayNoteGame = { ...was, seconds: Math.round(playing.ms[e.canvasId] / 1000) };
  if (e.kind === 'move') game.moves += 1;
  if (e.kind === 'wrong') {
    game.wrong += 1;
    game.tells = true;
    if (game.picks.length < MAX_PICKS && !game.picks.includes(e.what)) game.picks = [...game.picks, e.what];
    playing.wrongHere.add(`${e.canvasId}:${e.problem}`);
    if (game.card) game.card = { ...game.card, lines: game.card.lines.map(l => (l.problem === e.problem ? { ...l, ready: true } : l)) };
  }
  if (e.kind === 'solved') {
    game.tells = game.tells || e.tells;
    game.needed += e.needed;
    game.solved += 1;
    if (!playing.wrongHere.has(`${e.canvasId}:${e.problem}`)) game.clean += 1;
  }
  if (e.kind === 'over') { game.of = e.problems; game.finished = true; }
  playing.note = { ...playing.note, games: playing.note.games.map((g, k) => (k === i ? game : g)) };
  // The profile is told after each problem; every tap is kept here.
  if (e.kind === 'solved' || e.kind === 'over') void save(playing.studentId, playing.note);
  else writeLocal(playing.studentId, { ...playing.note, unsaved: true });
}

/** The child reached the end of the session. */
export function finishPlayNote(): void {
  if (!playing || playing.note.finished) return;
  playing.note = { ...playing.note, finished: true };
  void save(playing.studentId, playing.note);
}

/** The session is closed. Opened and left before anything was touched, it leaves no note. */
export function closePlayNote(): void {
  if (!playing) return;
  const { studentId, note } = playing;
  playing = null;
  onHands(undefined);
  setCardLines([]);
  if (!note.finished && note.games.some(g => g.moves || g.solved)) void save(studentId, note);
}

// ── Reading it ───────────────────────────────────────────────────────────────────────────────────────────────────

export type GameWent = 'easy' | 'fine' | 'hard' | 'played' | 'stopped' | 'not-reached';

/**
 * How a game went. Easy: finished with no wrong pick. Hard: a wrong pick on half its problems or more, or one left
 * unsolved. A game that cannot tell wrong picks only says it was played.
 */
export function gameWent(g: PlayNoteGame): GameWent {
  if (!g.moves && !g.solved) return 'not-reached';
  if (!g.finished) return 'stopped';
  if (g.solved < g.of) return 'hard';
  if (!g.tells) return 'played';
  if (!g.wrong) return 'easy';
  return g.clean * 2 <= g.of ? 'hard' : 'fine';
}

export const noteMinutes = (n: PlayNote): number => Math.max(1, Math.round(n.games.reduce((s, g) => s + g.seconds, 0) / 60));

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** One game in a line: "4 solved, 2 wrong picks (bear holds: the ball)". */
export function gameLine(g: PlayNoteGame): string {
  const went = gameWent(g);
  if (went === 'not-reached') return 'not played';
  const parts = [g.solved < g.of ? `${g.solved} of ${g.of} solved` : `${g.solved} solved`];
  if (g.wrong) parts.push(`${plural(g.wrong, 'wrong pick')}${g.picks.length ? ` (${g.picks.slice(0, 2).join('; ')})` : ''}`);
  else if (g.tells) parts.push('no wrong picks');
  // This game cannot tell a wrong pick, but many extra moves still show the child was hunting.
  else if (g.finished && g.needed && g.moves - g.needed >= 3) parts.push(`${g.moves - g.needed} more moves than it takes`);
  return parts.join(', ');
}

/** The whole note in a line: "8 minutes, finished", or where the child stopped. */
export function noteHeadline(n: PlayNote): string {
  const time = plural(noteMinutes(n), 'minute');
  if (n.finished) return `${time}, finished`;
  const at = n.games.filter(g => g.moves || g.solved).at(-1);
  const done = n.games.filter(g => g.finished).length;
  if (done === n.games.length) return `${time}, played every game`;
  return `${time}, stopped early after ${done} of ${plural(n.games.length, 'game')}${at && !at.finished ? `, in ${PLAY_CANVASES[at.id]?.title ?? at.id}` : ''}`;
}
