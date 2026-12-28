/**
 * The lesson director's plans, and the code checks every plan passes before a child hears a word of it.
 *
 * The director (a smart text model, `director.ts`) decides what the lesson does next and writes Pip's lines. Pip, the voice
 * model, only says them (backend `director_voice`). Code judges every tap and picks the right or miss line, so a wrong
 * answer is never praised. Why (2026-12-27): in three Live runs the small voice model did not hold a lesson plan written
 * into its prompt: it read the screen out, read its own instructions aloud and praised "Continue, please" as an answer.
 */

/** One activity of the lesson, as the director reads it. */
export interface DirectorActivity {
  id: string;
  /** The primitive, e.g. deep-dive. */
  kind: string;
  title: string;
  /** What the activity shows and teaches, in words, trimmed. Never its answer key. */
  content: string;
  /** Does the activity have a task of its own the child does after the teaching (a check, a game)? */
  task: boolean;
}

/** One key idea, taught while a part of the picture is ringed, then checked by a tap on that part. */
export interface TeachPoint {
  /** The part of the activity's picture this idea is about, in a few plain words ("the bucket"). */
  part: string;
  /** Pip's teaching line: one key idea in her own words, naming the part. */
  teach: string;
  /** The check: one question the child answers by tapping the part ("Can you tap the bucket?"). */
  ask: string;
  /** Said after a right tap: yes, and one line of why. */
  right: string;
  /** Said after a miss: kind, and the idea again another way, then the same ask follows. */
  miss: string;
}

export interface ActivityPlan {
  activityId: string;
  /** The first line on arriving: what we look at now. */
  open: string;
  points: TeachPoint[];
  /** Said before the child does the activity's own task; '' when it has none. */
  handOver: string;
}

export interface LessonPlan {
  /** The first line of the lesson. */
  hello: string;
  activities: ActivityPlan[];
  /** The last line of the lesson. */
  bye: string;
}

/** What the director decides when the child says something. */
export type DirectorMove = (
  | { move: 'answer'; say: string }
  | { move: 'right'; say: string }
  | { move: 'miss'; say: string }
  | { move: 'next'; say: string }
  | { move: 'go_to'; activityId: string; say: string }
) & { /** Why, for the lesson log; never said. */ why?: string };

// ── Line rules ──────────────────────────────────────────────────────────────

/** The longest line a pre-reader hears in one go. The excavator run's turns were 62 to 78 words. */
export const MAX_WORDS = 25;
const words = (line: string) => line.trim().split(/\s+/).filter(Boolean).length;
const questions = (line: string) => (line.match(/\?/g) ?? []).length;
/** Words for the app, the screen or the plan itself: said aloud, they are the "instructions read out" failure. */
const STAGE = /\b(activity|section|screen|click|scroll|instruction|liveRuntime|howToTeach|task says|the app|tool)\b|\[|\]|_/i;
/** Praise in a miss line, or a verdict in a teaching line. */
const PRAISE = /\b(great job|good job|well done|you got it|that's right|correct|yes|perfect|exactly)\b/i;

/** Every way a line breaks the rules, in plain words. Empty when it is fine. */
export function lineProblems(line: unknown, label: string, opts: { question?: 'none' | 'one' | 'any'; praise?: boolean } = {}): string[] {
  if (typeof line !== 'string' || !line.trim()) return [`${label} is empty`];
  const out: string[] = [];
  if (words(line) > MAX_WORDS) out.push(`${label} has ${words(line)} words; at most ${MAX_WORDS}`);
  const q = questions(line);
  if (opts.question === 'none' && q) out.push(`${label} must not ask a question`);
  if (opts.question === 'one' && q !== 1) out.push(`${label} must end with exactly one question`);
  if (opts.question !== 'any' && opts.question !== 'none' && q > 1) out.push(`${label} asks ${q} questions; at most one`);
  if (STAGE.test(line)) out.push(`${label} talks about the app or the plan ("${line.match(STAGE)?.[0]}"); talk about the thing itself`);
  if (opts.praise === false && PRAISE.test(line)) out.push(`${label} praises; this line follows a miss or teaches, so it must not`);
  return out;
}

/** Checks a whole lesson plan against the lesson. Empty when it can run. */
export function lessonPlanProblems(plan: unknown, activities: readonly DirectorActivity[]): string[] {
  if (!plan || typeof plan !== 'object') return ['send hello, activities and bye'];
  const p = plan as Partial<LessonPlan>;
  const out = [...lineProblems(p.hello, 'hello', { question: 'any' }), ...lineProblems(p.bye, 'bye', { question: 'none' })];
  if (!Array.isArray(p.activities)) return [...out, 'activities must be a list'];
  const ids = activities.map(a => a.id);
  const planned = p.activities.map(a => a?.activityId);
  if (planned.join('|') !== ids.join('|')) out.push(`plan every activity once, in lesson order: ${ids.join(', ')}`);
  p.activities.forEach((a, i) => {
    const at = `activity ${a?.activityId ?? i + 1}`;
    if (!a || typeof a !== 'object') { out.push(`${at} is empty`); return; }
    out.push(...lineProblems(a.open, `${at} open`, { question: 'none', praise: false }));
    const lesson = activities.find(x => x.id === a.activityId);
    if (lesson?.task) out.push(...lineProblems(a.handOver, `${at} handOver`, { question: 'none', praise: false }));
    else if (a.handOver && typeof a.handOver === 'string') out.push(...lineProblems(a.handOver, `${at} handOver`, { question: 'none', praise: false }));
    if (!Array.isArray(a.points) || a.points.length > 4) { out.push(`${at} needs 0 to 4 points`); return; }
    if (!a.points.length && !lesson?.task) out.push(`${at} has no points and no task of its own: teach at least one idea`);
    a.points.forEach((t, j) => {
      const pt = `${at} point ${j + 1}`;
      if (!t || typeof t !== 'object') { out.push(`${pt} is empty`); return; }
      if (typeof t.part !== 'string' || !t.part.trim() || words(t.part) > 5) out.push(`${pt} part must be a few words naming a thing in the picture`);
      out.push(...lineProblems(t.teach, `${pt} teach`, { question: 'none', praise: false }));
      out.push(...lineProblems(t.ask, `${pt} ask`, { question: 'one', praise: false }));
      out.push(...lineProblems(t.right, `${pt} right`, { question: 'none' }));
      out.push(...lineProblems(t.miss, `${pt} miss`, { question: 'none', praise: false }));
      if (typeof t.teach === 'string' && typeof t.ask === 'string' && echoes(t.teach, t.ask)) out.push(`${pt} ask only repeats the teach line back; ask something the child works out`);
    });
  });
  // Each idea once in the lesson: the same part taught again in a later activity is the repetition a child tunes out.
  const seen = new Map<string, string>();
  p.activities.forEach(a => (Array.isArray(a?.points) ? a.points : []).forEach(t => {
    const key = typeof t?.part === 'string' ? t.part.toLowerCase().replace(/\b(the|a|an)\b/g, '').trim() : '';
    if (!key) return;
    if (seen.has(key)) out.push(`"${t.part}" is taught in ${seen.get(key)} and again in ${a.activityId}; teach each idea once, then build on it`);
    else seen.set(key, a.activityId);
  }));
  return out;
}

/** "The wheels help it move. What do the wheels do?": the ask is the teach line turned into a question. */
function echoes(teach: string, ask: string): boolean {
  const QUESTION = new Set(['what', 'which', 'does', 'where', 'when', 'that', 'this', 'they', 'them', 'with', 'your', 'tap']);
  const content = (s: string) => new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter(w => !QUESTION.has(w)));
  const a = content(ask), t = content(teach);
  if (a.size < 2) return false;
  let shared = 0;
  a.forEach(w => { if (t.has(w)) shared++; });
  return shared / a.size >= 0.8 && !/\btap\b/i.test(ask);
}

const MOVES = ['answer', 'right', 'miss', 'next', 'go_to'] as const;

/** Checks a live move. `checking`: a tap check is waiting, so right or miss may judge the child's spoken answer. */
export function moveProblems(move: unknown, activities: readonly DirectorActivity[], checking: boolean): string[] {
  if (!move || typeof move !== 'object') return ['send move and say'];
  const m = move as Partial<DirectorMove> & { activityId?: unknown };
  if (!MOVES.includes(m.move as typeof MOVES[number])) return [`move must be one of ${MOVES.join(', ')}`];
  const out = lineProblems(m.say, 'say', { question: 'any', praise: m.move === 'right' || m.move === 'answer' ? undefined : false });
  if ((m.move === 'right' || m.move === 'miss') && !checking) out.push('no question is waiting, so nothing can be judged right or wrong');
  if (m.move === 'go_to' && !activities.some(a => a.id === m.activityId)) out.push(`activityId must be one of ${activities.map(a => a.id).join(', ')}`);
  return out;
}
