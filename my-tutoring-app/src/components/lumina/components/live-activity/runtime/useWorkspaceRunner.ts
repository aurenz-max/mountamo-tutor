'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import { useEvaluationContext } from '../../../evaluation';
// The file, not the index: tests mock the index with only the hooks they substitute.
import { useWorkspaceSubmission } from '../../../evaluation/workspaceSubmission';
import { useTeachingWorkspace, type TeachingAssignment, type TeachingWorkspace } from './useTeachingWorkspace';
import { teachingEvaluation } from './teachingEvaluation';
import { lastMiss } from './observerLever';
import { useWorkspacePin } from './workspacePin';
import { useRunnerPip } from '../../../pip/WorkspacePip';
import type { TeachingSummary } from './TeachingSession';
import type { JudgedRunSummary } from '../../../hooks/useJudgedScriptRunner';

export type TeachingEvaluationResult = ReturnType<typeof teachingEvaluation>;

/**
 * The shared teaching workspace in the judged runner's vocabulary (workspace rollout W1,
 * qa/live-runtime-handoffs/15-workspace-rollout.md).
 *
 * A runner-era primitive renders from `currentItem`, `canAttempt`, `currentSolved` and friends,
 * and reacts through `onItemOpened`, `onCorrectionRetry`, `onAffirmed`, `onPresentStimulus` and
 * `onFinished`. This hook fires those same callbacks from the workspace's committed outcomes, so
 * the primitive keeps one surface and swaps only the controller. Progression, observation and
 * evidence stay in `useTeachingWorkspace`; nothing here judges speech or advances an item.
 */
export interface WorkspaceRunItem { id: string }

export interface WorkspaceRunOptions<Item extends WorkspaceRunItem> {
  instanceId: string;
  primitiveId: string;
  objectiveId?: string;
  planItemId?: string;
  items: Item[];
  /** What the tutor and the observer are told about an item. Pure; the domain module owns it. */
  assignment: (item: Item) => TeachingAssignment;
  workspace: MutableRefObject<TeachingWorkspace | null>;
  /** A fresh item opened (the first one, or after an advance). */
  onItemOpened?: (item: Item, index: number) => void;
  /** The SAME item reopened after a checked miss. Defaults to `onItemOpened`. */
  onCorrectionRetry?: (item: Item) => void;
  /**
   * The full item back, blank, after its practice item closed. Not a correction retry: a retry handler that keeps
   * the learner's work, or reads practice state from its render, would reopen the practice surface on the full item
   * (EquationBuilder, 10-09). Defaults to the retry path.
   */
  onPracticeClosed?: (item: Item, index: number) => void;
  onPresentStimulus?: (item: Item, index: number) => void;
  /** Once per item, when its success is committed: the first moment an answer may appear. */
  onAffirmed?: (item: Item, response?: string) => void;
  /**
   * A simplify lever's easier item was credited (spoken or checked): show it on the practice surface. Never an
   * affirmation of `currentItem`, never recorded; the full item comes back blank when the practice closes.
   */
  onPracticeSolved?: (practiceId: string, response: string, source: 'speech' | 'gesture') => void;
  /** The way the learner's work on the solved item shows, read in code (`TeachingWorkspaceOptions.wayShown`); null when it cannot tell. */
  wayShown?: (item: Item, index: number) => string | null;
  /** The next item changed for the way just recorded (`BossExplain.nextAfter`): same id; null leaves it. */
  nextAfter?: (way: string, solved: Item, next: Item) => Item | null;
  /** Once, with the finished record, and only under an evaluation provider. */
  onFinished?: (result: TeachingEvaluationResult) => void;
}

/** A placement the activity checked at its source. `cue` is the legacy runner's report of it. */
export interface GestureCommit { response: string; correct: boolean; cue: () => string;
  /** What a wrong answer shows, from the primitive's own check (`TeachingAttempt.miss`). */
  miss?: string;
  /** A wrong choice the surface had already shown to be wrong before this item's first check. */
  missedFirst?: string }

export interface WorkspaceRun<Item extends WorkspaceRunItem> {
  currentItem: Item;
  currentIndex: number;
  running: boolean;
  preparing: false;
  stage: 'asking' | 'affirmed' | 'done';
  currentSolved: boolean;
  canAttempt: boolean;
  /** Held while the solved item is on screen; the next item clears it. */
  revealHeld: boolean;
  /** A simplify lever's easier item is on screen in place of `currentItem`: its checks are practice. */
  practice: boolean;
  /** The practice item on screen has been credited and is held there (never `currentSolved`). */
  practiceSolved?: boolean;
  /** "How did you know?" is open about the solved `currentItem`: the screen stays as the learner left it. */
  explaining?: boolean;
  tutorSpeaking: boolean;
  cuedItemId: string;
  summary: null;
  /** A fact about the learner's work on the open item, sent to the tutor as host text. */
  noteLearner?: (facts: string) => void;
  /** A wrong pick on work that is only submitted when it is right (`useTeachingWorkspace.noteTry`). */
  noteTry: (what: string) => void;
  /** A tap-to-hear request (`useTeachingWorkspace.requestHear`): silent and host-authored, never a learner turn. */
  requestHear: (text: string, say?: string) => void;
  practiceSummary: TeachingSummary | null;
  /** The miss the session item's latest wrong attempt showed, for a lever whose content depends on it. */
  lastMiss?: string;
  teachingResult: TeachingEvaluationResult | null;
  start: () => Promise<void>;
  isAwaitingGesture: () => boolean;
  /** A hands turn closing on stillness. `right`: the placement is the answer as it stands, so it is checked sooner (`stillnessFor`). */
  armStillness: (commit: () => void, ms?: number, right?: boolean) => void;
  clearStillness: () => void;
  commitGesture: (gesture: GestureCommit) => void;
  presentStimulus: () => boolean;
  publishWorkspace: () => void;
  submitGestureAttempt: (cue: string) => never;
  micState: 'armed';
  statusLine: string;
  cancelListening: () => void;
}

/**
 * What a primitive that hosts both controllers renders from. The judged runner satisfies it
 * structurally and so does `WorkspaceRun`; the optional members exist on one side only.
 */
export interface LiveRun<Item> {
  currentItem: Item | null;
  currentIndex: number;
  running: boolean;
  preparing: boolean;
  stage: 'idle' | 'asking' | 'judging' | 'affirmed' | 'done';
  currentSolved: boolean;
  canAttempt: boolean;
  revealHeld: boolean;
  tutorSpeaking: boolean;
  cuedItemId: string | null;
  summary: JudgedRunSummary | null;
  start: () => Promise<void>;
  isAwaitingGesture: () => boolean;
  armStillness: (commit: () => void, ms?: number, right?: boolean) => void;
  clearStillness: () => void;
  submitGestureAttempt: (cue: string) => void;
  micState: 'idle' | 'opening' | 'armed';
  statusLine: string;
  cancelListening?: () => void;
  /** Workspace only. */
  commitGesture?: (gesture: GestureCommit) => void;
  presentStimulus?: () => boolean;
  publishWorkspace?: () => void;
  noteLearner?: (facts: string) => void;
  practiceSummary?: TeachingSummary | null;
  teachingResult?: TeachingEvaluationResult | null;
  /** Runner only. */
  runtimeControls?: { getState(): { suspended: boolean } };
  hearStimulus?: () => void;
}

/** Commit a checked placement through whichever controller is mounted. */
export function commitGesture(run: { commitGesture?: (g: GestureCommit) => void; submitGestureAttempt: (cue: string) => void },
  gesture: GestureCommit) {
  if (run.commitGesture) run.commitGesture(gesture);
  else run.submitGestureAttempt(gesture.cue());
}

const DEFAULT_STILLNESS_MS = 3000;
/** A finished placement is answered within about a second (DESIGN_PRINCIPLES D7). */
const RIGHT_STILLNESS_MS = 900;
/**
 * How long a placement stays still before it is checked. One that is right already is checked soon: three seconds of nothing after the
 * last apple read as Pip not noticing (2026-12-29). But never sooner than the child's own pace allows, so one who is still going past
 * the number is not credited on the way. One that is not right yet keeps the whole window, to go on or fix it, and is then checked.
 */
export const stillnessFor = (ms: number, right: boolean, longestGap: number): number =>
  right ? Math.min(ms, Math.max(RIGHT_STILLNESS_MS, longestGap * 1.5)) : ms;

export function useWorkspaceRunner<Item extends WorkspaceRunItem>(options: WorkspaceRunOptions<Item>): WorkspaceRun<Item> {
  const latest = useRef(options); latest.current = options;
  // Items the learner's way changed (`nextAfter`), by id. The session's ids never change; an item's content may,
  // before it opens.
  const adapted = useRef(new Map<string, Item>());
  const [, setAdaptedTick] = useState(0);
  const itemsNow = () => latest.current.items.map(i => adapted.current.get(i.id) ?? i);
  const items = options.items.map(i => adapted.current.get(i.id) ?? i);
  // The lesson's pin, a blend or `mixed` included, from the family wrapper (`workspacePin.ts`).
  const evalMode = useWorkspacePin();
  const stillness = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearStillness = useCallback(() => {
    if (stillness.current) clearTimeout(stillness.current);
    stillness.current = null;
  }, []);
  useEffect(() => clearStillness, [clearStillness]);
  /** The child's pace on this placement: when they last changed it, and the longest they took between two changes. */
  const pace = useRef({ at: 0, longest: 0 });
  /** The activity's own verdict on the placement being submitted, read by `checkResponse`. */
  const checked = useRef<{ itemId: string; correct: boolean } | null>(null);
  const opened = useRef<string | null>(null);
  /** Once per item, when its success is committed. */
  const affirmed = useRef(new Set<string>());
  const affirm = useCallback((item: Item | undefined, response?: string) => {
    if (!item || affirmed.current.has(item.id)) return;
    affirmed.current.add(item.id);
    latest.current.onAffirmed?.(item, response);
  }, []);
  const lesson = useTeachingWorkspace({
    instanceId: options.instanceId, primitiveId: options.primitiveId, objectiveId: options.objectiveId,
    planItemId: options.planItemId, workspace: options.workspace,
    items: items.map(item => ({ ...options.assignment(item),
      checkResponse: () => checked.current?.itemId === item.id ? checked.current.correct : null })),
    onItemOpened: (index, returned) => {
      const item = itemsNow()[index], o = latest.current;
      clearStillness(); checked.current = null; pace.current = { at: 0, longest: 0 };
      const retry = opened.current === item.id;
      opened.current = item.id;
      if (retry && returned && o.onPracticeClosed) o.onPracticeClosed(item, index);
      else if (retry) (o.onCorrectionRetry ?? (i => o.onItemOpened?.(i, index)))(item);
      else o.onItemOpened?.(item, index);
    },
    onPresentStimulus: index => latest.current.onPresentStimulus?.(itemsNow()[index], index),
    // At the commit, while the primitive still shows this item: a verdict that also advances
    // never renders the solved state, and the next item's reset would run first.
    onSolved: (index, response) => affirm(itemsNow()[index], response),
    checkPractice: itemId => checked.current?.itemId === itemId ? checked.current.correct : null,
    onPracticeSolved: (practiceId, response, source) => latest.current.onPracticeSolved?.(practiceId, response, source),
    ...(options.wayShown ? { wayShown: (index: number) => latest.current.wayShown!(itemsNow()[index], index) } : {}),
    onWay: (index, way) => {
      const all = itemsNow(), solved = all[index], next = all[index + 1];
      const changed = solved && next ? latest.current.nextAfter?.(way, solved, next) : null;
      if (!changed || changed.id !== next.id) return;
      adapted.current.set(next.id, changed);
      setAdaptedTick(t => t + 1);
    },
  });
  const { state } = lesson;
  const item = items[state.index];
  // A simpler item's success is practice: it never affirms, reveals or closes the session item.
  // The item stays solved, and on screen, through "how did you know?".
  const solved = (state.phase === 'checked' && !!state.lastResponse?.correct && !state.practice) || !!state.explain;
  const practiceSolved = state.phase === 'checked' && !!state.lastResponse?.correct && !!state.practice;

  useEffect(() => { if (solved) affirm(item, state.lastResponse?.response); }, [solved, item, affirm, state.lastResponse]);

  // Built from the scored session (`scoreSession`: the verdicts that moved the lesson) once the session completes.
  const teachingResult = lesson.scored
    ? teachingEvaluation(items.map(i => ({ ...options.assignment(i), checkResponse: () => null })), state, lesson.scored, evalMode)
    : null;
  const evaluationContext = useEvaluationContext();
  const submission = useWorkspaceSubmission();
  // Before any completion effect: the primitive's own submission waits for this runner's scored session.
  useLayoutEffect(() => { submission?.expect(); }, [submission]);
  const finished = useRef(false);
  useEffect(() => {
    if (!evaluationContext || !teachingResult || finished.current) return;
    finished.current = true;
    // First, so a primitive's submission waiting on the scored session goes out before `onFinished` runs.
    submission?.scored(teachingResult);
    latest.current.onFinished?.(teachingResult);
  });

  // Pip comes from the runner, not the primitive: it publishes only where the surface renders <PipDock /> and
  // <PipWorkspace> inside a bound mount (`pip/WorkspacePip.tsx`). Every runner, so a surface driving it directly
  // (di-word-problem-setup) gets Pip the same way as one behind `useWorkspaceProgressFor`. A practice item is its own scope.
  useRunnerPip({ instanceId: options.instanceId, itemId: item ? `${item.id}${state.practice ? '~practice' : ''}` : null,
    running: state.phase !== 'completed', solved: solved || !!practiceSolved });

  return { currentIndex: state.index, currentItem: item, running: state.phase !== 'completed', preparing: false,
    stage: state.phase === 'completed' ? 'done' : solved ? 'affirmed' : 'asking',
    currentSolved: solved, canAttempt: lesson.canAttempt, revealHeld: solved, practice: !!state.practice, practiceSolved, explaining: !!state.explain, tutorSpeaking: lesson.tutorSpeaking,
    cuedItemId: item.id, summary: null, practiceSummary: lesson.summary, teachingResult,
    lastMiss: lastMiss(state.attempts, item.id),
    start: async () => {}, isAwaitingGesture: lesson.isBlocked,
    armStillness: (commit, ms = DEFAULT_STILLNESS_MS, right = false) => {
      clearStillness();
      const now = Date.now(), { at, longest } = pace.current;
      pace.current = { at: now, longest: at ? Math.max(longest, now - at) : longest };
      stillness.current = setTimeout(() => { stillness.current = null; commit(); }, stillnessFor(ms, right, pace.current.longest));
    },
    clearStillness,
    commitGesture: ({ response, correct, miss, missedFirst }) => {
      clearStillness();
      pace.current = { at: 0, longest: 0 };
      checked.current = { itemId: lesson.currentItemId(), correct };
      lesson.submitGestureResponse(response, miss, missedFirst);
    },
    presentStimulus: () => !!lesson.present(), publishWorkspace: lesson.publishWorkspace, noteLearner: lesson.noteLearner,
    noteTry: lesson.noteTry, requestHear: lesson.requestHear,
    submitGestureAttempt: () => { throw new Error('Tutor-owned work accepts structured learner responses, never script cues'); },
    micState: 'armed', statusLine: state.phase === 'checked' ? 'Let us talk about your answer.' : 'We can work on this together.',
    cancelListening: lesson.stop };
}
