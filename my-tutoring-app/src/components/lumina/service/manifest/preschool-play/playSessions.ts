/**
 * Play sessions: every play day is three short sessions, one per track, so counting, computer skills and literacy each
 * climb their own ladder every day (USER 2026-12-21: "turn each day into 3 sessions that ladder these types of
 * canvases in"). A session is about ten minutes, the length a whole day used to be, and is played on its own.
 *
 *   1. Hands and keys: the mouse, the keyboard, drawing and making (the hand-skill ladder, `playMotor.ts`).
 *   2. Numbers and shapes: counting (the number ladder, `playSteps.ts`), size, shape, pattern, sorting and memory.
 *   3. Letters and words: sounds, letters, words, stories, listening and feelings.
 *
 * The hand-written day (`playDays.ts`) still decides what is new: its three canvases go to the sessions of their
 * tracks, and so do the canvases that only a session brings in (`SESSION_NEW`). Every session is then filled to three
 * canvases with ones the child has met in that track, least played and nearest the child's level first, so each rung is practised again after a
 * rest. A canvas comes back only when its hand skill is settled, has rested `REST_DAYS`, and is not about to come
 * back on a hand-written day. Built by code from the days, so a change to a day reflows the sessions after it.
 * `playSessions.test.ts` holds all of this.
 */
import { PLAY_CANVASES, type PlayTier } from './playCanvases';
import { PARTS_DAYS } from './partsCanvases';
import { BAR, CANVAS_MOTOR, MOTOR_LADDER, type MotorStep } from './playMotor';
import { PLAY_DAYS, REST_DAYS, type PlayDay } from './playDays';

export type PlayTrack = 'hands' | 'numbers' | 'words';

export interface PlayTrackInfo {
  emoji: string;
  label: string;
  /** What the child does in it, in a few words for the grown-up. */
  about: string;
  /** The ladder strands (`PlayCanvas.strand`) whose canvases belong to it. */
  strands: readonly string[];
}

export const PLAY_TRACKS: Record<PlayTrack, PlayTrackInfo> = {
  hands: {
    emoji: '🖱️', label: 'Hands and keys', about: 'Mouse, keyboard, drawing and making',
    strands: ['Hands and lines', 'Colour, music and making'],
  },
  numbers: {
    emoji: '🔢', label: 'Numbers and shapes', about: 'Counting, size, shape, sorting, memory and building',
    strands: ['Number', 'Size, shape and pattern', 'Sorting and the world', 'Memory and attention', 'Building'],
  },
  words: {
    emoji: '🔤', label: 'Letters and words', about: 'Sounds, letters, words, stories and feelings',
    strands: ['Sounds', 'Letters', 'Words', 'Stories', 'Listening and doing', 'Feelings and friends'],
  },
};
/** The order a day's sessions are played in: hands first, then thinking, then the calm one. */
export const TRACK_ORDER: readonly PlayTrack[] = ['hands', 'numbers', 'words'];

export const trackOf = (canvasId: string): PlayTrack =>
  TRACK_ORDER.find(t => PLAY_TRACKS[t].strands.includes(PLAY_CANVASES[canvasId]?.strand)) ?? 'words';

/** Canvases no hand-written day plays, brought in new by a session on the day named (by its id). */
export const SESSION_NEW: Record<string, string> = {
  // The literacy ladder (USER 2026-12-22): one small new thing a session. Age 4: twelve capital letters by name, first rhymes.
  'letter-names-sat': 'play-ladder-up',
  'letter-names-ipn': 'play-fuel-the-rocket',
  'do-they-rhyme': 'play-picture-puzzle',
  'letter-names-mdc': 'play-give-the-same',
  'finish-the-rhyme': 'play-cup-shuffle',
  'letter-names-keh': 'play-puppy-needs',
  // Ready for kindergarten: the other letters, each small letter before anything prints it, then sounds one small set
  // at a time, and the word ladder's two preschool rungs (USER 2026-12-21) once the sounds of their letters are known.
  'partners-look-alikes': 'play-number-doors',
  'letter-names-rgo': 'play-build-the-house',
  'letter-names-ulf': 'play-day-or-night',
  'partners-look-alikes-2': 'play-tree-through-the-year',
  'letter-names-bjw': 'play-show-fingers',
  'partners-small-tfijy': 'play-what-is-missing',
  'trace-round': 'play-what-is-missing',
  'letter-names-vyz': 'play-bear-board',
  'let-go-the-odd-one': 'play-shape-hunt',
  'partners-small-mnhl': 'play-alive-or-not',
  'first-sound-hold': 'play-fill-five-seats',
  'letter-names-xqs': 'play-number-train',
  'partners-small-aerdg': 'play-count-out-loud',
  'drive-a-word-away': 'play-count-out-loud',
  'say-the-names-satip': 'play-copy-the-tower',
  'letter-sounds-sat': 'play-leave-some',
  'word-in-two-pieces': 'play-leave-some',
  'letter-sounds-ipn': 'play-follow-the-arrows',
  'abc-a-to-g': 'play-five-senses',
  'letter-sounds-mdc': 'play-bear-senses',
  'say-the-sounds-satip': 'play-birthday-candles',
  'first-letter': 'play-party-flags',
  'finish-the-word': 'play-toy-map',
  // Kindergarten: sounds pulled apart and joined, the letter strokes one kind at a time, and every letter sound and pair
  // (All-Letter Post, Case Jars) once each has had its small set.
  'first-sound-quick': 'play-letter-sounds-keh',
  'rhyme-house': 'play-say-the-names-nmdck',
  'two-sounds-one-word': 'play-say-the-sounds-nmdch',
  'last-sound': 'play-letter-sounds-rgo',
  'trace-humps': 'play-partners-tricky-bdpq',
  'three-sounds-one-word': 'play-say-the-names-ehrgo',
  'middle-sound': 'play-read-two-letters',
  'trace-slants': 'play-letter-sounds-ulf',
  'count-the-sounds': 'play-read-short-a',
  'abc-o-to-u': 'play-last-letter',
  'middle-sound-2': 'play-say-the-sounds-ulfbj',
  'trace-tails': 'play-say-the-sounds-ulfbj',
  'abc-v-to-z': 'play-say-the-names-ulfbj',
  'drive-a-sound-away': 'play-short-a-words',
  'letter-post': 'play-say-the-sounds-wvyzn',
  'trace-curves': 'play-say-the-sounds-wvyzn',
  'case-jars': 'play-read-two-words',
  'all-letter-post': 'play-say-the-names-wvyzx',
  // Two canvases from the Opus specs (12-22): one more and one fewer out of sight, and who does what by word order.
  'in-the-tent': 'play-lunch-for-friends',
  'who-pulls': 'play-who-lives-here',
  // One thing and its parts, to tap and hear, each on a day about that thing.
  ...PARTS_DAYS,
};

/** A session is at most this many canvases, like a day used to be. */
export const SESSION_SIZE = 3;

export interface PlaySessionCanvas {
  id: string;
  /** The first time the child meets it. */
  isNew: boolean;
  /** It is one of the hand-written day's own three. */
  ofDay: boolean;
}

export interface PlaySession {
  /** `play-<day's new canvas>--<track>`: a play day id the backend keeps like any other. */
  id: string;
  dayId: string;
  track: PlayTrack;
  canvases: readonly PlaySessionCanvas[];
}

const SEP = '--';
export const sessionId = (dayId: string, track: PlayTrack): string => `${dayId}${SEP}${track}`;

const TIER_RANK: Record<PlayTier, number> = { 'age-3': 0, 'age-4': 1, 'ready-for-k': 2, kindergarten: 3 };

/** A hand skill the child can use without thinking: it needs no move below it, or has been played `BAR` times. */
const settled = (move: MotorStep, plays: Partial<Record<MotorStep, number>>) => !MOTOR_LADDER[move].after || (plays[move] ?? 0) >= BAR;

function buildSessions(): Map<string, PlaySession[]> {
  const byDay = new Map<string, PlaySession[]>();
  const firstDay = new Map<string, number>(), lastDay = new Map<string, number>(), times = new Map<string, number>();
  const movePlays: Partial<Record<MotorStep, number>> = {};
  // When each canvas is next played by a hand-written day, so a review never steals its rest.
  const dayPlays = new Map<string, number[]>();
  PLAY_DAYS.forEach((d, i) => d.canvases.forEach(id => dayPlays.set(id, [...(dayPlays.get(id) ?? []), i])));
  const newOn = new Map<number, string[]>();
  for (const [id, dayId] of Object.entries(SESSION_NEW)) {
    const i = PLAY_DAYS.findIndex(d => d.id === dayId);
    if (i >= 0 && PLAY_CANVASES[id]) newOn.set(i, [...(newOn.get(i) ?? []), id]);
  }

  PLAY_DAYS.forEach((day, i) => {
    const own = [...day.canvases, ...(newOn.get(i) ?? [])];
    const today = new Set(own);
    const sessions: PlaySession[] = [];
    for (const track of TRACK_ORDER) {
      const mine = own.filter(id => trackOf(id) === track);
      // Least played first, and a canvas from a level below counts as played twice more per level: the old friends
      // nearest the child's level come back most.
      const due = (id: string) => times.get(id)! + 2 * (TIER_RANK[day.tier] - TIER_RANK[PLAY_CANVASES[id].tier]);
      const moving = (ids: string[]) => ids.filter(id => MOTOR_LADDER[CANVAS_MOTOR[id]]?.moving).length;
      const backs = Array.from(firstDay.keys())
        .filter(id => trackOf(id) === track && !today.has(id) && !PLAY_CANVASES[id].once)
        .filter(id => i - lastDay.get(id)! >= REST_DAYS)
        .filter(id => !(dayPlays.get(id) ?? []).some(n => n > i && n - i < REST_DAYS))
        .filter(id => TIER_RANK[PLAY_CANVASES[id].tier] <= TIER_RANK[day.tier])
        .filter(id => settled(CANVAS_MOTOR[id], movePlays))
        .sort((a, b) => due(a) - due(b) || lastDay.get(a)! - lastDay.get(b)! || a.localeCompare(b));
      const back: string[] = [];
      for (const id of backs) {
        if (mine.length + back.length >= SESSION_SIZE) break;
        // Never three canvases in a row where the child holds the mouse down and moves it.
        if (MOTOR_LADDER[CANVAS_MOTOR[id]]?.moving && moving([...mine, ...back]) >= SESSION_SIZE - 1) continue;
        back.push(id);
      }
      // The new canvas sits in the middle, between an old friend to warm up and one to finish on.
      const ids = back.length ? [back[0], ...mine, ...back.slice(1)] : mine;
      if (!ids.length) continue;
      ids.forEach(id => today.add(id));
      sessions.push({
        id: sessionId(day.id, track), dayId: day.id, track,
        canvases: ids.map(id => ({ id, isNew: !firstDay.has(id), ofDay: day.canvases.includes(id) })),
      });
    }
    for (const id of Array.from(today)) {
      if (!firstDay.has(id)) firstDay.set(id, i);
      lastDay.set(id, i);
      times.set(id, (times.get(id) ?? 0) + 1);
      const move = CANVAS_MOTOR[id];
      if (move) movePlays[move] = (movePlays[move] ?? 0) + 1;
    }
    byDay.set(day.id, sessions);
  });
  return byDay;
}

let built: Map<string, PlaySession[]> | undefined;
/** Built on first use: `playDays.ts` reads this module back, so nothing here may run while it loads. */
const sessionsByDay = () => (built ??= buildSessions());

/** A day's sessions, in the order they are played. Early days can have fewer than three. */
export const sessionsOf = (day: PlayDay | string): readonly PlaySession[] =>
  sessionsByDay().get(typeof day === 'string' ? day : day.id) ?? [];

export const getPlaySession = (id: string | undefined): PlaySession | undefined => {
  const cut = id?.lastIndexOf(SEP) ?? -1;
  if (!id || cut < 0) return undefined;
  return sessionsOf(id.slice(0, cut)).find(s => s.id === id);
};

/** A session as a play day the lesson builder can run: the day's look, the session's canvases. */
export const sessionAsDay = (s: PlaySession): PlayDay => {
  const day = PLAY_DAYS.find(d => d.id === s.dayId)!;
  return { id: s.id, emoji: day.emoji, title: `${day.title}: ${PLAY_TRACKS[s.track].label}`, tier: day.tier, track: s.track, canvases: s.canvases.map(c => c.id) };
};
