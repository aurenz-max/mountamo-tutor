/**
 * The kit's item loop (USER 2026-11-08): write, look, revise. The second runner in the kit beside `runAuthor`, for
 * items assembled from the kit's surfaces (`surfaces.ts`) and displays (`displays.ts`).
 *
 *   1. One call writes every item of the session, so the author plans the set as a whole (tiers, surfaces, variety).
 *   2. Code reads each draft into an item: structure, computed difficulty, options in a shown order that is never the
 *      answer's order, and the item's own help and simplify levers (built and checked here, `buildSurfaceLevers`).
 *   3. Each item is run the way a child meets it (`look.ts`: a screenshot, a blind solve, code checks) and, while
 *      anything is wrong, sent back to the author with its screenshot and the problems, on its own branch of the
 *      conversation, all items in parallel. The best version of each item is kept.
 *   4. Items with a blocking problem left (broken structure, a code-detected shortcut, a blind solve that disagrees
 *      with the key) are dropped; advisory notes ship in the debug record.
 *
 * Any agent primitive whose items are surface items runs this; it supplies the prompt and the lesson, never a loop.
 */
import type { Content, Part } from '../aiProvider/aiTypes';
import { ai } from '../geminiClient';
import { priceCall } from '../spend/spendMeter';
import { startTrace, tallyDisplays, type KitTrace, type RunRecord } from './trace';
import { ALL_DISPLAYS, displayMenu, displayPrompt, displayText, readDisplay, sameState, withHighlight, type Display } from './displays';
import { SET_PROMPT, type Clause, type ControlSpec, type Derive, type SetGoal } from './setting';
import { evidencePlanAsk, evidencePrompt, readEvidence, unsupportedAct, type EvidenceRecord, type EvidenceSpec } from './evidence';
import { slotLevers, type DraftLever } from './levers';
import { Looker, lookAt, type Look } from './look';
import { FULL_REVIEW_ID, KIT_MODEL, REVIEW_VARIANTS, reviewVariant, type ReviewVariant } from './reviewVariants';
import {
  DATA_OPS, SURFACES, TIERS, difficultyOf, itemErrors, makeSolutions, shortcutChecks, shownOrder, statesAnswer,
  type DataAsk, type MakeGoal, type Surface, type SurfaceItem, type SurfaceOption, type Tier,
} from './surfaces';
import { readTeach } from './teachSurface';

type Args = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const arr = (v: unknown): Args[] => (Array.isArray(v) ? v : []).map(x => (x ?? {}) as Args);

// ── The capability, as the author reads it ──────────────────────────────────

/** The answer surfaces, one line each, as every author reads them. */
export const SURFACE_LIST = `- choose: pick the one right option (2-5 options).
- categorize: put each option into one of 2-3 categories (3-8 options).
- order: put the options in the right order (3-6 options).
- make: put pieces on a tray until they meet a goal (3-12 pieces, each an option card). Any set that meets the goal is right, and code finds them all. Use it when the child should build a thing and not pick one: an amount from coins, a number from base ten blocks, a total from number cards.
- point: the child taps one part of a picture (the board): a bar or a point on a chart, a row of a picture graph, an event on a timeline, a step in a flow, a place on a map, a level of a zoom, a living thing in a food web, a row of a table, a mark on a number line, a part of a cell (with no names on it, to ask which part does a job), a sentence of a passage (the claim, the evidence). No options. Use it when the answer is somewhere on a display and finding it there is the skill: which year the line crosses 300, which step comes before the pupa, which animal the hawk depends on. The prompt asks for what the part shows or does and never says the name written on it.
- set: the child changes a picture (the board) until a goal holds. Use it when the child should do the thing to a model and not pick a finished one: cut a shape into equal shares, set a clock, build a number from tens and ones, make an array, put a point on a number line, make a graph show something. For a topic about how something works (a machine, a force, a circuit, what a living thing needs, a recipe, a budget), the board is a system display: the child sets its parts and runs it.
- teach: the child explains an idea OUT LOUD to a character who has it wrong, and the tutor plays that character and judges the explanation on meaning. No cards. Use it when the objective asks the child to explain why or how, or when the evidence says "explain": the child must say the idea in their own words to make the character understand. You write the character (a first name), the wrong idea it holds in its own words (a real misconception from the lesson, or what must not earn credit), the idea the child must get across (ONE proposition, 4-16 words, true for what is shown), and 0-2 presses: what the character says back when the first try is thin ("But why not just count them all?"). The idea must not appear in the prompt, the presses or any text on screen: the character presses, it never tells. A display in stimulus gives both of them something to point at.`;

/**
 * What every author of surface items is told about the parts it can use. A primitive adds the lesson around it.
 * `without` hides displays from the author, so a bench can measure a display against the agent drawing it by hand.
 */
export const surfacePrompt = (without: readonly string[] = []) => `You assemble learning items from generic parts. For each item pick the parts that teach the objective best.

ANSWER SURFACES (what the child does):
${SURFACE_LIST}

${SET_PROMPT}

DISPLAYS (what the child sees). A display is an object {kind, ...}:
${displayPrompt(ALL_DISPLAYS, without)}
When a code-drawn display can show the content, use it, including inside option cards, rather than drawing it yourself: you write a few values and code draws it the same way every time.

AN ITEM: {
  tier: "easy"|"medium"|"hard",
  surface: "choose"|"categorize"|"order"|"make"|"set"|"point"|"teach",
  prompt: "what the tutor asks the child (never the answer)",
  teach: {character, holds, idea, presses: [..]}  (teach only; no options, no board),
  stimulus: [displays shown above the options, may be empty],
  options: [{id, label?, display?, value?}]  each option is a card: a label, a display, or both,
  categories: [names]  (categorize only),
  goal: {total, count}  (make only) what the tray must come to: the pieces' values add to total, there are exactly count pieces, or both. A piece's value is what its display shows (coins in cents, base ten, a ten frame) or the number in its "value",
  board, controls, goal, derive: (set only) see A SET ITEM above,
  board: (point only) one display with at least 3 named parts and no highlight; no options,
  asks: {op: "value"|"difference"|"sum"|"most"|"least", of: [part names as the display labels them]}  (choose only, when the answer is worked out from a bar graph, picture graph or chart above the cards: code works the answer out and checks your key card says it),
  key: point: the name of the right part, as its display names it | choose: option id | order: [option ids in order] | categorize: {optionId: category name} | make: none, code works out every set that meets the goal | set: none | teach: none, the idea is the key,
  misconceptions: {optionId (point: the name of a wrong part): "the wrong idea that leads a child to this option, said as a hint to look again; it never describes the right option"},
  help: {says: "what the tutor says", add_stimulus: [displays that show more: an example, a worked first step, or the same display again with its highlight set, which replaces it], highlight_cards: "a highlight value applied the same way to every card's display (optional)"},
  simplify: {says: "what the tutor says", remove_options: [ids]}  the same task with fewer cards; on a set item give board instead: the same board with part of the work already done; on a point item give board: the same board with fewer parts, the right one still on it; on a teach item give drop_presses: true: the character accepts a first clear try without pressing back,
  why: "why this item teaches the objective"
}

RULES:
- The child must use the skill to succeed: no answer in the prompt or labels, no option drawn differently or more carefully than the others, no odd one out, no order words (first, next, then) in what the child hears for an order item.
- Wrong options come from real misconceptions. Facts are true. Words suit the grade.
- Pictures must let a child tell the options apart by the feature that matters, at a glance.
- Difficulty comes from structure (closer wrong options, a misconception trap, more steps, a less familiar case), never from more reading.
- A help draws something new on screen (not only words: a text display does not count) and never says the answer or does the last step for the child. A simplify keeps the right answer and the task.
- Every item has a help and a simplify. A misconception hint names the wrong idea and never the right answer.
- A make item says its goal in the prompt (the total, and the number of pieces when there is one), gives more pieces than a right set needs, and includes pieces that tempt a wrong set. One card is one piece.
- A set item's prompt says what to make in the words of the lesson ("Cut the circle into 3 equal shares"). Its board starts short of the goal and never shows it, and nothing above the board shows a finished answer.
- A system board uses a real rule of the topic, and the item asks for a result ("Make the arm lift the rock"), never for a part's number. The prompt and the labels do not say which part to change or by how much.
- A teach item's prompt tells the child whom to help and what about ("Help Pip see why 8 + 5 is quick when you make ten"), never the idea. The character's wrong idea is a real misconception a child holds, not the idea with "not" in it. A press asks for more; it never hints at the idea.
- Vary the surfaces and displays across the session when the objective allows.`;

// ── Reading a draft ─────────────────────────────────────────────────────────

const displays = (v: unknown) => (Array.isArray(v) ? v : []).map(readDisplay).filter((d): d is Display => !!d);

export interface SurfaceDraft { item: SurfaceItem; help?: { says: string; add: Display[]; highlightCards?: string }; simplify?: { says: string; remove: string[]; board?: Display; /** teach: the character stops pressing back. */ dropPresses?: boolean }; why: string }

/** A draft as code reads it: the item (options in a shown order), its lever requests and its rationale. */
export function readDraft(raw: unknown, id: string, seed: number): SurfaceDraft {
  const a = (raw ?? {}) as Args;
  const options: SurfaceOption[] = arr(a.options).map(o => {
    const d = readDisplay(o.display);
    return { id: str(o.id), ...(str(o.label) ? { label: str(o.label) } : {}), ...(d ? { display: d } : {}), ...(typeof o.value === 'number' && Number.isFinite(o.value) ? { value: o.value } : {}) };
  });
  const surface = (SURFACES as readonly string[]).includes(str(a.surface)) ? str(a.surface) as Surface : 'choose';
  const g = (a.goal ?? {}) as Args;
  const goal: MakeGoal = { ...(typeof g.total === 'number' ? { total: g.total } : {}), ...(typeof g.count === 'number' ? { count: g.count } : {}) };
  const board = surface === 'set' || surface === 'point' ? readDisplay(a.board) : null;
  const n = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  const clause = (v: unknown): Clause | undefined => (typeof v === 'boolean' || n(v) ? v
    : v && typeof v === 'object' && (n((v as Args).min) || n((v as Args).max)) ? { ...(n((v as Args).min) ? { min: (v as Args).min as number } : {}), ...(n((v as Args).max) ? { max: (v as Args).max as number } : {}) } : undefined);
  const setGoal: SetGoal = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, clause(v)]).filter(([, v]) => v !== undefined)) as SetGoal;
  const controls: ControlSpec[] = arr(a.controls).filter(c => str(c.field)).map(c => ({
    field: str(c.field), ...(str(c.label) ? { label: str(c.label) } : {}),
    ...(Array.isArray(c.toggle) ? { toggle: c.toggle.filter(n) } : { ...(n(c.min) ? { min: c.min } : {}), ...(n(c.max) ? { max: c.max } : {}), ...(n(c.step) ? { step: c.step } : {}), ...(c.wrap === true ? { wrap: true } : {}) }),
  }));
  const paths = (v: unknown) => (Array.isArray(v) ? v.map(String) : undefined);
  const derive: Derive = Object.fromEntries(Object.entries((a.derive ?? {}) as Args).map(([k, v]) => [k, { ...(paths((v as Args)?.sum) ? { sum: paths((v as Args).sum) } : {}), ...(paths((v as Args)?.diff) ? { diff: paths((v as Args).diff) } : {}) }]));
  const teach = surface === 'teach' ? readTeach(a.teach) : undefined;
  const ask = (a.asks ?? {}) as Args;
  const asks: DataAsk | undefined = surface === 'choose' && (DATA_OPS as readonly string[]).includes(str(ask.op))
    ? { op: str(ask.op) as DataAsk['op'], of: (Array.isArray(ask.of) ? ask.of : []).map(String).filter(x => x.trim()) } : undefined;
  const key = surface === 'make' ? [] : surface === 'set' ? '' : surface === 'teach' ? (teach?.idea ?? '')
    : surface === 'order' ? (Array.isArray(a.key) ? a.key.map(String) : [])
    : surface === 'categorize' ? Object.fromEntries(Object.entries((a.key ?? {}) as Args).map(([k, v]) => [k, String(v)]))
    : String(a.key ?? '').trim();
  const misconceptions = Object.fromEntries(Object.entries((a.misconceptions ?? {}) as Args).map(([k, v]) => [k, str(v)]).filter(([, v]) => v));
  const base: SurfaceItem = {
    id, surface, prompt: str(a.prompt), stimulus: displays(a.stimulus), options,
    ...(surface === 'categorize' ? { categories: (Array.isArray(a.categories) ? a.categories : []).map(String) } : {}),
    ...(surface === 'make' ? { goal } : {}),
    ...(surface === 'set' ? { ...(board ? { board } : {}), ...(controls.length ? { controls } : {}), ...(Object.keys(derive).length ? { derive } : {}), setGoal } : {}),
    ...(surface === 'point' && board ? { board } : {}),
    ...(surface === 'teach' && teach ? { teach } : {}),
    key, ...(Object.keys(misconceptions).length ? { misconceptions } : {}), ...(asks ? { asks } : {}),
    tier: (TIERS as readonly string[]).includes(str(a.tier)) ? str(a.tier) as Tier : 'medium',
    difficulty: { band: 'easy', score: 0, reasons: [] },
  };
  const item = settle(base, seed);
  const h = (a.help ?? {}) as Args, s = (a.simplify ?? {}) as Args;
  return {
    item,
    ...(str(h.says) ? { help: { says: str(h.says), add: displays(h.add_stimulus), ...(str(h.highlight_cards) ? { highlightCards: str(h.highlight_cards) } : {}) } } : {}),
    ...(str(s.says) ? { simplify: { says: str(s.says), remove: (Array.isArray(s.remove_options) ? s.remove_options : []).map(String), ...(readDisplay(s.board) ? { board: readDisplay(s.board)! } : {}), ...(s.drop_presses === true ? { dropPresses: true } : {}) } } : {}),
    why: str(a.why),
  };
}

/** Options in their shown order, a make item's key from the solver (I4), and the difficulty computed from structure. */
function settle(drafted: SurfaceItem, seed: number): SurfaceItem {
  const item = drafted.surface === 'make' ? { ...drafted, key: makeSolutions(drafted)[0] ?? [] } : drafted;
  const ok = !itemErrors({ ...item, difficulty: item.difficulty }).length;
  const shown = ok ? shownOrder(item, seed) : item.options;
  const out = { ...item, options: shown };
  return { ...out, difficulty: difficultyOf(out) };
}

// ── Levers (I13): authored with the item, built and checked by code ─────────

/** The item with a help drawn: a display in the same state as one on screen replaces it; a card highlight lights every card alike. */
function applyHelp(item: SurfaceItem, help: NonNullable<SurfaceDraft['help']>): SurfaceItem {
  const stimulus = [...item.stimulus];
  for (const added of help.add) {
    const same = stimulus.findIndex(d => sameState(d, added));
    if (same >= 0) stimulus[same] = added; else stimulus.push(added);
  }
  const options = help.highlightCards
    ? item.options.map(o => { const lit = o.display && withHighlight(o.display, help.highlightCards!); return lit ? { ...o, display: lit } : o; })
    : item.options;
  return { ...item, stimulus, options };
}

/** The item's help and simplify levers, each a changed item; a lever that fails its check is dropped with a reason. */
export function buildSurfaceLevers(d: SurfaceDraft, seed: number): { levers: DraftLever<SurfaceItem>[]; refused: string[] } {
  const { item } = d;
  const levers: DraftLever<SurfaceItem>[] = [], refused: string[] = [];
  if (!d.help) refused.push('help: none written. Every item has a help that draws something new');
  if (!d.simplify) refused.push('simplify: none written. Every item has a simplify: the same task, one step simpler');
  if (d.help) {
    const helped = applyHelp(item, d.help);
    const extra = shortcutChecks(helped).filter(f => !shortcutChecks(item).includes(f));
    // A text display is words, not a drawing (review 11-08: 4 of 8 helps only added text, and 3 of those gave the key).
    const screen = (x: SurfaceItem) => JSON.stringify([x.stimulus.filter(s => s.kind !== 'text'), x.options.map(o => o.display), x.board]);
    const leak = statesAnswer(item, [d.help.says, ...d.help.add.map(displayText)].join(' . '));
    if (leak) refused.push(`help: ${leak}. A help shows more of the picture; the child still does the last step`);
    else if (screen(helped) === screen(item)) refused.push(d.help.add.some(s => s.kind === 'text') ? 'help: it only adds words; draw something (a display, a highlight, a worked first step)' : 'help: it adds nothing to the screen');
    else if (itemErrors(helped).length) refused.push(`help: ${itemErrors(helped)[0]}`);
    else if (extra.length) refused.push(`help: ${extra[0]}`);
    else levers.push({ kind: 'help', when: 'the learner misses once or is stuck', says: d.help.says, item: { ...helped, difficulty: difficultyOf(helped) } });
  }
  if (d.simplify) {
    const drop = new Set(d.simplify.remove);
    let simpler: SurfaceItem = { ...item, options: item.options.filter(o => !drop.has(o.id)) };
    if (item.surface === 'order') simpler = { ...simpler, key: (item.key as string[]).filter(id => !drop.has(id)) };
    // make: the goal stays; `settle` solves the smaller tray again, and a tray no set of which works is refused below.
    if (item.surface === 'categorize') simpler = { ...simpler, key: Object.fromEntries(Object.entries(item.key as Record<string, string>).filter(([id]) => !drop.has(id))) };
    if (item.misconceptions) simpler = { ...simpler, misconceptions: Object.fromEntries(Object.entries(item.misconceptions).filter(([id]) => !drop.has(id))) };
    // set: the simpler item is the same goal from a board with part of the work done; the checks below are the same.
    if ((item.surface === 'set' || item.surface === 'point') && d.simplify.board) simpler = { ...item, board: d.simplify.board };
    // teach: the same idea to the same character, who now accepts a first clear try (no presses), which the difficulty counts.
    if (item.surface === 'teach' && item.teach && d.simplify.dropPresses) simpler = { ...item, teach: { ...item.teach, presses: [] } };
    simpler = settle(simpler, seed + 7);
    if (item.surface === 'choose' && drop.has(item.key as string)) refused.push('simplify: it removes the right answer');
    else if (item.surface === 'set' && !d.simplify.board) refused.push('simplify: on a set item it gives a board with part of the work done');
    else if (item.surface === 'point' && !d.simplify.board) refused.push('simplify: on a point item it gives the same board with fewer parts');
    else if (item.surface === 'teach' && !(d.simplify.dropPresses && item.teach?.presses.length)) refused.push('simplify: on a teach item it gives drop_presses: true, and the item needs a press to drop');
    else if (item.surface !== 'set' && item.surface !== 'point' && item.surface !== 'teach' && !drop.size) refused.push('simplify: it removes nothing');
    else if (itemErrors(simpler).length) refused.push(`simplify: ${itemErrors(simpler)[0]}`);
    else if (simpler.difficulty.score >= item.difficulty.score) refused.push('simplify: it is not easier by the computed difficulty');
    else if (item.surface === 'make' && shortcutChecks(simpler).some(f => !shortcutChecks(item).includes(f))) refused.push(`simplify: ${shortcutChecks(simpler).find(f => !shortcutChecks(item).includes(f))}`);
    else if (statesAnswer(item, d.simplify.says)) refused.push(`simplify: what the tutor says ${statesAnswer(item, d.simplify.says)!.replace(/^it /, '')}`);
    else levers.push({ kind: 'simplify', when: 'the learner misses twice', says: d.simplify.says, item: simpler });
  }
  return { levers, refused };
}

// ── The loop ────────────────────────────────────────────────────────────────

export interface ItemLoopSpec {
  tag: string;
  /** The whole author prompt: `SURFACE_PROMPT` plus the lesson. */
  prompt: string;
  /** The child's grade in words, for the blind solver ("grade 2"). */
  grade: string;
  /** One tier per item, in order. */
  tiers: Tier[];
  /** Revise rounds after the first look (default 2). */
  rounds?: number;
  /** Ship what passes by this time. */
  hardMs?: number;
  /** Fewer passing items than this fails the run. */
  minItems: number;
  idPrefix: string;
  seed: number;
  /** The evidence the lesson must collect: the blind reader judges every item against it (`evidence.ts`). */
  evidence?: EvidenceSpec;
  /** The objective in words. With no `evidence`, the loop plans a spec from it first, so a lesson is never without one. */
  objective?: string;
  /** Displays hidden from the author for a bench: they are left out of what the run record says was offered. */
  hiddenDisplays?: readonly string[];
}

export interface LoopItem { item: SurfaceItem; levers: DraftLever<SurfaceItem>[]; why: string; look: Omit<Look, 'png'>; rounds: number; refusedLevers: string[] }
export interface ItemLoopResult { title: string; idea: string; items: LoopItem[]; debug: Args }

const MODEL = KIT_MODEL;

interface Generated { json: Args; content: Content; seconds: number; tokens: number; outputTokens: number; thinkingTokens: number; costUsd: number; served?: string }

async function gen(contents: Content[], trace: KitTrace): Promise<Generated> {
  const started = Date.now();
  const res = await ai.models.generateContent({ model: MODEL, contents, config: { responseMimeType: 'application/json' } });
  const costUsd = priceCall(res.usageMetadata);
  trace.addCost(costUsd);
  const json = JSON.parse(res.text ?? '{}') as Args;
  const usage = res.usageMetadata;
  return {
    json, content: res.candidates?.[0]?.content ?? { role: 'model', parts: [{ text: res.text ?? '' }] },
    seconds: Math.round((Date.now() - started) / 1000), tokens: usage?.totalTokenCount ?? 0, outputTokens: usage?.candidatesTokenCount ?? 0, thinkingTokens: usage?.thoughtsTokenCount ?? 0, costUsd, served: res.modelVersion,
  };
}

// An evidence gap outweighs two other notes: between two clean versions, keep the one whose right answer earns credit.
const rank = (l: Look, notes: readonly string[] = []) => l.blocking.length * 10 + l.advisory.length + notes.length + (l.advisory.some(a => a.startsWith('evidence: ')) ? 2 : 0);

/**
 * What code sends back besides the look (review 11-08 items 2 and 3): levers it refused, and a computed band off the tier
 * asked for. Both go to the author while rounds and time last; neither drops an item (I6: a tier miss never stops a lesson).
 */
export function draftNotes(d: SurfaceDraft, aim: Tier, seed: number): string[] {
  const { refused } = buildSurfaceLevers(d, seed);
  const { band, score, reasons } = d.item.difficulty;
  const tier = band === aim ? [] : [`tier: you were asked for ${aim}; code scores this item ${band} (${score}: ${reasons.join(', ') || 'nothing adds difficulty'}). ${band === 'easy' || (band === 'medium' && aim === 'hard') ? 'Make it harder through structure: closer wrong options, a misconception trap, one more step, a less familiar case' : 'Make it easier through structure: fewer or plainer options, one step, a familiar case'}; never through more reading.`];
  return [...refused.map(r => `lever: ${r}`), ...tier];
}
const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** One look in a sentence: what ran, what the solver did, how many problems and the first of them. */
function lookLine(l: Look): string {
  if (l.solved.skipped) {
    const shot = l.png ? `screenshot ${l.shotSeconds}s` : 'no screenshot';
    return `${shot}, no solver. ${l.blocking.length ? `${l.blocking.length} blocking. First: ${l.blocking[0]}` : 'Code checks pass.'}`;
  }
  if (!l.shotSeconds && !l.solveSeconds) return `broken structure, not shown to the solver: ${l.blocking[0]}`;
  const how = l.png ? `screenshot ${l.shotSeconds}s, solve ${l.solveSeconds}s` : `no browser, solved from words in ${l.solveSeconds}s`;
  const solver = l.solved.error ? `the solver failed, so this item has no independent check (${l.solved.error})` : l.agree ? 'solver agreed with the key' : 'solver disagreed with the key';
  const problems = l.blocking.length + l.advisory.length;
  if (!problems) return `${how}. ${solver}. No problems.`;
  return `${how}. ${solver}. ${l.blocking.length} blocking, ${l.advisory.length} advisory. First: ${l.blocking[0] ?? l.advisory[0]}`;
}

interface Written { history: Content[]; drafts: Args[]; title: string; idea: string; costUsd: number; served?: string }

/** A lesson with no spec gets one planned from its objective: the author is told it and the reader holds every item to it. */
async function withEvidence(spec: ItemLoopSpec, trace: KitTrace): Promise<ItemLoopSpec> {
  if (spec.evidence || !spec.objective) return spec;
  try {
    const planned = readEvidence((await gen([{ role: 'user', parts: [{ text: evidencePlanAsk(spec.objective, spec.grade) }] }], trace)).json);
    if (!planned) { trace.say('write', 'no evidence spec could be planned; the author picks any surface', { level: 'warn' }); return spec; }
    trace.say('write', `evidence planned from the objective: ${planned.act}, credit when ${planned.credit}`);
    return { ...spec, evidence: planned, prompt: `${spec.prompt}\n\n${evidencePrompt(planned)}` };
  } catch (e) {
    trace.say('write', `evidence planning failed, the author picks any surface: ${messageOf(e)}`, { level: 'warn' });
    return spec;
  }
}

/** The first write has no earlier draft to fall back on, so one malformed reply gets one more try instead of ending the session. */
async function genFirstWrite(ask: string, trace: KitTrace): Promise<Generated> {
  try {
    return await gen([{ role: 'user', parts: [{ text: ask }] }], trace);
  } catch (e) {
    if (!(e instanceof SyntaxError)) throw e;
    trace.say('write', `the reply was not valid JSON (${e.message}); asking once more`, { level: 'warn' });
    return gen([{ role: 'user', parts: [{ text: `${ask}\n\nYour last reply could not be parsed (${e.message}). Reply with strict JSON: every key in double quotes, no trailing commas.` }] }], trace);
  }
}

/** The one call that writes every item of the session. */
async function writeItems(spec: ItemLoopSpec, trace: KitTrace): Promise<Written> {
  const ask = `${spec.prompt}\n\nWrite ${spec.tiers.length} items, in this order of tiers: ${spec.tiers.join(', ')}.\nReturn JSON: {"title": "a short friendly title for the session", "idea": "the one idea, in a sentence", "items": [item, ...]}`;
  const history: Content[] = [{ role: 'user', parts: [{ text: ask }] }];
  trace.say('write', `the author is writing ${spec.tiers.length} items (${spec.tiers.join(', ')})`);
  const first = await genFirstWrite(ask, trace);
  history.push(first.content);
  const drafts = arr(first.json.items);
  if (!drafts.length) throw new Error(`${spec.tag}: the author wrote no items`);
  trace.say('write', `wrote ${drafts.length} items in ${first.seconds}s (${first.tokens} tokens: ${first.outputTokens} output, ${first.thinkingTokens} thinking)`);
  return { history, drafts, title: str(first.json.title) || 'Practice', idea: str(first.json.idea), costUsd: first.costUsd, served: first.served };
}

function selfReviewAsk(itemNo: number, tier: Tier, grade: string, problems: string[]): string {
  return `Here is item ${itemNo} as the child will see it.${problems.length ? ` Code checks found:\n${problems.map(p => `- ${p}`).join('\n')}\n` : ''}
Look at it as a ${grade} child would. Can the child tell the options apart by the feature that matters? Do the words match the picture? Could the child get it right without the skill? Is anything false or unreadable?
If nothing needs changing, return JSON {"unchanged": true}. Otherwise revise this one item, keep its tier (${tier}), and return JSON: one item.`;
}

interface ReviewCtx { spec: ItemLoopSpec; written: Written; variant: ReviewVariant; trace: KitTrace; looker: Looker; started: number; prefix: string }

/** Look at every written item and revise it as the variant says; each item on its own branch, all in parallel. */
async function reviewItems({ spec, written, variant, trace, looker, started, prefix }: ReviewCtx): Promise<ItemLoopResult> {
  const hardMs = spec.hardMs ?? 140_000;
  const rounds = spec.rounds ?? 2;
  const say: KitTrace['say'] = (stage, text, opts) => trace.say(stage, `${prefix}${text}`, opts);
  const tooLate = () => Date.now() - started >= hardMs - 60_000;
  const problemsOf = (l: Look) => [...l.blocking, ...l.advisory];

  const runOne = async (raw: Args, n: number): Promise<LoopItem & { blocking: string[]; seconds: number; costUsd: number; changed: boolean; tierMiss: boolean }> => {
    const id = `${spec.idPrefix}-${n + 1}`;
    const itemNo = n + 1;
    const itemStarted = Date.now();
    let itemCost = 0;
    const lookNow = async (item: SurfaceItem, what: string): Promise<Look> => {
      say('look', `${what} (${item.surface}, ${item.tier})`, { item: itemNo });
      const seen = await lookAt(item, { grade: spec.grade, looker, plan: variant.look, ...(spec.evidence ? { evidence: spec.evidence } : {}) });
      trace.addCost(seen.costUsd);
      itemCost += seen.costUsd;
      say('look', lookLine(seen), { item: itemNo, level: seen.blocking.length || seen.solved.error ? 'warn' : 'info' });
      return seen;
    };
    // The tier is the lesson's, never the author's label: a draft that relabels itself still answers to the tier asked for.
    const aim = spec.tiers[n] ?? 'medium';
    const leverSeed = spec.seed + n * 31;
    let draft = readDraft({ ...raw, tier: aim }, id, spec.seed + n * 31);
    const firstDraft = draft;
    let look = await lookNow(draft.item, 'first look');
    let notes = draftNotes(draft, aim, leverSeed);
    let best = { draft, look, notes };
    let used = 0;
    let selfReviewOwed = variant.selfReview;
    const branch: Content[] = [...written.history];
    // A revise round (one author call, one look) takes 30-60 s: start one only while it can finish inside the budget.
    // An item that cannot run gets one round even past the budget: a slow first write (4 drawn models took 219 s on
    // 11-09) otherwise drops every item for a fault one revision fixes.
    while (variant.revise && used < rounds && (problemsOf(look).length + notes.length || selfReviewOwed) && (!tooLate() || (used === 0 && look.blocking.length > 0))) {
      used++;
      const problems = [...problemsOf(look), ...notes];
      const parts: Part[] = [{ text: selfReviewOwed
        ? selfReviewAsk(itemNo, draft.item.tier, spec.grade, problems)
        : `Here is item ${itemNo} as the child sees it, with what the checks found:\n${problems.map(p => `- ${p}`).join('\n')}\nRevise this one item so every problem is gone. Keep its tier (${draft.item.tier}). Return JSON: one item.` }];
      if (look.png) parts.push({ inlineData: { mimeType: 'image/png', data: look.png.toString('base64') } });
      branch.push({ role: 'user', parts });
      say('revise', selfReviewOwed ? `round ${used} of ${rounds}: the author is checking its own screenshot` : `round ${used} of ${rounds}: the author is revising ${problems.length} problem(s)`, { item: itemNo });
      selfReviewOwed = false;
      let next: Generated;
      try { next = await gen(branch, trace); } catch (e) {
        say('revise', `round ${used} failed, keeping the best version so far: ${messageOf(e)}`, { item: itemNo, level: 'warn' });
        break;
      }
      itemCost += next.costUsd;
      if (next.json.unchanged === true) {
        say('revise', `round ${used}: the author found nothing to change (${next.seconds}s)`, { item: itemNo });
        break;
      }
      branch.push(next.content);
      const raw2 = (next.json.items ? arr(next.json.items)[0] : next.json) ?? {};
      draft = readDraft({ ...raw2, tier: aim }, id, spec.seed + n * 31 + used * 101);
      say('revise', `round ${used} written in ${next.seconds}s`, { item: itemNo });
      look = await lookNow(draft.item, `look after round ${used}`);
      notes = draftNotes(draft, aim, leverSeed);
      if (rank(look, notes) <= rank(best.look, best.notes)) best = { draft, look, notes };
    }
    if (variant.revise && used < rounds && (problemsOf(look).length + notes.length || selfReviewOwed) && tooLate()) {
      say('revise', `stopped after ${used} round(s): no time left for another inside the ${Math.round(hardMs / 1000)}s budget`, { item: itemNo, level: 'warn' });
    }
    const { levers, refused } = buildSurfaceLevers(best.draft, leverSeed);
    const { png: _png, ...seen } = best.look;
    const itemSeconds = Math.round((Date.now() - itemStarted) / 1000);
    if (best.look.blocking.length) say('item', `dropped after ${used} round(s): ${best.look.blocking[0]}`, { item: itemNo, level: 'error' });
    else say('item', `kept after ${used} round(s), ${levers.length} lever(s), ${best.look.advisory.length} advisory note(s) left, ${itemSeconds}s`, { item: itemNo });
    return { item: best.draft.item, levers, why: best.draft.why, look: seen, rounds: used, refusedLevers: refused, blocking: best.look.blocking, seconds: itemSeconds, costUsd: itemCost, changed: best.draft !== firstDraft, tierMiss: best.draft.item.difficulty.band !== aim };
  };

  const all = await Promise.all(written.drafts.map((d, n) => runOne(d, n)));
  const kept = all.filter(x => !x.blocking.length);
  if (kept.length < spec.minItems) {
    throw new Error(`${spec.tag}: only ${kept.length} of ${all.length} items passed (${all.filter(x => x.blocking.length).map(x => `${x.item.id}: ${x.blocking[0]}`).join('; ')})`);
  }
  // What this setting costs on its own: the shared first write plus its own looks and revisions.
  const costUsd = written.costUsd + all.reduce((sum, x) => sum + x.costUsd, 0);
  const seconds = Math.round((Date.now() - started) / 1000);
  say('run', `kept ${kept.length} of ${all.length} items in ${seconds}s, about $${costUsd.toFixed(2)}`);
  const run: RunRecord = {
    author: spec.tag, loop: 'item', seconds, costUsd: +costUsd.toFixed(4), items: kept.length, rounds: all.reduce((n, x) => n + x.rounds, 0),
    look: { ran: true, looked: all.length, unread: all.filter(x => x.look.solved.error).length, screenshots: all.filter(x => x.look.shotSeconds > 0).length, problems: kept.reduce((n, x) => n + x.look.advisory.length, 0) },
    displays: {
      offered: displayMenu(ALL_DISPLAYS).filter(k => !spec.hiddenDisplays?.includes(k)),
      used: tallyDisplays(kept.flatMap(x => [...x.item.stimulus, ...x.item.options.map(o => o.display), x.item.board])),
    },
  };
  const gaps = kept.flatMap(x => (x.look.evidenceGap ? [{ id: x.item.id, gap: x.look.evidenceGap }] : []));
  const evidence: EvidenceRecord | undefined = spec.evidence
    ? { spec: spec.evidence, items: kept.length, met: kept.length - gaps.length, gaps, unsupported: unsupportedAct(spec.evidence) } : undefined;
  if (evidence) say('run', `evidence: ${evidence.met} of ${evidence.items} items collect it${evidence.unsupported ? `; ${evidence.unsupported}` : ''}`, { level: evidence.met ? 'info' : 'warn' });
  const debug: Args = {
    run,
    ...(evidence ? { evidence } : {}),
    variant: variant.id,
    model: { requested: MODEL, served: written.served },
    seconds,
    costUsd: +costUsd.toFixed(4),
    items: all.map(x => ({ id: x.item.id, surface: x.item.surface, tier: x.item.tier, computed: x.item.difficulty.band, tierMiss: x.tierMiss, solver: x.look.solved.difficulty,
      rounds: x.rounds, changed: x.changed, kept: !x.blocking.length, blocking: x.blocking, advisory: x.look.advisory, ...(x.look.evidenceGap !== undefined ? { evidenceGap: x.look.evidenceGap } : {}), refusedLevers: x.refusedLevers, drawnByHand: drawnByHand(x.item),
      seconds: x.seconds, costUsd: +x.costUsd.toFixed(4), ...(x.look.solved.error ? { solverError: x.look.solved.error } : {}) })),
    events: prefix ? trace.events.filter(e => e.text.startsWith(prefix)) : trace.events,
  };
  return { title: written.title, idea: written.idea, items: kept, debug };
}

export async function runItemLoop(given: ItemLoopSpec): Promise<ItemLoopResult> {
  const started = Date.now();
  const trace = startTrace(given.tag);
  const looker = new Looker();
  try {
    const spec = await withEvidence(given, trace);
    const written = await writeItems(spec, trace);
    return await reviewItems({ spec, written, variant: reviewVariant(FULL_REVIEW_ID)!, trace, looker, started, prefix: '' });
  } catch (e) {
    trace.say('run', `failed after ${trace.seconds}s, about $${trace.costUsd.toFixed(2)}: ${messageOf(e)}`, { level: 'error' });
    throw e;
  } finally {
    await looker.close();
  }
}

export interface BenchRun { id: string; label: string; result?: ItemLoopResult; error?: string }

/** One first write, then each review setting on those same drafts, so the settings differ only in their review. */
export async function runItemBench(given: ItemLoopSpec, variantIds: readonly string[]): Promise<BenchRun[]> {
  const started = Date.now();
  const trace = startTrace(given.tag);
  const looker = new Looker();
  const variants = REVIEW_VARIANTS.filter(v => variantIds.includes(v.id));
  if (!variants.length) throw new Error(`${given.tag}: no known review setting in ${variantIds.join(', ')}`);
  try {
    const spec = await withEvidence(given, trace);
    const written = await writeItems(spec, trace);
    const runs = await Promise.all(variants.map(async (variant): Promise<BenchRun> => {
      const prefix = `[${variant.id}] `;
      try {
        return { id: variant.id, label: variant.label, result: await reviewItems({ spec, written, variant, trace, looker, started, prefix }) };
      } catch (e) {
        trace.say('run', `${prefix}failed: ${messageOf(e)}`, { level: 'error' });
        return { id: variant.id, label: variant.label, error: messageOf(e) };
      }
    }));
    trace.say('run', `bench finished: ${variants.length} settings on one first draft in ${trace.seconds}s, about $${trace.costUsd.toFixed(2)} in all`);
    return runs;
  } finally {
    await looker.close();
  }
}

/** Every picture on an item the author drew by hand (roadmap AD-2): which displays to build next comes from this. */
export const drawnByHand = (item: SurfaceItem) =>
  [...item.stimulus, ...item.options.map(o => o.display)].flatMap(d => (d?.kind === 'svg' ? [{ what: d.name ?? 'not named', chars: d.svg.length }] : []));

/** The shipped levers of an item: the kit's fixed slots, each lever item given its own id. */
export const shipLevers = (item: SurfaceItem, levers: readonly DraftLever<SurfaceItem>[]) =>
  slotLevers(levers, (le, slot) => ({ ...le, id: `${item.id}-${slot}` }));
