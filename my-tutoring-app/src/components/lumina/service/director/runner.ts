/**
 * The lesson director's plan, run step by step on the lesson page. Pure: it takes what happened (the plan arrived, the
 * page showed an activity, the picture's parts were found, Pip finished a line, the child tapped, the director answered
 * what the child said, the activity's task was done) and returns what to do (say a line, move the page, ring a part,
 * ask the director). `LessonDirector.tsx` does the doing.
 *
 * Code judges taps: a tap inside the asked part's box is right, anywhere else on the picture is a miss. A part the
 * picture's boxes do not hold is taught without a check, so the child is never asked to tap something that is not there.
 */
import { partAt, type PartBox } from './partBoxes';
import type { ActivityPlan, DirectorActivity, DirectorMove, LessonPlan, TeachPoint } from './plan';

export type RunnerAction =
  | { do: 'say'; line: string }
  | { do: 'goTo'; activityId: string }
  | { do: 'ring'; part: PartBox | null }
  /** Find the boxes of these parts in this activity's picture. */
  | { do: 'findParts'; activityId: string; names: string[] }
  /** Ask the director what to do about what the child said. */
  | { do: 'askMove'; said: string; waiting?: { ask: string; teach: string; part: string }; pickedWonder?: string }
  | { do: 'finished' };

export type RunnerEvent =
  | { on: 'plan'; plan: LessonPlan }
  | { on: 'shown'; activityId: string }
  | { on: 'parts'; activityId: string; boxes: PartBox[] }
  /** Pip finished saying the last line (her audio stopped). */
  | { on: 'spoken' }
  | { on: 'tap'; activityId: string; x: number; y: number }
  | { on: 'said'; text: string }
  /** The child tapped an "I wonder" card on the lesson's opening: the director goes to the activity that answers it. */
  | { on: 'picked'; activityId: string; text: string }
  | { on: 'move'; move: DirectorMove | null }
  | { on: 'taskDone'; activityId: string };

type Phase =
  | 'waiting'   // no plan yet, or the page is not on the activity yet
  | 'open'      // the open line is being said
  | 'looking'   // waiting for the picture's parts
  | 'teach'     // a teach line (and its ask) is being said, the part ringed
  | 'ask'       // waiting for a tap on the part
  | 'answer'    // the right or miss line is being said
  | 'handOver'  // the hand-over line is being said
  | 'task'      // the child does the activity's own task
  | 'bye'
  | 'done';

export interface RunnerState {
  plan: LessonPlan | null;
  activities: DirectorActivity[];
  /** The activity the lesson is on. */
  index: number;
  point: number;
  phase: Phase;
  boxes: Record<string, PartBox[] | undefined>;
  /** What the child does next after the line being said: move to the next point or ask again. */
  after: 'nextPoint' | 'askAgain' | null;
  done: Set<string>;
  /** Activities the lesson has been to: after a wonder jumps ahead, the lesson comes back for the ones it skipped. */
  visited: Set<string>;
  /** The page shows this activity. */
  shown: string | null;
}

export function startRunner(activities: DirectorActivity[]): RunnerState {
  return { plan: null, activities, index: 0, point: 0, phase: 'waiting', boxes: {}, after: null, done: new Set(), visited: new Set(), shown: null };
}

const activityPlan = (s: RunnerState): ActivityPlan | undefined => s.plan?.activities[s.index];
const pointOf = (s: RunnerState): TeachPoint | undefined => activityPlan(s)?.points[s.point];
const keyOf = (name: string) => name.toLowerCase().replace(/^(the|a|an)\s+/, '').trim();
/** The box of a part, matched by name without "the". */
export function boxFor(boxes: PartBox[] | undefined, part: string): PartBox | null {
  const key = keyOf(part);
  return boxes?.find(b => keyOf(b.name) === key) ?? null;
}

/** Arrive at the activity at `s.index`: move the page there and say its open line. */
function arrive(s: RunnerState, lead = ''): [RunnerState, RunnerAction[]] {
  const plan = activityPlan(s);
  if (!plan) return [{ ...s, phase: 'bye' }, [{ do: 'ring', part: null }, { do: 'say', line: [lead, s.plan?.bye].filter(Boolean).join(' ') }]];
  const actions: RunnerAction[] = [{ do: 'ring', part: null }];
  s = { ...s, visited: new Set(s.visited).add(plan.activityId) };
  if (s.shown !== plan.activityId) actions.push({ do: 'goTo', activityId: plan.activityId });
  const names = plan.points.map(p => p.part);
  if (names.length && !s.boxes[plan.activityId]) actions.push({ do: 'findParts', activityId: plan.activityId, names });
  actions.push({ do: 'say', line: [lead, plan.open].filter(Boolean).join(' ') });
  return [{ ...s, point: 0, phase: 'open', after: null }, actions];
}

/** Teach the point at `s.point`, or hand over when the points are done. */
function teach(s: RunnerState): [RunnerState, RunnerAction[]] {
  const plan = activityPlan(s);
  if (!plan) return arrive(s);
  const point = pointOf(s);
  if (!point) {
    if (plan.handOver) return [{ ...s, phase: 'handOver' }, [{ do: 'ring', part: null }, { do: 'say', line: plan.handOver }]];
    // No hand-over line: the child goes straight to the activity's own task, if it has one and it is not done.
    const hasTask = s.activities.find(a => a.id === plan.activityId)?.task;
    if (hasTask && !s.done.has(plan.activityId)) return [{ ...s, phase: 'task' }, [{ do: 'ring', part: null }]];
    return nextActivity(s);
  }
  const box = boxFor(s.boxes[plan.activityId], point.part);
  // No box: teach it without a check, so the child is never asked to tap what the picture lacks.
  if (!box) return [{ ...s, phase: 'teach', after: 'nextPoint' }, [{ do: 'ring', part: null }, { do: 'say', line: point.teach }]];
  return [{ ...s, phase: 'teach', after: null }, [{ do: 'ring', part: box }, { do: 'say', line: `${point.teach} ${point.ask}` }]];
}

/** Put a line in front of the first line a step says, so Pip says them as one. */
function lead(line: string, [s, actions]: [RunnerState, RunnerAction[]]): [RunnerState, RunnerAction[]] {
  if (!line) return [s, actions];
  const i = actions.findIndex(a => a.do === 'say');
  if (i < 0) return [s, [...actions, { do: 'say', line }]];
  return [s, actions.map((a, j) => (j === i && a.do === 'say' ? { ...a, line: `${line} ${a.line}` } : a))];
}

/** The next activity not yet visited after this one, then any skipped earlier; past the end when all are visited. */
function nextActivity(s: RunnerState, lead = ''): [RunnerState, RunnerAction[]] {
  const all = s.plan?.activities ?? [];
  const indices = all.map((_, i) => i);
  const order = indices.filter(i => i > s.index).concat(indices.filter(i => i < s.index));
  const index = order.find(i => !s.visited.has(all[i].activityId)) ?? all.length;
  return arrive({ ...s, index }, lead);
}

function goToActivity(s: RunnerState, activityId: string, lead = ''): [RunnerState, RunnerAction[]] {
  const index = s.plan?.activities.findIndex(a => a.activityId === activityId) ?? -1;
  if (index < 0) return lead ? [s, [{ do: 'say', line: lead }]] : [s, []];
  return arrive({ ...s, index }, lead);
}

/** One step of the lesson. */
export function step(s: RunnerState, e: RunnerEvent): [RunnerState, RunnerAction[]] {
  if (s.phase === 'done') return [s, []];
  switch (e.on) {
    case 'plan': {
      const next = { ...s, plan: e.plan, index: 0 };
      const [after, actions] = arrive(next, e.plan.hello);
      return [after, actions];
    }
    case 'shown': {
      const next = { ...s, shown: e.activityId };
      if (!s.plan) return [next, []];
      // The child moved the page themselves: the lesson follows them.
      const current = activityPlan(s)?.activityId;
      if (current && current !== e.activityId && s.phase !== 'bye') return goToActivity(next, e.activityId);
      return [next, []];
    }
    case 'parts': {
      const next = { ...s, boxes: { ...s.boxes, [e.activityId]: e.boxes } };
      if (s.phase === 'looking' && activityPlan(s)?.activityId === e.activityId) return teach(next);
      return [next, []];
    }
    case 'spoken': {
      switch (s.phase) {
        case 'open': {
          const plan = activityPlan(s)!;
          // Teach once the picture's parts are found; a point without a box is still taught, just without a check.
          if (plan.points.length && s.boxes[plan.activityId] === undefined) return [{ ...s, phase: 'looking' }, []];
          return teach(s);
        }
        case 'teach':
          if (s.after === 'nextPoint') return teach({ ...s, point: s.point + 1, after: null });
          // The ring comes off when the question is asked: the child finds the part themselves.
          return [{ ...s, phase: 'ask' }, [{ do: 'ring', part: null }]];
        case 'answer':
          if (s.after === 'nextPoint') return teach({ ...s, point: s.point + 1, after: null });
          return [{ ...s, phase: 'ask', after: null }, []];
        case 'handOver': {
          const plan = activityPlan(s)!;
          if (s.done.has(plan.activityId)) return nextActivity(s);
          return [{ ...s, phase: 'task' }, []];
        }
        case 'bye':
          return [{ ...s, phase: 'done' }, [{ do: 'finished' }]];
        default:
          return [s, []];
      }
    }
    case 'tap': {
      // A tap counts only while the question waits (or is still being said), on the activity it is about.
      if (s.phase !== 'ask' && !(s.phase === 'teach' && s.after === null)) return [s, []];
      const plan = activityPlan(s);
      const point = pointOf(s);
      if (!plan || !point || plan.activityId !== e.activityId) return [s, []];
      const boxes = s.boxes[plan.activityId] ?? [];
      const target = boxFor(boxes, point.part);
      if (!target) return [s, []];
      const hit = partAt([target], e.x, e.y);
      return hit
        ? [{ ...s, phase: 'answer', after: 'nextPoint' }, [{ do: 'ring', part: target }, { do: 'say', line: point.right }]]
        : [{ ...s, phase: 'answer', after: 'askAgain' }, [{ do: 'ring', part: null }, { do: 'say', line: `${point.miss} ${point.ask}` }]];
    }
    case 'said': {
      if (!s.plan || s.phase === 'bye') return [s, []];
      const point = pointOf(s);
      const waiting = s.phase === 'ask' && point ? { ask: point.ask, teach: point.teach, part: point.part } : undefined;
      return [s, [{ do: 'askMove', said: e.text, ...(waiting ? { waiting } : {}) }]];
    }
    case 'picked': {
      if (!s.plan) return [s, []];
      const done = new Set(s.done).add(e.activityId);
      return [{ ...s, done }, [{ do: 'askMove', said: '', pickedWonder: e.text }]];
    }
    case 'move': {
      const m = e.move;
      if (!m || !s.plan) return [s, []];
      const point = pointOf(s);
      switch (m.move) {
        case 'answer':
          return [s, [{ do: 'say', line: m.say }]];
        case 'right':
          if (s.phase !== 'ask' || !point) return [s, [{ do: 'say', line: m.say }]];
          return [{ ...s, phase: 'answer', after: 'nextPoint' }, [{ do: 'say', line: m.say }]];
        case 'miss':
          if (s.phase !== 'ask' || !point) return [s, [{ do: 'say', line: m.say }]];
          return [{ ...s, phase: 'answer', after: 'askAgain' }, [{ do: 'say', line: `${m.say} ${point.ask}` }]];
        case 'next':
          // While a point is open, "next" moves to the next point; in the activity's own task it moves to the next activity.
          if (point && (s.phase === 'ask' || s.phase === 'teach' || s.phase === 'answer')) {
            return lead(m.say, teach({ ...s, point: s.point + 1, after: null }));
          }
          return nextActivity(s, m.say);
        case 'go_to':
          return goToActivity(s, m.activityId, m.say);
      }
      return [s, []];
    }
    case 'taskDone': {
      const done = new Set(s.done).add(e.activityId);
      const next = { ...s, done };
      if (s.phase === 'task' && activityPlan(s)?.activityId === e.activityId) return nextActivity(next);
      return [next, []];
    }
  }
  return [s, []];
}
