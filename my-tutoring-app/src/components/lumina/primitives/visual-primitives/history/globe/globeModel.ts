/**
 * world-globe's items: what each one asks, its key, how an answer is checked, and what a wrong answer shows. Code owns
 * all of it from `atlas.ts`; the model only picks the lesson's places and writes words around them. Pure.
 */
import type { GlobeMiss } from '../worldGlobe.card';
import {
  PLACES, askable, degreesApart, inWords, kindWord, listWords, nameOf, placeOf, placesIn, scopeWords, startWords, wallMapArea, whereFacts,
  type GlobeScope, type Place,
} from './atlas';

export const GLOBE_TASKS = ['find_place', 'true_size', 'place_piece', 'name_place', 'mystery_place', 'fly_in', 'neighbors'] as const;
export type GlobeTask = (typeof GLOBE_TASKS)[number];
export type GlobeTier = 'easy' | 'medium' | 'hard';

export interface GlobeChallenge {
  id: string;
  type: GlobeTask;
  instruction: string;
  scope: GlobeScope;
  /** The place asked about. On true_size, the bigger of the pair. On neighbors, the place in the middle. */
  targetId: string;
  /** true_size: the two places, in the order shown. */
  pair?: [string, string];
  /** fly_in: every stop from the continent down to the target. */
  path?: string[];
  /** mystery_place: clues from hardest to easiest. The first two are on screen; the last is a lever. */
  clues?: string[];
  /** place_piece: which borders are drawn. `slots`: the missing places are dark gaps; `borders`: every border; `coast`: none. */
  lines?: 'slots' | 'borders' | 'coast';
  /** Shown after the answer: one checked sentence about the target. */
  wonder?: string;
}
export interface TourStop { id: string; fact: string }

export type GlobeAnswer =
  | { kind: 'tap'; id: string | null }
  | { kind: 'drop'; at: [number, number] }
  | { kind: 'set'; ids: string[] };

// ── Checks ─────────────────────────────────────────────────────────────────────────────────────────

/** The scope a tap lands in at one step of a flight. */
export function stepScope(c: GlobeChallenge, step: number): GlobeScope {
  if (c.type !== 'fly_in' || !c.path) return c.scope;
  if (step === 0) return { kind: 'continent', parent: null };
  return { kind: step === 1 ? 'country' : 'state', parent: c.path[step - 1] };
}
/** What the current tap must land on. */
export const stepTarget = (c: GlobeChallenge, step = 0): string => (c.type === 'fly_in' && c.path ? c.path[step] ?? c.targetId : c.targetId);

/** How far from its true spot a dropped piece may land, in degrees: more for a big place, and for a whole-world view. */
export function dropTolerance(c: GlobeChallenge): number {
  const p = placeOf(c.targetId)!;
  const view = placeOf(c.scope.parent)?.r ?? 60;
  return Math.max(Math.min(p.r, 24) * 0.7, view * 0.07);
}

const touching = (a: string, b: string) => !!placeOf(a)?.near?.includes(b);
const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every(x => b.includes(x));

export function globeMatches(c: GlobeChallenge, a: GlobeAnswer, step = 0): boolean {
  if (c.type === 'neighbors') return a.kind === 'set' && sameSet(a.ids, placeOf(c.targetId)?.near ?? []);
  if (c.type === 'place_piece') {
    if (a.kind === 'tap') return a.id === c.targetId;
    return a.kind === 'drop' && degreesApart(a.at, placeOf(c.targetId)!.c) <= dropTolerance(c);
  }
  return a.kind === 'tap' && a.id === stepTarget(c, step);
}

export function globeMiss(c: GlobeChallenge, a: GlobeAnswer, step = 0): GlobeMiss | undefined {
  if (globeMatches(c, a, step)) return undefined;
  if (c.type === 'neighbors') return a.kind === 'set' && a.ids.some(id => !touching(c.targetId, id)) ? 'not_touching' : 'missed_one';
  if (c.type === 'true_size') return 'wall_map_size';
  if (c.type === 'place_piece') {
    const at = a.kind === 'drop' ? a.at : placeOf(a.kind === 'tap' ? a.id : null)?.c;
    return at && degreesApart(at, placeOf(c.targetId)!.c) <= Math.max(dropTolerance(c) * 3, (placeOf(c.scope.parent)?.r ?? 40) * 0.35) ? 'near_spot' : 'far_spot';
  }
  if (a.kind !== 'tap' || !a.id) return 'open_water';
  if (c.type === 'fly_in') { if (step === 0) return 'wrong_continent'; if (step === 1 && (c.path?.length ?? 0) > 2) return 'wrong_country'; }
  return touching(stepTarget(c, step), a.id) ? 'next_door' : 'other_place';
}

/** "about 14 times as big", "about one and a half times as big". */
export function timesBigger(big: Place, small: Place): string {
  const r = big.km2 / small.km2;
  if (r >= 1.75) return `about ${r >= 20 ? Math.round(r / 5) * 5 : Math.round(r)} times as big`;
  return r >= 1.35 ? 'about one and a half times as big' : 'a little bigger';
}

/** What the screen says after a check. A wrong one names what was chosen, never the answer. */
export function globeFeedback(c: GlobeChallenge, a: GlobeAnswer, step = 0): string {
  const right = globeMatches(c, a, step);
  const target = placeOf(c.targetId)!;
  if (c.type === 'neighbors') {
    const near = target.near ?? [], picked = a.kind === 'set' ? a.ids : [];
    if (right) return `Yes! ${startWords(c.targetId)} touches ${listWords(near)}.`;
    const off = picked.filter(id => !near.includes(id));
    if (off.length) return `${startWords(off[0])} does not touch ${inWords(c.targetId)}. Follow the border all the way around.`;
    return `Those ${picked.length === 1 ? 'is right so far' : 'all touch it'}, but there is more. Follow the border all the way around.`
      .replace('Those is right', 'That one is right');
  }
  if (c.type === 'true_size' && c.pair) {
    const small = placeOf(c.pair.find(id => id !== c.targetId))!;
    if (right) return `Yes! ${startWords(c.targetId)} is ${timesBigger(target, small)}${timesBigger(target, small) === 'a little bigger' ? ' than' : ' as'} ${inWords(small.id)}.`;
    return 'Not that one. Slide one on top of the other on the globe and look at what sticks out.';
  }
  if (c.type === 'place_piece') {
    if (right) return `Yes! ${startWords(c.targetId)} goes right there.`;
    return globeMiss(c, a) === 'near_spot' ? 'So close! Look at the shape of the edges and try a little to one side.'
      : 'It does not fit there. Look at the shape of the piece, then look for the same shape on the globe.';
  }
  if (a.kind !== 'tap' || !a.id) return 'That is the ocean. Look for land.';
  if (right) return c.type === 'fly_in' ? `Yes! You flew all the way to ${inWords(c.targetId)}.` : `Yes! That is ${inWords(a.id)}.`;
  return `That is ${inWords(a.id)}. ${c.type === 'mystery_place' ? 'Check each clue again.' : 'Keep looking.'}`;
}

/** The learner's work in words, for the observer. Never says what was wanted. */
export function describeGlobeAnswer(c: GlobeChallenge, a: GlobeAnswer, step = 0): string {
  if (a.kind === 'set') return a.ids.length ? `chose ${listWords(a.ids)} as touching ${inWords(c.targetId)}` : 'chose no places';
  if (a.kind === 'drop') {
    const on = [...PLACES].filter(p => p.kind === 'country').sort((x, y) => degreesApart(a.at, x.c) - degreesApart(a.at, y.c))[0];
    return `let go of the ${nameOf(c.targetId)} piece near ${inWords(on.id)}`;
  }
  if (!a.id) return 'tapped the ocean';
  if (c.type === 'true_size') return `said ${inWords(a.id)} is bigger`;
  return c.type === 'fly_in' && step < (c.path?.length ?? 1) - 1 ? `chose ${inWords(a.id)} to fly into` : `tapped ${inWords(a.id)}`;
}

// ── Building a session ─────────────────────────────────────────────────────────────────────────────
type Rand = () => number;
function shuffle<T>(list: readonly T[], rand: Rand): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const pick = <T,>(list: readonly T[], rand: Rand): T => list[Math.floor(rand() * list.length)];

/** Big enough to see and hit with a finger when the camera frames this scope. */
const reachable = (p: Place, s: GlobeScope) => p.kind === 'continent' || p.r >= (placeOf(s.parent)?.r ?? 45) * 0.045;

/** The scope's places a lesson may ask for: named ones first, then the best known, harder tiers further down. */
export function pickTargets(s: GlobeScope, n: number, tier: GlobeTier, focus: readonly string[], rand: Rand, fits: (p: Place) => boolean = () => true): Place[] {
  const pool = askable(s).filter(p => reachable(p, s) && fits(p));
  const named = shuffle(pool.filter(p => focus.includes(p.id)), rand);
  const top = { easy: 1, medium: 2, hard: 3 }[tier];
  const rest = pool.filter(p => !focus.includes(p.id));
  // A lesson that names several places means that part of the map ("the western states"), so the rest come from nearby.
  const near = (p: Place) => Math.min(...named.map(q => degreesApart(p.c, q.c)));
  const inTier = named.length > 1 ? rest.filter(p => p.tier <= top).sort((a, b) => near(a) - near(b)) : shuffle(rest.filter(p => p.tier <= top), rand);
  const beyond = shuffle(rest.filter(p => p.tier > top), rand).sort((a, b) => a.tier - b.tier);
  return [...named, ...inTier, ...beyond].slice(0, n);
}

const flightPath = (p: Place): string[] => { const up = placeOf(p.parent); return up?.parent ? [up.parent, up.id, p.id] : [p.parent!, p.id]; };

/**
 * Pairs worth comparing. Easy: a plain difference. Otherwise first the ones a wall map gets wrong (the smaller place
 * looks as big or bigger there), then close ones.
 */
export function sizePairs(s: GlobeScope, n: number, tier: GlobeTier, focus: readonly string[], rand: Rand): [Place, Place][] {
  const pool = s.kind === 'state' ? askable(s).filter(p => p.tier < 3 || focus.includes(p.id))
    : s.kind === 'continent' ? askable(s)
    : [...askable(s).filter(p => p.tier < 3 || focus.includes(p.id)), ...(s.parent && s.parent !== 'north_america' ? [] : [placeOf('GRL')!])];
  const all: { p: [Place, Place]; score: number }[] = [];
  for (const big of pool) for (const small of pool) {
    const ratio = big.km2 / small.km2;
    if (ratio < (tier === 'easy' ? 2 : tier === 'medium' ? 1.5 : 1.25) || ratio > 40 || small.r < 1.5) continue;
    const fooled = wallMapArea(small) / wallMapArea(big);
    const named = Number(focus.includes(big.id)) + Number(focus.includes(small.id));
    all.push({ p: [big, small], score: named * 2 + (tier === 'easy' ? (ratio < 8 ? 1 : 0) : fooled > 1 ? 2.5 : fooled > 0.6 ? 1.2 : 0) + (3 - big.tier) * 0.4 + rand() });
  }
  const out: [Place, Place][] = [], used = new Set<string>();
  for (const { p } of all.sort((a, b) => b.score - a.score)) {
    if (out.length >= n) break;
    if (p.some(x => used.has(x.id))) continue;
    p.forEach(x => used.add(x.id)); out.push(p);
  }
  // A scope with few places (seven continents) may use a place twice, never a pair.
  for (const { p } of all) { if (out.length >= n) break; if (!out.some(o => o[0] === p[0] && o[1] === p[1])) out.push(p); }
  return out;
}

/** The code's own clues, used when the written ones do not pass: place first, then more. */
export const codeClues = (p: Place): string[] => whereFacts(p).slice(0, 3);

export interface SessionPlan {
  tasks: readonly GlobeTask[];
  scope: GlobeScope;
  count: number;
  tier: GlobeTier;
  /** Places the lesson names, asked first. */
  focus?: readonly string[];
}

/** The scope a task can run on: a flight needs a country or a state, and neighbors need borders. */
function scopeFor(task: GlobeTask, s: GlobeScope): GlobeScope {
  // Oceania is islands: only one of its countries touches another.
  if (task === 'neighbors' && s.parent === 'oceania') return { kind: 'country', parent: null };
  if (s.kind !== 'continent') return s;
  return task === 'fly_in' || task === 'neighbors' || task === 'mystery_place' ? { kind: 'country', parent: null } : s;
}

function askFor(task: GlobeTask, p: Place, s: GlobeScope): string {
  switch (task) {
    case 'find_place': return `Find ${inWords(p.id)}. Spin the globe and tap it.`;
    case 'place_piece': return `This piece is ${inWords(p.id)}. Drag it to where it belongs.`;
    case 'name_place': return `Look at the glowing ${kindWord(p)}. What is its name?`;
    case 'mystery_place': return `Which ${kindWord(p)} is it? Use the clues and tap it on the globe.`;
    case 'fly_in': return `Fly from space to ${inWords(p.id)}. First, tap its continent.`;
    case 'neighbors': return `Tap every ${kindWord(p)} that touches ${inWords(p.id)}. Then press Check.`;
    default: return scopeWords(s);
  }
}

/** One session: `count` items spread over the tasks in ladder order, no place asked twice by one task. */
export function buildGlobeSession(plan: SessionPlan, rand: Rand = Math.random): GlobeChallenge[] {
  const tasks = GLOBE_TASKS.filter(t => plan.tasks.includes(t));
  const focus = plan.focus ?? [];
  const out: GlobeChallenge[] = [];
  tasks.forEach((task, ti) => {
    const n = Math.floor(plan.count / tasks.length) + (ti < plan.count % tasks.length ? 1 : 0);
    const scope = scopeFor(task, plan.scope);
    if (task === 'true_size') {
      for (const [big, small] of sizePairs(scope, n, plan.tier, focus, rand)) {
        const pair = shuffle([big.id, small.id], rand) as [string, string];
        out.push({ id: '', type: task, scope, targetId: big.id, pair,
          instruction: `Which is really bigger: ${inWords(pair[0])} or ${inWords(pair[1])}?` });
      }
      return;
    }
    const fits = (p: Place) => (task === 'neighbors' ? !!p.nb && p.near!.every(n => !scope.parent || placeOf(n)!.parent === scope.parent) && p.near!.length >= (plan.tier === 'hard' ? 3 : 1) && p.near!.length <= (plan.tier === 'easy' ? 3 : 7)
      : task === 'fly_in' ? !p.two && p.id !== 'hawaii' && p.parent !== 'antarctica'
      : task === 'mystery_place' ? codeClues(p).length >= 2 : true);
    // A place already asked by an earlier task of this session goes to the back.
    const used = new Set(out.map(c => c.targetId));
    const targets = pickTargets(scope, n + used.size, plan.tier, focus, rand, fits);
    for (const p of [...targets.filter(t => !used.has(t.id)), ...targets.filter(t => used.has(t.id))].slice(0, n))
      out.push({ id: '', type: task, scope, targetId: p.id, instruction: askFor(task, p, scope),
        ...(task === 'fly_in' ? { path: flightPath(p) } : {}),
        ...(task === 'mystery_place' ? { clues: codeClues(p) } : {}),
        ...(task === 'place_piece' ? { lines: plan.tier === 'easy' ? 'slots' : plan.tier === 'medium' ? 'borders' : 'coast' } : {}) });
  });
  return out.map((c, i) => ({ ...c, id: `globe-${i + 1}` }));
}

/** What the tour says about a place when no written fact passed the check. */
export function codeFact(p: Place): string {
  if (p.kind === 'continent') return p.id === 'asia' ? 'It is the biggest continent.' : p.id === 'oceania' ? 'It is the smallest continent.' : whereFacts(p)[0];
  if (p.cap && p.cap !== p.name) return `Its capital city is ${p.cap}.`;
  return whereFacts(p)[0] ?? `It is a ${kindWord(p)}.`;
}

/** The places met on the tour before the first ask: the ones about to be asked. A hard session has no tour. */
export function tourFor(challenges: readonly GlobeChallenge[], tier: GlobeTier, max = 4): TourStop[] {
  if (tier === 'hard') return [];
  const ids = Array.from(new Set(challenges.filter(c => c.type !== 'true_size' && c.type !== 'mystery_place').map(c => c.targetId)));
  return ids.slice(0, max).map(id => ({ id, fact: codeFact(placeOf(id)!) }));
}

/** Up to three places that light up as a hint: the target and two others, always in map order. */
export function threePlaces(c: GlobeChallenge, step = 0): string[] {
  const target = placeOf(stepTarget(c, step));
  if (!target) return [];
  const s = stepScope(c, step);
  // The same two decoys every time for one item: the third and sixth nearest that can be asked for.
  const others = askable(s).filter(p => p.id !== target.id && reachable(p, s)).sort((a, b) => degreesApart(a.c, target.c) - degreesApart(b.c, target.c));
  const decoys = [others[2] ?? others[0], others[5] ?? others[1]].filter((p): p is Place => !!p);
  return [target, ...decoys].sort((a, b) => a.c[0] - b.c[0]).map(p => p.id);
}

/** The places a tap can land on at this step. */
export const choicesOf = (c: GlobeChallenge, step = 0): Place[] => (c.type === 'true_size' ? (c.pair ?? []).map(id => placeOf(id)!) : placesIn(stepScope(c, step)));
