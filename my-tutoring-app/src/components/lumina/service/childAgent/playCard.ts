/**
 * The play card: what the child agent tells Pip before a play session (USER 2026-12-26, the first working loop). For each
 * game it says what to watch for and gives Pip one short line for a problem the child gets wrong, written from the
 * child's own saved tries where there are any and from the lesson plan where there are none.
 *
 * This file is the contract and the check, with no model in it. A line reaches a child only when `checkCard` finds that
 * it is short, praises nothing, and says no part of the answer; any other line is dropped, and Pip does what he did
 * before there was a card. The card changes no game, score or mastery.
 */
import { tokenize } from '../../components/live-activity/spokenKey';

/** One saved try, small enough to send, with the id the agent cites. */
export interface CardTry { ref: string; on: string; game: string; about: string[]; asked?: string; gave?: string; right: 'yes' | 'no' | 'in the end'; helped?: true }

export interface CardProblem {
  id: string;
  ask: string;
  /** What the tutor may know is on the screen (`withoutAnswers`). */
  shown: string;
  about: string[];
}
export interface CardGame {
  id: string;
  title: string;
  skill: string;
  /** Whether the child has played this game before. */
  before: boolean;
  /** What code counted in the tries below. Never the agent's own count. */
  record: string[];
  tries: CardTry[];
  problems: CardProblem[];
}
export interface PlayCardRequest {
  games: CardGame[];
  /** The child's last sessions, in the play note's words, with the grown-up's tap. */
  lately: string[];
  /** The next sessions' games: what this one leads to. */
  next: string[];
}

export interface CardLine { problem: string; say: string }
export interface CardForGame {
  game: string;
  /** For the grown-up: what to watch for. */
  watch: string;
  /** `results`: it cites this child's tries. `plan`: nothing is known yet, so it leans on the lesson plan. */
  from: 'results' | 'plan';
  lines: CardLine[];
}
export interface PlayCard { games: CardForGame[]; ahead?: string }

export const MAX_GAMES = 8;
export const MAX_LINE_WORDS = 14;
const MAX_WATCH = 220;

const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;
const texts = (v: unknown, many: number, max: number): v is string[] => Array.isArray(v) && v.length <= many && v.every(x => text(x, max));
const isTry = (t: CardTry) => !!t && text(t.ref, 8) && text(t.on, 10) && text(t.game, 80) && texts(t.about, 12, 80) && ['yes', 'no', 'in the end'].includes(t.right)
  && (t.asked === undefined || text(t.asked, 200)) && (t.gave === undefined || text(t.gave, 160));
const isGame = (g: CardGame) => !!g && text(g.id, 60) && text(g.title, 80) && text(g.skill, 400) && typeof g.before === 'boolean' && texts(g.record, 12, 200)
  && Array.isArray(g.tries) && g.tries.length <= 20 && g.tries.every(isTry)
  && Array.isArray(g.problems) && g.problems.length > 0 && g.problems.length <= 10
  && g.problems.every(p => !!p && text(p.id, 60) && text(p.ask, 300) && text(p.shown, 400) && texts(p.about, 12, 80));
export function validCardRequest(body: unknown): body is PlayCardRequest {
  const b = body as PlayCardRequest;
  return !!b && Array.isArray(b.games) && b.games.length > 0 && b.games.length <= MAX_GAMES && b.games.every(isGame)
    && texts(b.lately, 6, 400) && texts(b.next, 9, 300);
}

// ── What a line may say ──────────────────────────────────────────────────────────────────────────────────────────

const NUMBERS = /\b(\d+|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|first|second|third|last)\b/gi;
/** Words that send the child to one place or one look, so to one choice. */
const POINTERS = /\b(left|right|top|bottom|middle|above|below|under|behind|between|beside|red|orange|yellow|green|blue|purple|pink|brown|black|white|grey|gray|biggest|smallest|longest|shortest|tallest|big|small|little|bigger|smaller)\b/gi;
const PRAISE = /\b(great|good (job|try|work)|nice|well done|awesome|amazing|perfect|correct|yes|yay|bravo|almost|so close)\b/i;
const JUDGES = /\b(wrong|mistake|incorrect|answer|screen|canvas|check button)\b/i;
/** "one" is also a plain word ("each one", "one at a time"), and "the first sound" is what the child is asked about, not a place. */
/** "one" and "first" as plain words: "each one", "one ball at a time", "the one that", "look first, then". Never a count or a place. */
const PLAIN = /\b(each|every|this|that|which|another|the) one\b|\bone( [a-z]+)? at a time\b|\bone (more time|by one|that)\b|\b(first|middle|last) (sound|letter|word)\b|\bfirst(?=\s*[,.;!]|\s*$|\s+then\b)/gi;
const SHORT_FORMS = /['’](s|t|re|ll|ve|d|m)\b/gi;
const COMMON = new Set(tokenize(`a an the and or to of in on it is are be that this these those with for from at as your you we let us lets i my me he she they them his her their
  what which who where when how do does did can will go goes put find look see say hear listen touch tap point move drag count try again now then next start slowly slow each every
  all both picture pictures word words sound sounds letter letters thing things one ones finger here there not have has make makes until stop let`));

const words = (v: unknown): string[] => (typeof v === 'string' ? tokenize(v) : Array.isArray(v) ? v.flatMap(words) : v && typeof v === 'object' ? Object.values(v).flatMap(words) : []);
/** A scene's field names, word by word: `ballsIn` is "balls" and "in". */
const keysOf = (v: unknown): string[] => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [...tokenize(k.replace(/([a-z])([A-Z])/g, '$1 $2')), ...keysOf(x)]) : []);
const stem = (w: string) => w.replace(/(ies|es|s|ing|ed)$/, '');

/**
 * Why a line may not be said on a problem, or null when it may. `secret`: every word the problem's goal, values and
 * solved screen hold. A word of theirs that the ask does not say may be the answer, or name one choice.
 */
export function lineFault(say: string, ask: string, secret: readonly unknown[], seen: readonly unknown[] = []): string | null {
  const said = tokenize(say.replace(SHORT_FORMS, '')), asked = new Set(tokenize(ask).map(stem));
  // What the tutor may already say: the game's name and what is on the screen before it is solved (`withoutAnswers`).
  const named = new Set([...seen.flatMap(words), ...seen.flatMap(keysOf)].map(stem));
  if (!said.length) return 'empty';
  if (said.length > MAX_LINE_WORDS) return 'too long';
  if (/[[\]{}<>"“”]|\n/.test(say)) return 'not plain words';
  if (PRAISE.test(say)) return 'praises';
  if (JUDGES.test(say)) return 'talks about the answer or the screen';
  // `asked` holds stems, so both sides are compared the same way.
  const free = say.replace(PLAIN, ' ');
  for (const m of [...Array.from(free.matchAll(NUMBERS)), ...Array.from(free.matchAll(POINTERS))]) if (!asked.has(stem(m[0].toLowerCase()))) return `says "${m[0]}"`;
  const letter = said.find(w => w.length === 1 && w !== 'a' && w !== 'i' && !asked.has(w));
  if (letter) return `says the letter ${letter}`;
  const hidden = new Set(secret.flatMap(words).filter(w => w.length > 1 && !COMMON.has(w)).map(stem));
  const told = said.find(w => !COMMON.has(w) && hidden.has(stem(w)) && !asked.has(stem(w)) && !named.has(stem(w)));
  return told ? `says "${told}", which the ask does not` : null;
}

/** What the agent answers. */
export interface CardDraft { games?: Array<{ game?: unknown; watch?: unknown; refs?: unknown; lines?: Array<{ problem?: unknown; say?: unknown }> }>; ahead?: unknown }

const oneLine = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/**
 * The server's half of the check: keeps what the agent wrote about games, problems and tries that exist. A game that
 * cites none of its own tries is marked as coming from the plan. The browser, which holds each problem's answer, checks
 * the lines again (`keepSafeLines`).
 */
export function checkCard(draft: CardDraft, request: PlayCardRequest): { card: PlayCard; dropped: string[] } {
  const dropped: string[] = [], games: CardForGame[] = [];
  for (const g of Array.isArray(draft?.games) ? draft.games : []) {
    const game = request.games.find(x => x.id === g?.game);
    if (!game || games.some(x => x.game === game.id)) { dropped.push(`game ${String(g?.game)}`); continue; }
    const refs = Array.isArray(g.refs) ? g.refs.filter(r => game.tries.some(t => t.ref === r)) : [];
    const lines: CardLine[] = [];
    for (const l of Array.isArray(g.lines) ? g.lines : []) {
      const problem = game.problems.find(p => p.id === l?.problem), say = oneLine(l?.say, 200);
      const fault = !problem ? 'no such problem' : lines.some(x => x.problem === problem.id) ? 'a second line' : lineFault(say, problem.ask, []);
      if (fault) dropped.push(`${game.id} ${String(l?.problem)}: ${fault}: ${say}`);
      else lines.push({ problem: problem!.id, say });
    }
    games.push({ game: game.id, watch: oneLine(g.watch, MAX_WATCH), from: refs.length ? 'results' : 'plan', lines });
  }
  const ahead = oneLine(draft?.ahead, MAX_WATCH);
  return { card: { games, ...(ahead ? { ahead } : {}) }, dropped };
}

/** The browser's half: drops every line that holds a word of its problem's own answer or choices. */
export function keepSafeLines(card: PlayCard, problem: (game: string, id: string) => { ask: string; secret: readonly unknown[]; seen?: readonly unknown[] } | undefined): PlayCard {
  return { ...card, games: card.games.map(g => ({ ...g, lines: g.lines.filter(l => {
    const p = problem(g.game, l.problem), fault = p ? lineFault(l.say, p.ask, p.secret, p.seen) : 'no such problem';
    if (fault) console.log(`[play card] left out a line of ${g.game}: ${fault}`);
    return !fault;
  }) })) };
}
