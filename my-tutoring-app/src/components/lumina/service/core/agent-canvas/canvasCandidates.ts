import 'server-only';

/**
 * Canvas retrieval for the manifest (USER 2026-11-11). The library will hold far more canvases than the curator can read
 * in one catalog line, and a generic "agent-canvas: ESSENTIAL for [list]" entry lost to named specialists. So before the
 * manifest call, code filters the library by grade and one flash-lite call matches the rest against the lesson's
 * objectives. Each match is then shown to the curator as its own catalog entry (`canvas:<id>`, built in
 * `generate-manifest.ts`), and the curator's pick of that entry IS the canvas: the generator loads it by id.
 *
 * Pilot canvases (passed `canvas-check`, not voted yet) are in every lesson's pool; a thumbs up only breaks a tie, and
 * only the pilot student votes (`pilotVotes.ts`). An objective also sees the grade below its own, used only when nothing at
 * its grade matches. The pool is matched in parallel chunks, so a larger library adds calls, not wait.
 *
 * Studio plans rode this call from 2026-11-23 until practice-studio left the manifest (USER 2026-12-09): canvases only.
 *
 * Failsafe: an enhancement, never a gate. No key, an error or the time budget returns no offers, and the lesson is built
 * from the specialists alone.
 */
import { Type, type Schema } from '../../aiProvider/aiTypes';
import { ai } from '../../aiClient';
import { CANVAS_LIBRARY, type CanvasLibraryEntry } from './library';
import { CANVAS_PILOT } from './library/pilot';
import awaitingJudge from './library/awaitingJudge.json';
import { heldCanvasIds } from './pilotVotes';
import { knownMisconceptions } from '../../misconceptions/registry';

export interface CanvasOffer {
  entry: CanvasLibraryEntry;
  /** A pilot canvas: not promoted; the lesson shows the vote when it finishes. */
  pilot: boolean;
  /** The lesson objectives it matched. */
  objectiveIds: string[];
  /** Preschool: it shares the lesson's topic and practises its own skill, so its result is never an objective's evidence. */
  topicOnly?: boolean;
  /** The named misconceptions this child holds that the canvas was built to test and fix (`targetedOffers`). */
  targets?: string[];
}

export interface PracticeOffers { canvases: CanvasOffer[] }

/** At most this many canvases offered per objective. */
const PER_OBJECTIVE = 2;
/** The same for a preschool lesson, which is made of several short canvases (USER 2026-12-10). */
const PER_OBJECTIVE_PRESCHOOL = 4;
/**
 * How long a preschool lesson's canvases run: at most this many canvases, problems per canvas (the rest of a longer
 * canvas is not shown), and problems in all. The manifest's final assessment comes after them.
 */
export const PRESCHOOL_LESSON = { canvases: 4, perCanvas: 4, problems: 12 };

/** The leading offers that fit a preschool lesson, in order. One that does not fit is passed over for a shorter one. */
export function preschoolRun<T extends { entry: Pick<CanvasLibraryEntry, 'problems'> }>(offers: readonly T[]): T[] {
  let left = PRESCHOOL_LESSON.problems;
  const run: T[] = [];
  for (const o of offers) {
    const n = Math.min(PRESCHOOL_LESSON.perCanvas, o.entry.problems);
    if (run.length === PRESCHOOL_LESSON.canvases || n > left) continue;
    left -= n;
    run.push(o);
  }
  return run;
}
const TIMEOUT_MS = 6000;

const BANDS: Record<string, string[]> = {
  toddler: ['PK', 'K'], preschool: ['PK', 'K'], kindergarten: ['K'],
  elementary: ['1', '2', '3', '4', '5'], 'middle-school': ['6', '7', '8'], 'high-school': ['9', '10', '11', '12'],
};

/**
 * The library grade labels an objective is at: its own grade when it has one, else the lesson's band. Null = any.
 * Preschool is PK first, then K: an objective is offered K canvases only when no PK canvas matches it, so a preschool
 * lesson still has a canvas while the PK tier is small (`practiceCandidates` drops the K matches otherwise).
 */
export function gradesFor(grade?: string | null, gradeLevel?: string | null): string[] | null {
  const g = grade?.trim().toUpperCase();
  if (g) {
    if (/^(PK|PRE|TODDLER)/.test(g)) return BANDS.preschool;
    if (g === 'K' || g.startsWith('KIND')) return ['K'];
    const n = g.match(/\d+/)?.[0];
    if (n) return [String(Number(n))];
  }
  return BANDS[(gradeLevel ?? '').trim().toLowerCase()] ?? null;
}

/** A canvas made for preschool (age 3-5). */
export const isPreschoolCanvas = (c: Pick<CanvasLibraryEntry, 'grades'>): boolean => c.grades.some(g => g.toUpperCase() === 'PK');

/** Every objective of the lesson is at preschool. An objective's own grade wins: a Grade K objective is not. */
export const isPreschoolLesson = (gradeLevel?: string | null, objectives?: ReadonlyArray<{ grade?: string }>): boolean =>
  (objectives?.length ? objectives : [{} as { grade?: string }]).every(o => gradesFor(o.grade, gradeLevel)?.[0] === 'PK');

/**
 * The pool every lesson draws from: the voted library and every unvoted (pilot) canvas that passed `canvas-check`,
 * less those voted down and not fixed since (`heldCanvasIds`). USER 2026-12-29: a missing vote never keeps a canvas from
 * a lesson; more checks belong where a canvas is made. Only the pilot student is asked to vote.
 *
 * `library/awaitingJudge.json` lists new canvases the independent judge has not passed yet (USER 2026-12-30: "run our
 * independent judge on them to make sure they work good"). They stay out until it does: delete an id to let one in.
 */
export function canvasPool(_studentId?: string | null): Array<{ entry: CanvasLibraryEntry; pilot: boolean }> {
  const promoted = new Set(CANVAS_LIBRARY.map(c => c.id));
  const pool = CANVAS_LIBRARY.map(entry => ({ entry, pilot: false }));
  const held = new Set([...Array.from(heldCanvasIds()), ...awaitingJudge]);
  for (const entry of CANVAS_PILOT) if (!promoted.has(entry.id) && !held.has(entry.id)) pool.push({ entry, pilot: true });
  return pool;
}

/**
 * The grade just below an objective's grades, whose canvases it may use when none at its own grade fits: a
 * kindergarten objective may get a preschool canvas that does exactly its skill. Preschool already spans PK and K.
 */
export function gradeBelow(at: string[] | null): string[] {
  if (!at?.length || at.some(g => g.toUpperCase() === 'PK')) return [];
  const low = Math.min(...at.map(g => (g.toUpperCase() === 'K' ? 0 : Number(g))).filter(n => Number.isFinite(n)));
  if (!Number.isFinite(low)) return [];
  return low === 0 ? ['PK'] : low === 1 ? ['K'] : [String(low - 1)];
}

/** One canvas as a line a selecting model reads: its grades and tags, then the summary. */
export const canvasLine = (c: CanvasLibraryEntry): string =>
  `- ${c.id} (grades ${c.grades.join(', ')}; ${c.subject.toLowerCase().replace('_', ' ')}; the learner will ${c.action.join(' and ')}; models ${c.mechanism}): ${c.summary}${c.knows ? ` Practice: the learner already knows ${c.knows} and applies it here.` : ''}`;


/** Find a library or pilot canvas by id, for the generator. Pilot entries are found for any student: the gate is the offer. */
export function findCanvas(id: string): { entry: CanvasLibraryEntry; pilot: boolean } | null {
  const lib = CANVAS_LIBRARY.find(c => c.id === id);
  if (lib) return { entry: lib, pilot: false };
  const pilot = CANVAS_PILOT.find(c => c.id === id);
  return pilot ? { entry: pilot, pilot: true } : null;
}

const gradeRank = (g: string): number => { const u = g.toUpperCase(); return u === 'PK' ? -1 : u === 'K' ? 0 : Number(u) || 99; };

/**
 * Canvases built for a misconception this child holds (USER 2026-12-11). Code only, no model call:
 *   1. an objective's subskill names the misconceptions that can occur on it (the registry);
 *   2. the ones the child's record holds are the relevant ones, whatever lesson first showed them;
 *   3. a canvas whose `targets` names one is offered for that objective.
 * A canvas from a lower grade is offered too: an idea first shown two grades back is fixed where it starts.
 */
export function targetedOffers(
  pool: ReadonlyArray<{ entry: CanvasLibraryEntry; pilot: boolean }>,
  objectives: ReadonlyArray<{ id: string; subskillId?: string; grade?: string }>,
  heldIds: readonly string[] | undefined,
  gradeLevel?: string,
): CanvasOffer[] {
  const held = new Set(heldIds ?? []);
  const offers = new Map<string, CanvasOffer>();
  if (!held.size) return [];
  for (const o of objectives) {
    const at = gradesFor(o.grade, gradeLevel)?.[0];
    if (!o.subskillId || !at) continue;
    const relevant = knownMisconceptions({ grade: at, subskillId: o.subskillId }).map(m => m.id).filter(id => held.has(id));
    if (!relevant.length) continue;
    for (const p of pool) {
      const hit = (p.entry.targets ?? []).filter(t => relevant.includes(t));
      if (!hit.length || !p.entry.grades.some(g => gradeRank(g) <= gradeRank(at))) continue;
      const offer = offers.get(p.entry.id) ?? { entry: p.entry, pilot: p.pilot, objectiveIds: [], targets: [] };
      if (!offer.objectiveIds.includes(o.id)) offer.objectiveIds.push(o.id);
      offer.targets = Array.from(new Set([...(offer.targets ?? []), ...hit]));
      offers.set(p.entry.id, offer);
    }
  }
  return Array.from(offers.values());
}

/** Targeted offers first; a canvas the matcher also chose keeps one entry. */
const withTargeted = (targeted: CanvasOffer[], matched: CanvasOffer[]): CanvasOffer[] => {
  const byId = new Map(targeted.map(t => [t.entry.id, t]));
  return [...targeted, ...matched.filter(m => {
    const t = byId.get(m.entry.id);
    if (t) for (const id of m.objectiveIds) if (!t.objectiveIds.includes(id)) t.objectiveIds.push(id);
    return !t;
  })];
};

/**
 * What the finder matched for an objective in the last half hour, so the beta tutor's own pick of a piece offers the same
 * canvases without a second match (`menuFor`). Keyed by the objective's text and grade.
 */
const MATCHED_FOR_MS = 30 * 60_000;
const matched = new Map<string, { at: number; entries: CanvasLibraryEntry[] }>();
const matchKey = (text: string, grades: string[] | null) => `${(grades ?? []).join(',')}|${text.trim().toLowerCase()}`;
function remember(text: string, grades: string[] | null, entries: CanvasLibraryEntry[]): void {
  const now = Date.now();
  matched.forEach((v, k) => { if (now - v.at > MATCHED_FOR_MS) matched.delete(k); });
  matched.set(matchKey(text, grades), { at: now, entries });
}
/** The canvases the finder matched for this objective lately ([] when it matched none), or null when it has not run. */
export function canvasesMatchedFor(text: string, gradeLevel?: string | null, grade?: string | null): CanvasLibraryEntry[] | null {
  const hit = matched.get(matchKey(text, gradesFor(grade, gradeLevel)));
  return hit && Date.now() - hit.at <= MATCHED_FOR_MS ? hit.entries : null;
}

/**
 * For canvases made for a younger child, one stricter question per objective: does working it do this objective's own
 * act at this level? A younger child's canvas passes when the act is the same (a balance that shows which is heavier is
 * the kindergarten weight skill), and fails when it is an easier skill on the same topic (counting to 10 for counting to
 * 100). Returns the ids to keep per objective, or null when the call fails or runs out of time (then every one is kept).
 */
export async function gradeBelowCheck(asks: Array<{ text: string; grade: string; canvases: CanvasLibraryEntry[] }>): Promise<Array<Set<string>> | null> {
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      verdicts: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            objective: { type: Type.INTEGER, description: 'The objective number.' },
            canvas: { type: Type.STRING, description: 'The canvas id exactly as listed.' },
            same: { type: Type.BOOLEAN, description: "True when working the canvas is doing the objective's own act at the objective's level." },
          },
          required: ['objective', 'canvas', 'same'],
        },
      },
    },
    required: ['verdicts'],
  };
  const listed = asks.map((a, i) => a.canvases.length ? `Objective ${i + 1} (grade ${a.grade}): ${a.text}\nCanvases made for a younger child:\n${a.canvases.map(canvasLine).join('\n')}` : '').filter(Boolean).join('\n\n');
  const prompt = `Each objective below has canvases made for a younger child. For each canvas, answer whether working through it is doing the objective's own act at the objective's level.
- Same: the child does what the objective asks, and the numbers, words or things are within what the objective names. Being made for a younger child is not a reason to say no: a balance where the child finds the heavier thing does "compare weights using a balance".
- Not the same: an easier or earlier skill on the same topic (counting to 10 for "count to 100", adding within 3 for "add fluently within 10"), a skill that only shares a topic or a word (word order for "use pronouns"), or a part of the act that leaves out what the objective is about (counting things for "count around a clock face").

${listed}`;
  try {
    const call = ai.models.generateContent({ model: 'fast', contents: prompt, config: { responseMimeType: 'application/json', responseSchema: schema } });
    const response = await Promise.race([call, new Promise<null>(r => setTimeout(() => r(null), TIMEOUT_MS))]);
    if (!response) { console.warn('[canvasCandidates] grade-below check timed out; keeping its canvases'); return null; }
    const parsed = JSON.parse(response.text ?? '{}') as { verdicts?: Array<{ objective?: number; canvas?: string; same?: boolean }> };
    // A canvas the answer leaves out is kept: only a plain "not the same" takes one away.
    const keep = asks.map(a => new Set(a.canvases.map(c => c.id)));
    for (const v of parsed.verdicts ?? []) if (v.same === false && v.canvas) keep[(v.objective ?? 0) - 1]?.delete(v.canvas);
    console.log(`[canvasCandidates] grade-below check kept ${asks.map((a, i) => a.canvases.filter(c => keep[i].has(c.id)).map(c => c.id).join(',') || '-').join('; ')}`);
    return keep;
  } catch (e) {
    console.warn('[canvasCandidates] grade-below check failed; keeping its canvases:', e instanceof Error ? e.message : e);
    return null;
  }
}

/** Canvases one matching call reads. The pool is split and matched in parallel, so a bigger library adds no wait. */
const CHUNK = 60;

export async function practiceCandidates(ask: {
  topic: string;
  gradeLevel?: string;
  objectives?: Array<{ id: string; text: string; grade?: string; subskillId?: string }>;
  studentId?: string | null;
  /** Named misconceptions on the child's record; canvases built for the relevant ones are always offered. */
  misconceptionIds?: readonly string[];
  /** The lesson may place several canvases for one objective (the lesson manifest; a Pulse item takes one). */
  several?: boolean;
}): Promise<PracticeOffers> {
  const pool = canvasPool(ask.studentId);
  const objectives: Array<{ id: string; text: string; grade?: string; subskillId?: string }> = ask.objectives?.length ? ask.objectives : [{ id: 'topic', text: ask.topic }];
  // Chosen by code before the model call, so a failed or slow match still offers them.
  const targeted = targetedOffers(pool, objectives, ask.misconceptionIds, ask.gradeLevel);
  const NONE: PracticeOffers = { canvases: targeted };
  if (targeted.length) console.log(`[canvasCandidates] targeted: ${targeted.map(t => `${t.entry.id} -> ${t.targets?.join(',')}`).join('; ')}`);
  // Code filters by grade; the model only reads skills. An objective sees its own grade, then the grade below.
  const at = objectives.map(o => gradesFor(o.grade, ask.gradeLevel));
  const has = (grades: string[], want: string[]) => grades.some(g => want.includes(g.toUpperCase()));
  const eligible = objectives.map((_, i) => pool.filter(p => !at[i] || has(p.entry.grades, at[i]!)));
  const below = objectives.map((_, i) => {
    const down = gradeBelow(at[i]);
    const own = new Set(eligible[i].map(p => p.entry.id));
    return down.length ? pool.filter(p => !own.has(p.entry.id) && has(p.entry.grades, down)) : [];
  });
  const union = Array.from(new Map([...eligible.flat(), ...below.flat()].map(p => [p.entry.id, p])).values());
  if (!union.length) return NONE;
  // A preschool lesson built from several canvases, once the pool has preschool canvases to build it from.
  const run = !!ask.several && isPreschoolLesson(ask.gradeLevel, ask.objectives) && union.some(p => isPreschoolCanvas(p.entry));
  const asks = run
    ? `A lesson for a preschool child (age 4) is being planned as a few short hands-on canvases in a row. The canvases marked grade PK are made for this child. For each objective, list up to ${PER_OBJECTIVE_PRESCHOOL} grade PK canvases, easiest first, whose activity practises the objective's skill or an easier first step of that skill. One on the same topic that practises an unrelated skill is not a match for an objective: list it under "topic" instead, with every other grade PK canvas about the lesson's topic (the same things, place or story), closest first. A canvas that shares neither the skill nor the topic goes nowhere. Only when no grade PK canvas fits an objective, list the grade K canvases that practise exactly its skill; answer an empty list when there are none.`
    : "A lesson is being planned. For each objective, list the hands-on canvases whose activity practises that objective's skill: working through it must be doing what the objective asks, at this level. One on the same topic that practises a different skill is not a match, and neither is one that does only a part of the act and leaves out what the objective is about (counting frogs is not counting around a clock face; ordering word cards is not using pronouns). A canvas made for the grade below the objective's matches only when it practises exactly the objective's skill, not an easier one. Most objectives match none; answer an empty list for those.";

  // No enum on the ids: a grade band's pool (about 200 canvases) made the schema too branchy to serve (400
  // INVALID_ARGUMENT, so every elementary-band lesson got no canvas; 2026-12-09). Ids outside the pool are dropped below.
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      matches: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            objective: { type: Type.INTEGER, description: 'The objective number.' },
            canvases: { type: Type.ARRAY, items: { type: Type.STRING }, description: `Canvas ids exactly as listed that practise this objective, ${run ? 'easiest' : 'best'} first. Empty when none does.` },
          },
          required: ['objective', 'canvases'],
        },
      },
      ...(run ? { topic: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Grade PK canvas ids exactly as listed that are about the lesson's topic but practise none of its objectives. Empty when there are none." } } : {}),
    },
    required: ['matches'],
  };
  const objectiveLines = objectives.map((o, i) => `${i + 1}. ${o.text}${o.grade ? ` (grade ${o.grade})` : at[i] ? ` (grade ${at[i]!.join(', ')})` : ''}`).join('\n');
  const prompt = (chunk: typeof union) => `${asks}

Lesson topic: ${ask.topic}

Objectives:
${objectiveLines}

Canvases:\n${chunk.map(p => canvasLine(p.entry)).join('\n')}`;

  type Reply = { matches?: Array<{ objective?: number; canvases?: string[] }>; topic?: string[] };
  const chunks: Array<typeof union> = [];
  for (let i = 0; i < union.length; i += CHUNK) chunks.push(union.slice(i, i + CHUNK));
  const timeout = new Promise<null>(r => setTimeout(() => r(null), TIMEOUT_MS));
  const ask1 = async (chunk: typeof union): Promise<Reply | null> => {
    try {
      const call = ai.models.generateContent({ model: 'fast', contents: prompt(chunk), config: { responseMimeType: 'application/json', responseSchema: schema } });
      const response = await Promise.race([call, timeout]);
      return response ? JSON.parse(response.text ?? '{}') as Reply : null;
    } catch (e) {
      console.warn('[canvasCandidates] one match call failed:', e instanceof Error ? e.message : e);
      return null;
    }
  };
  const replies = await Promise.all(chunks.map(ask1));
  if (replies.every(r => !r)) { console.warn('[canvasCandidates] no match call answered in time; no canvas offers'); return NONE; }
  if (replies.some(r => !r)) console.warn(`[canvasCandidates] ${replies.filter(r => !r).length} of ${replies.length} match calls missed; their canvases are not offered`);

  // Each objective's named canvases, best first: its own grade, then the grade below (used only when nothing at its grade
  // matched). Within that, the order the model gave; a thumbs up only breaks a tie (USER 2026-12-29: a missing vote
  // never keeps a canvas from a lesson).
  const named = objectives.map(() => new Map<string, { p: (typeof union)[number]; tier: number; rank: number }>());
  for (const r of replies) {
    for (const m of r?.matches ?? []) {
      const i = (m.objective ?? 0) - 1;
      if (!objectives[i]) continue;
      const own = new Map(eligible[i].map(p => [p.entry.id, p]));
      const low = new Map(below[i].map(p => [p.entry.id, p]));
      (m.canvases ?? []).forEach((id, rank) => {
        const p = own.get(id) ?? low.get(id);
        if (!p || named[i].has(id)) return;
        named[i].set(id, { p, tier: own.has(id) ? 0 : 2, rank });
      });
    }
  }
  const lists = objectives.map((_, i) => {
    const list = Array.from(named[i].values()).sort((a, b) => a.tier - b.tier || a.rank - b.rank || Number(a.p.pilot) - Number(b.p.pilot));
    return list.some(n => n.tier < 2) ? list.filter(n => n.tier < 2) : list;
  });
  // A canvas from the grade below is asked about once more, on its own: the wide screening let easier canvases through
  // (counting to 10 for "count to 100", 12-30 sample review). Only these few canvases are asked, so it adds one short
  // call, and only when a lesson has nothing at its grade. It never hides more than it was asked about: no answer in time
  // keeps them all.
  const lower = lists.map(list => list.filter(n => n.tier === 2));
  if (lower.some(l => l.length)) {
    const keep = await gradeBelowCheck(objectives.map((o, i) => ({ text: o.text, grade: o.grade ?? at[i]?.join(', ') ?? '', canvases: lower[i].map(n => n.p.entry) })));
    if (keep) lists.forEach((list, i) => { lists[i] = list.filter(n => n.tier !== 2 || keep[i].has(n.p.entry.id)); });
  }
  const offers = new Map<string, CanvasOffer>();
  objectives.forEach((o, i) => {
    const list = lists[i];
    // Preschool: K canvases only for an objective no PK canvas matched.
    const pk = at[i]?.[0] === 'PK' ? list.filter(n => isPreschoolCanvas(n.p.entry)) : [];
    for (const { p } of (pk.length ? pk : list).slice(0, run && pk.length ? PER_OBJECTIVE_PRESCHOOL : PER_OBJECTIVE)) {
      const offer = offers.get(p.entry.id) ?? { entry: p.entry, pilot: p.pilot, objectiveIds: [] };
      offer.objectiveIds.push(o.id);
      offers.set(p.entry.id, offer);
    }
  });
  let list = Array.from(offers.values());
  if (run) {
    // Every objective's easiest canvas before any objective's second; then the ones that only share the topic.
    const rank = new Map(list.map(c => [c, Math.min(...c.objectiveIds.map(id => list.filter(x => x.objectiveIds.includes(id)).indexOf(c)))]));
    const matched = [...list].sort((a, b) => rank.get(a)! - rank.get(b)!);
    const inPool = new Map(union.map(p => [p.entry.id, p]));
    const topic = Array.from(new Set(replies.flatMap(r => r?.topic ?? [])))
      .map(id => inPool.get(id))
      .filter((p): p is NonNullable<typeof p> => !!p && !offers.has(p.entry.id) && isPreschoolCanvas(p.entry));
    list = preschoolRun([...matched, ...topic.map(p => ({ entry: p.entry, pilot: p.pilot, objectiveIds: [], topicOnly: true }))]);
  }
  objectives.forEach((o, i) => remember(o.text, at[i], list.filter(c => c.objectiveIds.includes(o.id)).map(c => c.entry)));
  const said = list.map(c => `${c.entry.id}${c.pilot ? ' (pilot)' : ''} -> ${c.topicOnly ? 'topic' : c.objectiveIds.join(',')}`);
  console.log(`[canvasCandidates] ${union.length} canvases eligible in ${chunks.length} calls, offered: ${said.join('; ') || 'none'}`);
  return { canvases: run ? list : withTargeted(targeted, list) };
}
