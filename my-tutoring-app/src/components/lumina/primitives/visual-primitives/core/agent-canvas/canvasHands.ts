/**
 * What a child's hands did on a canvas, for the play note (`preschool-play/playNotes.ts`).
 *
 * Most canvases never say when a pick was wrong: the piece goes back and the child tries again, so the evaluation only
 * ever sees the pick that worked. The host can still tell. Each problem carries its author's own right play (`proof`),
 * and the page posts every tap and drag with the names of the things touched. A pick is wrong when
 *   - the canvas says so itself (`lumina.event('wrong-try')`), or Check was pressed on a canvas that is not right;
 *   - the right play taps one thing of a kind (`thing-bath`), the child tapped another (`thing-ball`), and the goal
 *     was not met;
 *   - the right play has one drag, the child dropped a piece of that kind, the picture changed, and the goal was not met.
 *   - the right play has several drags of one kind of piece, each piece is a different named thing, the canvas's goal names the
 *     ones that belong, and the child dropped another one of that kind (a dog in the basket for sun).
 * The last three count only when the author's own wrong play (`miss`) goes wrong the same way, so a free choice, like
 * which nose a monster gets, is never called wrong. On any other canvas (several taps or drags that can go in any order) a wrong pick cannot be told, and the watcher says so
 * (`tellsWrongPicks`) instead of guessing; `moves` beside `needed` is still a fact.
 */
import type { CanvasAct } from '../../../../service/agent-kit/canvas/CanvasFrame';
import type { PlayStep } from '../../../../service/agent-kit/canvas/stage';

/** `thing-bath` and `thing-2` are both a `thing`. An id with one part is its own kind. */
const kindOf = (id: string) => id.replace(/[-_][^-_]+$/, '');
const nameOf = (target?: string) => (target?.startsWith('#') ? target.slice(1) : undefined);

/** The author's right play and wrong play of one problem. */
export interface CanvasPlays { proof: readonly PlayStep[]; miss: readonly PlayStep[]; goal?: string; params?: Record<string, unknown> }
interface PickRule { tapKinds: Map<string, string>; dragKind?: string; /** Of `dragKind`, the pieces that belong, when several do. */ belong?: Set<string> }

const tapsOf = (steps: readonly PlayStep[]) =>
  Array.from(new Set(steps.filter(s => s.do === 'click').map(s => nameOf(s.target)).filter((t): t is string => !!t)));

/** The pieces that belong, on a canvas that sorts named things: the things of `kind` are all different, and the goal says which are in. */
function belonging({ proof, miss, goal, params }: CanvasPlays): { kind: string; ids: Set<string> } | null {
  const pieces = (steps: readonly PlayStep[]) => steps.filter(s => s.do === 'drag').map(s => nameOf(s.target));
  const right = pieces(proof), kinds = new Set(right.map(id => id && kindOf(id)));
  if (right.length < 2 || right.some(id => !id) || kinds.size !== 1 || new Set(proof.filter(s => s.do === 'drag').map(s => s.to)).size !== 1) return null;
  const [kind] = Array.from(kinds) as string[], ids = new Set(right as string[]);
  if (!pieces(miss).some(id => id && kindOf(id) === kind && !ids.has(id))) return null;
  const at = (id: string) => Number(/\d+$/.exec(id)?.[0] ?? NaN);
  const named = Object.values(params ?? {}).some(list => {
    const names = Array.isArray(list) ? list.map(x => (x as { name?: unknown } | null)?.name) : [];
    return names.length > ids.size && names.every(n => typeof n === 'string' && n) && new Set(names).size === names.length
      && Array.from(ids).every(id => { const n = names[at(id)]; return typeof n === 'string' && new RegExp(`\\b${n}s?\\b`, 'i').test(goal ?? ''); });
  });
  return named ? { kind, ids } : null;
}

function pickRule(plays: CanvasPlays): PickRule {
  const { proof, miss } = plays;
  const taps = tapsOf(proof), missTaps = tapsOf(miss);
  const kinds = taps.map(kindOf);
  const tapKinds = new Map(taps.filter(t => kinds.filter(k => k === kindOf(t)).length === 1 && kindOf(t) !== t
    && missTaps.some(m => m !== t && kindOf(m) === kindOf(t))).map(t => [kindOf(t), t]));
  const drags = proof.filter(s => s.do === 'drag');
  const piece = drags.length === 1 && drags[0].to && miss.some(s => s.do === 'drag') ? nameOf(drags[0].target) : undefined;
  const sort = piece ? null : belonging(plays);
  return { tapKinds, ...(piece ? { dragKind: kindOf(piece) } : sort ? { dragKind: sort.kind, belong: sort.ids } : {}) };
}

/** Taps and drags in the right play. 0 when it is drawn, held, typed or said: those have no count to compare. */
export const movesNeeded = (proof: readonly PlayStep[]): number =>
  proof.every(s => s.do === 'click' || s.do === 'drag' || s.do === 'wait') ? proof.filter(s => s.do !== 'wait').length : 0;

/** `friendWears` -> `friend wears`. */
const plain = (key: string) => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').toLowerCase();
const show = (v: unknown): string => (Array.isArray(v) ? v.map(show).join(', ') : typeof v === 'object' && v ? '' : String(v));

/** What the child picked, in words: the first fact on the canvas that the pick changed, or the picked thing's own name. */
export function pickWords(before: unknown, after: unknown, id: string | null): string {
  if (after && typeof after === 'object' && !Array.isArray(after)) {
    const was = (before ?? {}) as Record<string, unknown>;
    for (const [k, v] of Object.entries(after as Record<string, unknown>)) {
      if (JSON.stringify(was[k]) === JSON.stringify(v)) continue;
      // Of a list, only the part that is new.
      const now = Array.isArray(v) && Array.isArray(was[k]) ? v.filter(x => !(was[k] as unknown[]).some(y => show(y) === show(x))) : v;
      const words = show(now);
      if (words && !/^(true|false|yes|no|none|\d+)$/.test(words)) return `${plain(k)}: ${words}`.slice(0, 120);
    }
  }
  const name = id?.replace(/^.*[-_]/, '') ?? '';
  return /^[a-z]{2,}$/i.test(name) ? name.toLowerCase() : 'another one';
}

/** After a move, how long the canvas has to show that its goal is met. */
const SETTLE_MS = 700;

/** Whether a wrong pick can be told on this problem when the canvas says nothing itself. */
export function tellsWrongPicks(plays: CanvasPlays): boolean {
  const rule = pickRule(plays);
  return rule.tapKinds.size > 0 || !!rule.dragKind;
}

export interface HandsWatch {
  scene(facts: unknown): void;
  goal(met: boolean): void;
  act(act: CanvasAct): void;
  /** The canvas said a pick was wrong. */
  said(what: string): void;
  /** Check was pressed on a canvas that is not right. */
  missed(): void;
  stop(): void;
}

/** `onWrong` also gets the id of the picked thing, when the pick was told by its id, and whether the child pressed Check. */
export function watchHands(plays: CanvasPlays, onWrong: (what: string, id?: string, pressed?: boolean) => void): HandsWatch {
  const rule = pickRule(plays), { proof } = plays;
  // The author waits after the last move for as long as the canvas needs to answer it.
  const tail = proof.slice(proof.findLastIndex(s => s.do !== 'wait') + 1).reduce((ms, s) => ms + (s.ms ?? 0), 0);
  const settle = Math.max(SETTLE_MS, tail + 300);
  let scene: unknown = null, met = false;
  /** The move being judged. `told`: its wrong pick is already recorded. */
  let open: { id: string | null; before: unknown; drag: boolean } | null = null;
  let told = false;
  /** Wrong pieces still where the child put them: the next drag of one takes it away again. */
  const wrongThere = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const wrong = (what: string, id?: string, pressed = false) => { if (!told) { told = true; onWrong(what, id, pressed); } };
  const judge = () => {
    clearTimeout(timer);
    const move = open;
    open = null;
    if (!move || met) return;
    if (move.drag && JSON.stringify(move.before) === JSON.stringify(scene)) return; // a drag that landed nowhere is no pick
    if (move.drag && move.id) wrongThere.add(move.id);
    wrong(pickWords(move.before, scene, move.id), move.id ?? undefined);
  };
  return {
    scene(facts) { scene = facts; },
    goal(now) { met = now; },
    act(a) {
      judge();
      told = false;
      if (!a.id) return;
      const right = rule.tapKinds.get(kindOf(a.id));
      const picks = a.type === 'tap' ? !!right && right !== a.id : !!rule.dragKind && kindOf(a.id) === rule.dragKind;
      if (!picks || (a.type === 'drop' && (wrongThere.delete(a.id) || rule.belong?.has(a.id)))) return;
      open = { id: a.id, before: scene, drag: a.type === 'drop' };
      timer = setTimeout(judge, settle);
    },
    said(what) { wrong(what); },
    missed() { judge(); wrong('pressed Check too soon', undefined, true); },
    stop() { clearTimeout(timer); open = null; },
  };
}

// ── One listener for the whole app: the play session being recorded, when there is one ───────────────────────────────

export type HandsEvent =
  | { kind: 'move'; canvasId: string }
  | { kind: 'wrong'; canvasId: string; problem: string; what: string }
  | { kind: 'solved'; canvasId: string; problem: string; needed: number; tells: boolean }
  /** The last problem is behind the child, solved or not. */
  | { kind: 'over'; canvasId: string; problems: number };

let listener: ((e: HandsEvent) => void) | undefined;
export const onHands = (fn: ((e: HandsEvent) => void) | undefined): void => { listener = fn; };
export const reportHands = (e: HandsEvent): void => { listener?.(e); };
