/**
 * The lesson director's plan, run step by step as a sit-down tutoring session. Pure: it takes what happened (the plan
 * arrived, the picture's parts were found, Pip finished a line, the child tapped a card, a tile, a part, or spoke, the
 * director answered, an activity's task was done) and returns what to do: say a line, change the board, ring a part,
 * ask the director. `TutorSession.tsx` does the doing.
 *
 * The session (Chris, 12-28: "move from a scrolling experience to an interactive tutoring session"):
 *   hello (the board shows the lesson's picture) -> what's coming (the map of the lesson's parts lights up) -> choose (the
 *   opening's "I wonder" cards) -> a part: each activity opens, its ideas are taught while the board zooms to each part of
 *   the picture, a tap checks each, then the child does the activity -> back to the map, which offers what is left -> bye.
 *
 * Code judges taps: a tap inside the asked part's box is right, anywhere else on the picture is a miss. A part the
 * picture's boxes do not hold is taught without a check, so the child is never asked to tap something that is not there.
 *
 * With a stage (`stage.ts`: one drawing of the lesson's thing, Chris 12-28) the board never hops: the drawing stays, the
 * roadmap lights its parts, the wonder cards sit by their parts, teaching zooms the drawing to a part, a tap is judged by
 * the part under the finger, and an activity comes in beside the drawing for its task.
 */
import { partAt, type PartBox } from './partBoxes';
import type { ActivityPlan, DirectorActivity, DirectorMove, LessonPlan, TeachPoint } from './plan';
import { partKey, stagePart } from './stage';

/** What the board shows: one thing at a time, the thing Pip is talking about. */
export type BoardView =
  | { show: 'opening'; focus: 'picture' | 'roadmap' | 'wonders' }
  | { show: 'map'; lit: number | null }
  | { show: 'activity'; id: string; zoom: PartBox | null }
  | StageView;

/** The stage: the lesson's drawing, always there. */
export interface StageView {
  show: 'stage';
  /** The part the drawing zooms to. */
  focus: string | null;
  /** Parts lit up. */
  glow: string[];
  /** The roadmap: the lit parts light one after another with their titles. */
  roadmap: boolean;
  /** The opening's wonder cards, each beside its part. */
  cards: boolean;
  /** An activity in beside the drawing, for its own task. */
  activity: string | null;
}
const stageView = (over: Partial<StageView> = {}): StageView => ({ show: 'stage', focus: null, glow: [], roadmap: false, cards: false, activity: null, ...over });

export type RunnerAction =
  /** Say this line; the board changes to `board` as Pip starts saying it. */
  | { do: 'say'; line: string; board?: BoardView }
  | { do: 'board'; view: BoardView }
  | { do: 'ring'; part: PartBox | null }
  /** Find the boxes of these parts in this activity's picture. */
  | { do: 'findParts'; activityId: string; names: string[] }
  /** Ask the director what to do about what the child said or tapped. */
  | { do: 'askMove'; said: string; waiting?: { ask: string; teach: string; part: string }; pickedWonder?: string; choices?: { activityId: string; label: string }[] }
  | { do: 'finished' };

export type RunnerEvent =
  | { on: 'plan'; plan: LessonPlan }
  | { on: 'parts'; activityId: string; boxes: PartBox[] }
  /** Pip finished saying the last line (her audio stopped). */
  | { on: 'spoken' }
  | { on: 'tap'; activityId: string; x: number; y: number }
  /** On a stage: the child tapped this part of the drawing (null: a spot with no part). */
  | { on: 'part'; name: string | null }
  | { on: 'said'; text: string }
  | { on: 'move'; move: DirectorMove | null }
  | { on: 'taskDone'; activityId: string }
  /** The child tapped an "I wonder" card on the opening (0-based, with its words). */
  | { on: 'picked'; activityId: string; index: number; text: string }
  /** The child tapped a tile of the map. */
  | { on: 'tile'; index: number }
  /** The page shows this activity (recorded only: the board, not the page, leads). */
  | { on: 'shown'; activityId: string };

type Phase =
  | 'waiting'   // no plan yet
  | 'hello'     // the hello line is being said
  | 'map'       // what's coming is being said
  | 'choose'    // the wonder cards wait for a pick (or their line is being said)
  | 'again'     // back on the map: the rest waits for a pick
  | 'open'      // an activity's open line is being said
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
  /** The activity the lesson is on (index into plan.activities). */
  index: number;
  /** The map tile the lesson is in, or -1 before one is chosen. */
  tile: number;
  tilesDone: Set<number>;
  point: number;
  phase: Phase;
  boxes: Record<string, PartBox[] | undefined>;
  /** What the child does next after the line being said: move to the next point or ask again. */
  after: 'nextPoint' | 'askAgain' | null;
  done: Set<string>;
  visited: Set<string>;
  /** A wonder tapped before the plan arrived moved the board here: the plan starts here. */
  startAt: string | null;
  /** The opening's wonder cards were offered or picked. */
  wondersUsed: boolean;
  /** The director was asked where a tapped wonder goes: its line opens that activity in place of the open line. */
  wonderAsked: boolean;
  board: BoardView | null;
  shown: string | null;
  /** The stage's parts, when the lesson has a stage. */
  stage: { parts: { name: string }[] } | null;
}

export function startRunner(activities: DirectorActivity[], stage: { parts: { name: string }[] } | null = null): RunnerState {
  return { plan: null, activities, index: -1, tile: -1, tilesDone: new Set(), point: 0, phase: 'waiting', boxes: {}, after: null,
    done: new Set(), visited: new Set(), startAt: null, wondersUsed: false, wonderAsked: false, board: null, shown: null, stage };
}

type Step = [RunnerState, RunnerAction[]];

const activityPlan = (s: RunnerState): ActivityPlan | undefined => (s.index >= 0 ? s.plan?.activities[s.index] : undefined);
const pointOf = (s: RunnerState): TeachPoint | undefined => activityPlan(s)?.points[s.point];
const keyOf = (name: string) => name.toLowerCase().replace(/^(the|a|an)\s+/, '').trim();
const opening = (s: RunnerState) => s.activities.find(a => a.kind === 'curator-brief');
const tileOf = (s: RunnerState, activityId: string) => s.plan?.tiles.findIndex(t => t.activityIds.includes(activityId)) ?? -1;
/** A tile's part, by the stage's own name. */
const tilePart = (s: RunnerState, tile = s.tile) => stagePart(s.stage, s.plan?.tiles[tile]?.part);
const tileParts = (s: RunnerState, which: (i: number) => boolean) =>
  (s.plan?.tiles ?? []).flatMap((_, i) => { const p = which(i) ? tilePart(s, i) : null; return p ? [p] : []; });
/** The board while an activity is on: its own picture without a stage; on a stage, the drawing, with the activity beside it for its task. */
const activityBoard = (s: RunnerState, id: string, task = false): BoardView => {
  if (!s.stage) return { show: 'activity', id, zoom: null };
  const part = tilePart(s);
  return stageView({ glow: part ? [part] : [], activity: task ? id : null });
};

/** The box of a part, matched by name without "the". */
export function boxFor(boxes: PartBox[] | undefined, part: string): PartBox | null {
  const key = keyOf(part);
  return boxes?.find(b => keyOf(b.name) === key) ?? null;
}

const say = (line: string, board?: BoardView): RunnerAction => ({ do: 'say', line, ...(board ? { board } : {}) });

/** Put a line in front of the first line a step says, so Pip says them as one. */
function lead(line: string, [s, actions]: Step): Step {
  if (!line) return [s, actions];
  const i = actions.findIndex(a => a.do === 'say');
  if (i < 0) return [s, [...actions, say(line)]];
  return [s, actions.map((a, j) => (j === i && a.do === 'say' ? { ...a, line: `${line} ${a.line}` } : a))];
}

/** The start of the session: hello on the opening picture (no hello when a quick one was already said). */
function begin(s: RunnerState): Step {
  const plan = s.plan!;
  const board: BoardView = s.stage ? stageView() : opening(s) ? { show: 'opening', focus: 'picture' } : { show: 'map', lit: null };
  if (!plan.hello) return whatsComing({ ...s, phase: 'hello' });
  return [{ ...s, phase: 'hello', board }, [say(plan.hello, board)]];
}

/** What's coming: the map lights up as Pip names the parts. */
function whatsComing(s: RunnerState): Step {
  const plan = s.plan!;
  const board: BoardView = s.stage ? stageView({ glow: tileParts(s, () => true), roadmap: true }) : { show: 'map', lit: null };
  if (!plan.mapLine || plan.tiles.length < 2) return offerWonders(s);
  return [{ ...s, phase: 'map', board }, [say(plan.mapLine, board)]];
}

/** The opening's wonder cards, offered once; without them, the first part starts. */
function offerWonders(s: RunnerState): Step {
  const brief = opening(s);
  if (!brief?.task || s.wondersUsed || s.done.has(brief.id)) return enterTile(s, firstOpenTile(s));
  const board: BoardView = s.stage ? stageView({ glow: tileParts(s, () => true), cards: true }) : { show: 'opening', focus: 'wonders' };
  return [{ ...s, phase: 'choose', wondersUsed: true, board }, [{ do: 'ring', part: null }, say(s.plan!.chooseLine, board)]];
}

const firstOpenTile = (s: RunnerState) => s.plan?.tiles.findIndex((_, i) => !s.tilesDone.has(i)) ?? -1;

/** Go into a part of the lesson, at its first unvisited activity (or the one named). */
function enterTile(s: RunnerState, tile: number, activityId?: string, leadLine = ''): Step {
  const t = s.plan?.tiles[tile];
  if (!t) return farewell(s, leadLine);
  const id = activityId ?? t.activityIds.find(a => !s.visited.has(a)) ?? t.activityIds[0];
  const index = s.plan!.activities.findIndex(a => a.activityId === id);
  if (index < 0) return farewell(s, leadLine);
  return arrive({ ...s, tile, index }, leadLine);
}

/** Arrive at the activity at `s.index`: the board slides to it and Pip says its open line. */
function arrive(s: RunnerState, leadLine = '', insteadOfOpen = false): Step {
  const plan = activityPlan(s);
  if (!plan) return farewell(s, leadLine);
  const board = activityBoard(s, plan.activityId);
  const actions: RunnerAction[] = [{ do: 'ring', part: null }];
  const names = plan.points.map(p => p.part);
  // A stage knows its parts: no picture finder.
  if (names.length && !s.boxes[plan.activityId] && !s.stage) actions.push({ do: 'findParts', activityId: plan.activityId, names });
  actions.push(say(insteadOfOpen && leadLine ? leadLine : [leadLine, plan.open].filter(Boolean).join(' '), board));
  return [{ ...s, point: 0, phase: 'open', after: null, board, visited: new Set(s.visited).add(plan.activityId) }, actions];
}

/** Teach the point at `s.point`, or hand over when the points are done. */
function teach(s: RunnerState): Step {
  const plan = activityPlan(s);
  if (!plan) return farewell(s);
  const point = pointOf(s);
  if (!point) {
    const board = activityBoard(s, plan.activityId, true);
    if (plan.handOver) return [{ ...s, phase: 'handOver', board }, [{ do: 'ring', part: null }, say(plan.handOver, board)]];
    // No hand-over line: straight to the activity's own task, if it has one and it is not done.
    const hasTask = s.activities.find(a => a.id === plan.activityId)?.task;
    if (hasTask && !s.done.has(plan.activityId)) return [{ ...s, phase: 'task', board }, [{ do: 'ring', part: null }, { do: 'board', view: board }]];
    return nextActivity(s);
  }
  if (s.stage) {
    const part = stagePart(s.stage, point.part);
    if (!part) return [{ ...s, phase: 'teach', after: 'nextPoint' }, [say(point.teach)]];
    const board = stageView({ focus: part, glow: [part] });
    return [{ ...s, phase: 'teach', after: null, board }, [say(point.teach, board)]];
  }
  const box = boxFor(s.boxes[plan.activityId], point.part);
  // No box: teach it without a check, so the child is never asked to tap what the picture lacks.
  if (!box) return [{ ...s, phase: 'teach', after: 'nextPoint' }, [{ do: 'ring', part: null }, say(point.teach)]];
  // The board zooms to the part while Pip teaches it; the question comes after, once the ring is off (asking while the
  // part was ringed gave the answer away: "Where does the driver sit?" over a ringed cab, lab run 12-28).
  const board: BoardView = { show: 'activity', id: plan.activityId, zoom: box };
  return [{ ...s, phase: 'teach', after: null, board }, [{ do: 'ring', part: box }, say(point.teach, board)]];
}

/** The next activity of this part; when the part is done, back to the map; when all are done, bye. */
function nextActivity(s: RunnerState, leadLine = ''): Step {
  const t = s.plan?.tiles[s.tile];
  const next = t?.activityIds.find(id => !s.visited.has(id));
  if (t && next) return enterTile(s, s.tile, next, leadLine);
  const tilesDone = s.tile >= 0 ? new Set(s.tilesDone).add(s.tile) : s.tilesDone;
  const left = (s.plan?.tiles ?? []).map((_, i) => i).filter(i => !tilesDone.has(i));
  if (!left.length) return farewell({ ...s, tilesDone }, leadLine);
  const board: BoardView = s.stage ? stageView({ glow: tileParts({ ...s, tilesDone }, i => !tilesDone.has(i)) }) : { show: 'map', lit: null };
  // One part left: no question to ask, the lesson goes there.
  if (left.length === 1) return enterTile({ ...s, tilesDone }, left[0], undefined, leadLine);
  return [{ ...s, tilesDone, tile: -1, phase: 'again', board }, [{ do: 'ring', part: null }, say([leadLine, s.plan!.againLine].filter(Boolean).join(' '), board)]];
}

function farewell(s: RunnerState, leadLine = ''): Step {
  const board: BoardView = s.stage ? stageView() : { show: 'map', lit: null };
  return [{ ...s, phase: 'bye', board }, [{ do: 'ring', part: null }, say([leadLine, s.plan?.bye].filter(Boolean).join(' '), board)]];
}

/** Go to an activity the director or the child named: into its part, at that activity. */
function goToActivity(s: RunnerState, activityId: string, leadLine = ''): Step {
  const tile = tileOf(s, activityId);
  if (tile >= 0) return enterTile(s, tile, activityId, leadLine);
  return leadLine ? [s, [say(leadLine)]] : [s, []];
}

/** What the child can pick right now, for the director to match their words to. */
function choicesNow(s: RunnerState): { activityId: string; label: string }[] | undefined {
  if (!s.plan) return undefined;
  if (s.phase === 'again') {
    return s.plan.tiles.flatMap((t, i) => (s.tilesDone.has(i) ? [] : [{ activityId: t.activityIds[0], label: t.title }]));
  }
  if (s.phase === 'choose') {
    return s.plan.tiles.flatMap(t => (t.wonder >= 0 ? [{ activityId: t.activityIds[0], label: `${t.title} (the "I wonder" card ${t.wonder + 1})` }] : []));
  }
  return undefined;
}

/** One step of the session. */
export function step(s: RunnerState, e: RunnerEvent): Step {
  if (s.phase === 'done') return [s, []];
  switch (e.on) {
    case 'plan': {
      const next = { ...s, plan: e.plan };
      // A wonder already took the child to a part: the plan picks up there, without a second hello.
      if (s.startAt && tileOf(next, s.startAt) >= 0) return enterTile(next, tileOf(next, s.startAt), s.startAt);
      return begin(next);
    }
    case 'shown':
      return [{ ...s, shown: e.activityId }, []];
    case 'parts': {
      const next = { ...s, boxes: { ...s.boxes, [e.activityId]: e.boxes } };
      if (s.phase === 'looking' && activityPlan(s)?.activityId === e.activityId) return teach(next);
      return [next, []];
    }
    case 'spoken': {
      switch (s.phase) {
        case 'hello': return whatsComing(s);
        case 'map': return offerWonders(s);
        case 'open': {
          const plan = activityPlan(s)!;
          // Teach once the picture's parts are found; a point without a box is still taught, just without a check.
          if (plan.points.length && s.boxes[plan.activityId] === undefined && !s.stage) return [{ ...s, phase: 'looking' }, []];
          return teach(s);
        }
        case 'teach': {
          if (s.after === 'nextPoint') return teach({ ...s, point: s.point + 1, after: null });
          // The question: the ring comes off and the board steps back, so the child finds the part themselves.
          const plan = activityPlan(s)!;
          const board: BoardView = s.stage ? stageView() : { show: 'activity', id: plan.activityId, zoom: null };
          return [{ ...s, phase: 'ask', board }, [{ do: 'ring', part: null }, say(pointOf(s)!.ask, board)]];
        }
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
      if (s.phase !== 'ask') return [s, []];
      const plan = activityPlan(s);
      const point = pointOf(s);
      if (!plan || !point || plan.activityId !== e.activityId) return [s, []];
      const target = boxFor(s.boxes[plan.activityId], point.part);
      if (!target) return [s, []];
      return partAt([target], e.x, e.y)
        ? [{ ...s, phase: 'answer', after: 'nextPoint' }, [{ do: 'ring', part: target }, say(point.right)]]
        : [{ ...s, phase: 'answer', after: 'askAgain' }, [{ do: 'ring', part: null }, say(`${point.miss} ${point.ask}`)]];
    }
    case 'part': {
      if (!s.stage || !e.name) return [s, []];
      const name = e.name;
      // A tap while Pip says the miss line and asks again is the answer: taps are never blocked (principle 3).
      if (s.phase === 'ask' || (s.phase === 'answer' && s.after === 'askAgain')) {
        const point = pointOf(s);
        const asked = stagePart(s.stage, point?.part);
        if (!point || !asked) return [s, []];
        if (partKey(name) === partKey(asked)) {
          const board = stageView({ glow: [asked] });
          return [{ ...s, phase: 'answer', after: 'nextPoint', board }, [say(point.right, board)]];
        }
        return [{ ...s, phase: 'answer', after: 'askAgain' }, [say(`${point.miss} ${point.ask}`)]];
      }
      // Choosing: a lit part is a choice, like its card or its tile.
      if (s.phase === 'choose' || s.phase === 'again') {
        const tile = (s.plan?.tiles ?? []).findIndex((_, i) => !s.tilesDone.has(i) && tilePart(s, i) === name);
        if (tile >= 0) return step(s, { on: 'tile', index: tile });
      }
      return [s, []];
    }
    case 'picked': {
      // Acted on at once, plan or no plan: the child tapped and is waiting (12-28: four taps went unanswered for 32 s).
      if (s.done.has(e.activityId)) return [s, []];
      const next = { ...s, done: new Set(s.done).add(e.activityId), visited: new Set(s.visited).add(e.activityId), wondersUsed: true };
      const tile = s.plan?.tiles.findIndex(t => t.wonder === e.index) ?? -1;
      // The plan already knows which part answers this card: go there now; the director is asked only when it does not.
      if (tile >= 0) return enterTile(next, tile);
      return [{ ...next, wonderAsked: true }, [{ do: 'askMove', said: '', pickedWonder: e.text }]];
    }
    case 'tile': {
      if (!s.plan || !s.plan.tiles[e.index] || s.phase === 'bye') return [s, []];
      if (e.index === s.tile) return [s, []];
      const brief = opening(s);
      const next = brief ? { ...s, wondersUsed: true, done: new Set(s.done).add(brief.id) } : s;
      return enterTile(next, e.index);
    }
    case 'said': {
      if (s.phase === 'bye') return [s, []];
      const point = pointOf(s);
      const waiting = s.phase === 'ask' && point ? { ask: point.ask, teach: point.teach, part: point.part } : undefined;
      const choices = choicesNow(s);
      return [s, [{ do: 'askMove', said: e.text, ...(waiting ? { waiting } : {}), ...(choices?.length ? { choices } : {}) }]];
    }
    case 'move': {
      const m = e.move;
      if (!m) return [s, []];
      if (!s.plan) {
        // Before the plan: say the line, and a go_to moves the board now; the plan starts there when it comes.
        if (m.move === 'go_to' && s.activities.some(a => a.id === m.activityId)) {
          const board: BoardView = s.stage ? stageView() : { show: 'activity', id: m.activityId, zoom: null };
          return [{ ...s, startAt: m.activityId, board }, [say(m.say, board)]];
        }
        return m.say ? [s, [say(m.say)]] : [s, []];
      }
      const point = pointOf(s);
      switch (m.move) {
        case 'answer':
          return [s, [say(m.say)]];
        case 'right':
          if (s.phase !== 'ask' || !point) return [s, [say(m.say)]];
          return [{ ...s, phase: 'answer', after: 'nextPoint' }, [say(m.say)]];
        case 'miss':
          if (s.phase !== 'ask' || !point) return [s, [say(m.say)]];
          return [{ ...s, phase: 'answer', after: 'askAgain' }, [say(`${m.say} ${point.ask}`)]];
        case 'next':
          // While a point is open, "next" moves to the next point; otherwise to the next activity.
          if (point && (s.phase === 'ask' || s.phase === 'teach' || s.phase === 'answer')) return lead(m.say, teach({ ...s, point: s.point + 1, after: null }));
          if (s.phase === 'choose' || s.phase === 'again' || s.phase === 'hello' || s.phase === 'map') return enterTile(s, firstOpenTile(s), undefined, m.say);
          return nextActivity(s, m.say);
        case 'go_to': {
          // A tapped wonder's answer opens the activity by itself: the open line after it made one 37-word turn (lab run 12-28).
          if (s.wonderAsked && tileOf(s, m.activityId) >= 0) {
            const index = s.plan.activities.findIndex(a => a.activityId === m.activityId);
            return arrive({ ...s, wonderAsked: false, tile: tileOf(s, m.activityId), index }, m.say, true);
          }
          return goToActivity(s, m.activityId, m.say);
        }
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
