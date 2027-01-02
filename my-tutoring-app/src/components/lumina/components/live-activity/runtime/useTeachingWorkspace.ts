'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MutableRefObject } from 'react';
import { flushSync } from 'react-dom';
import { useLuminaAIContext } from '@/contexts/LuminaAIContext';
import { useLiveRuntimeActive, usePrimitiveRuntime } from './LiveRuntimeContext';
import { TeachingSession, teachingSummary } from './TeachingSession';
import { scoreSession } from './itemScoringContract';
import { OBSERVATION_TIMEOUT_MS, postObservation } from './observationContract';
import { abstainSpokenMiss, type KnownMiss, type SpokenMissDecision, type SpokenMissRequest } from './spokenMissContract';
import { abstainSpokenWay, type KnownWay, type SpokenWayDecision, type SpokenWayRequest } from './spokenWayContract';
import { SoundManager } from '../../../utils/SoundManager';
import { isFillerUtterance, latestLearnerUtterance, tutorReplyTo, WORDLESS_SOUND } from './learnerUtterance';
import { lastMiss, nextLever } from './observerLever';
import { useWorkspacePin } from './workspacePin';
import { useReportPracticeCredit } from './practiceCredit';
import { pinAllowsMissFromWords } from '../pinnedModes';
import { sessionLines, sessionMoveOn } from './sessionLines';
import { taskLine, type ExecutableAffordance, type RuntimeMount, type WorkspaceLever } from './contract';
import { viewAffordances } from './viewControl';
import { latestLearnerClip } from '../../../utils/learnerClip';
/** A teaching part's line waits for this much quiet from Pip and the child, */
const QUIET_BEFORE_LINE_MS = 700;
/** and the part moves on after this much quiet once she has said it. */
const AFTER_TEACHING_LINE_MS = 1500;
/** A child who has just spoken is given this long for Pip's reply to begin before a teaching line goes ahead. */
const REPLY_GRACE_MS = 6000;
import { isNotSure, NOT_SURE_TRIES, notRightLine, PIP_NOT_SURE, DIRECTED_LAST_FALLBACK, directedSpokenReply, HEARD_WAIT_MS, withHearing, DIRECTED_REPLY_TIMEOUT_MS, JUDGE_WAIT_MS, LINE_MOST_MS, NO_VOICE_MS, SPOKEN_ASK_AGAIN_MS, SPOKEN_SILENCE_MS, SPOKEN_TRIES, type SpokenQuestion } from './directedSpokenAnswer';
import { abstainSpokenHear, DECISIONS_HEAR_MODEL, HEAR_FLAG, type HearKey, type SpokenHearDecision, type SpokenHearRequest } from './spokenHearContract';

export interface TeachingItem {
  id: string;
  task: string;
  /** Full assignment answer for tutor-feedback assessment, not a transcript parser. */
  expectedAnswer?: string;
  response: 'speech' | 'gesture';
  /**
   * A spoken item whose activity check also takes a gesture (a number the learner may say or tap). Speech is
   * judged from tutor feedback as on any spoken item; a gesture is checked by the activity and ends the pending
   * spoken answer. Gesture items ignore it.
   */
  acceptsGesture?: boolean;
  /** Checks gesture submissions only. Speech is judged by the tutor. The key stays private. */
  checkResponse: (response: string) => boolean | null;
  /**
   * A spoken item's known wrong answers, in precedence order (the family's `<x>SpokenMisses(item)`). The
   * `spoken_miss` observer maps a pending answer onto one of them, and a not-credited verdict records it as the
   * attempt's `miss`, as a gesture check does. Never published to the tutor: the patterns state the key.
   */
  misses?: KnownMiss[];
  /**
   * The known ways of solving that a "how did you know?" turn listens for (`spokenWayContract.ts`). The `spoken_way`
   * observer maps the learner's explanation onto one, recorded on the solved item's attempt. Never published to the tutor.
   */
  ways?: KnownWay[];
  /**
   * "How did you know?" after this item is solved (`bossExplain.ts`): the ask, its meaning key, and the known ways.
   * Opened only when the work did not show the way (`wayShown`), never twice in a row, never after help.
   */
  explain?: { task: string; expectedAnswer: string; ways: KnownWay[] };
  /**
   * The closed key the learner's clip is heard blind against (`spoken_hear`: the model picks what was said among
   * options code builds from this key and `misses`, never told the answer); that reading names the miss, and the
   * transcript reading stands when there is no clip or no pick. Set by the spoken preset (`hearKeyOf`), not a primitive.
   */
  hear?: HearKey;
  /** The answer is this speech sound ("fff"), no word. Set by the spoken preset (`isSpokenSound`), not a primitive. */
  sound?: string;
}
/**
 * What a primitive sets on `workspace.current` in a layout effect; the hook publishes it after every
 * render (handoff 19, slice 3). Only `objects` and `facts` are required: a binding with no
 * demonstration or timed stimulus leaves the rest out, and the defaults below apply.
 */
export interface TeachingWorkspace {
  objects: Array<{ id: string; label: string; selected: boolean; group?: string }>;
  facts: Record<string, string | number>;
  /** What is so on the board once the task is right, for an item worked by hand. Only the lesson director is told: her lines for a right
   *  answer were guesses without it ("The shell says sss, like apple!", 2026-12-28). */
  whenRight?: string;
  /** Ids the tutor has marked. Default none. */
  demonstration?: string[];
  /** Default true. False while a stimulus is still pending (a flash not yet shown, a die not yet rolled). */
  readyForResponse?: boolean;
  /**
   * An ungraded stretch on the way to this item (a section taught before its check). The tutor is offered nothing that
   * would count as help on the item, and speech heard here is no answer to it. Default false.
   */
  teaching?: boolean;
  /** While `teaching`: move on to the next section or the check, as the learner's Next button does. */
  nextSection?: () => void;
  /**
   * While `teaching`: the exact words Pip says to teach this part, when the activity wrote them. Under the lesson director the
   * runtime says it and moves on (`nextSection`) once she has said it (`teachUnderDirector`); the activity never speaks or moves on
   * itself (Chris, 2026-12-29: "boss modes are designed to entirely control the wiring"). The free tutor teaches in her own words.
   */
  teachLine?: string;
  /** The tutor may mark `objects` (`mark`). Default false. */
  canDemonstrate?: boolean;
  /** A timed stimulus the tutor may present (`onPresentStimulus`). Default false. */
  canPresent?: boolean;
  mark?: (ids: string[]) => void;
  /** Clears marks and a presented stimulus when the item reopens or the activity is suspended. */
  clearPresentation?: () => void;
  /** The levers the primitive declares on its current item (`/add-support-tiers`). */
  levers?: WorkspaceLever[];
  /**
   * Pull one lever as a synchronous commit: the screen and the scene change before this returns.
   * `true` for a help lever; for a simplify lever, the simpler item now on screen in place of the
   * current one; or a refusal the tutor reads, leaving everything unchanged.
   */
  pullLever?: (id: string) => LeverPull;
  /** The simpler item is done: put the session item back on screen. Retry on the simpler item keeps it. */
  endPractice?: () => void;
}
export type LeverPull = true | string | { practice: TeachingAssignment };
/** An item as the tutor and the outcome observer are told it, without the private checker. */
export type TeachingAssignment = Omit<TeachingItem, 'checkResponse'>;
/**
 * What the tutor and the outcome observer are shown about the current item. Each domain
 * builds it with a pure `workspaceScene`, so the component and the verdict probe
 * (`scripts/tutor-verdict-probe.mjs`) send the same model input.
 */
export type WorkspaceScene = Pick<TeachingWorkspace, 'objects' | 'facts'>;
export interface TeachingWorkspaceOptions {
  instanceId: string; primitiveId: string; objectiveId?: string; planItemId?: string;
  items: TeachingItem[];
  workspace: MutableRefObject<TeachingWorkspace | null>;
  /** `returned`: the full item is back after a practice item (a simplify lever), blank. */
  onItemOpened?: (index: number, returned?: boolean) => void;
  onPresentStimulus?: (index: number) => void;
  /**
   * A correct response was just committed for the item at `index`, synchronously and before any
   * advance. A verdict that also advances never renders the checked phase, so a primitive that
   * reveals or records on success reads its own state here rather than from a later render.
   */
  onSolved?: (index: number, response: string) => void;
  /** The activity's own check of a gesture on a simpler (practice) item, as `checkResponse` for a session item. */
  checkPractice?: (itemId: string, response: string) => boolean | null;
  /**
   * A correct response was just committed on the simpler (practice) item `practiceId`, spoken or checked, before any
   * return to the full item. `onSolved` never fires for practice: the session item is not solved, and nothing is
   * recorded. The primitive shows the credit on the practice surface here (VB-F1: a spoken credit showed nothing).
   */
  onPracticeSolved?: (practiceId: string, response: string, source: 'speech' | 'gesture') => void;
  /**
   * The way the learner's own work on the solved item at `index` shows (`TeachingItem.explain.ways` ids: a hop of ten
   * on a number line is `jumped_by_tens`), read in code; null when the work cannot tell. A shown way is recorded and
   * the item is not asked "how did you know?".
   */
  wayShown?: (index: number) => string | null;
  /** A way was just recorded on the solved item at `index`, from its work or from the learner's words, before any advance. */
  onWay?: (index: number, way: string) => void;
}
const noSubscription = () => () => {};
/** No scene yet is not ready; a scene that does not say otherwise is. */
const isReady = (w: TeachingWorkspace | null | undefined) => !!w && w.readyForResponse !== false;
const nameSpokenMiss = postObservation<SpokenMissRequest, SpokenMissDecision>('/api/lumina/observe-spoken-miss', abstainSpokenMiss);
const nameSpokenWay = postObservation<SpokenWayRequest, SpokenWayDecision>('/api/lumina/observe-spoken-way', abstainSpokenWay);
const hearSpoken = postObservation<SpokenHearRequest, SpokenHearDecision>('/api/lumina/observe-spoken-hear', abstainSpokenHear);
/** A blind hearing takes 0.5-2 s; one later than this is no help to the verdict it would inform. */
const HEAR_TIMEOUT_MS = 6000;
/**
 * A number's path through its turning points: a move in the same direction extends the last step, a reversal adds
 * one, and the host's own change (a lever, a demonstration) replaces the last value without making a turn. Six at most.
 */
export const turnTo = (path: number[], value: number, host = false): number[] => {
  const last = path.at(-1);
  if (last === undefined) return [value];
  if (value === last) return path;
  if (host) return [...path.slice(0, -1), value];
  const before = path.at(-2);
  const next = before !== undefined && Math.sign(last - before) === Math.sign(value - last) ? [...path.slice(0, -1), value] : [...path, value];
  return next.slice(-6);
};
/** How long the learner's changed work sits still before the tutor is told they stopped. */
export const WORK_PAUSE_MS = 5000;

/** Shared live teaching lifecycle. Domain bindings provide tasks, scene facts and a response checker. */
export function useTeachingWorkspace(options: TeachingWorkspaceOptions) {
  const ai = useLuminaAIContext();
  // The mount's mode is the lesson's pin, from the family wrapper (`workspacePin.ts`).
  const evalMode = useWorkspacePin();
  const active = useLiveRuntimeActive();
  const activeRef = useRef(active); activeRef.current = active;
  const latest = useRef(options);
  const aiRef = useRef(ai);
  useLayoutEffect(() => { latest.current = options; aiRef.current = ai; });
  const session = useMemo(() => new TeachingSession(options.items.map(i => i.id)), [options.instanceId]);
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  // A credited practice item is shown by the bound mount's scope (VB-F1); it never solves the session item.
  useReportPracticeCredit(!!state.practice && state.phase === 'checked' && !!state.lastResponse?.correct);
  const celebratedItems = useMemo(() => new Set<string>(), [session]);
  useEffect(() => {
    for (const attempt of state.attempts) if (attempt.correct && !celebratedItems.has(attempt.itemId)) {
      celebratedItems.add(attempt.itemId);
      SoundManager.playCorrect();
    }
  }, [state.attempts, celebratedItems]);
  const mounted = useRef(false), suspended = useRef(false), gestureSequence = useRef(0);
  const presentations = useRef(new Set<string>());
  const speechFloor = useRef(ai.conversation.length);
  const wasReady = useRef(false);
  const examinedSpeech = useRef(new Set<string>());
  const pendingSpeech = useRef<{ id: string; text: string } | null>(null);
  const directedReply = useRef<AbortController | null>(null);
  /** The miss reading of the pending answer; `miss` is set once it lands, before the tutor's reply. `heard`: the blind
   *  audio reading (`spoken_hear`) settled it, and the transcript reading (median 165 ms) no longer may. */
  const spokenMiss = useRef<{ speechId: string; miss: string | null; abort: AbortController; heard?: SpokenHearDecision; hearing?: Promise<void> } | null>(null);
  /** The way reading of the pending explanation on a "how did you know?" item (`spoken_way`); `way` is set once it lands. */
  const spokenWay = useRef<{ speechId: string; way: string | null; abort: AbortController } | null>(null);
  const dropSpokenMiss = () => {
    const dropped = spokenMiss.current; spokenMiss.current = null; dropped?.abort.abort();
    const droppedWay = spokenWay.current; spokenWay.current = null; droppedWay?.abort.abort();
  };
  /** The simpler item a simplify lever put on screen; the session holds only its id. */
  const practiceItem = useRef<TeachingItem | null>(null);
  /** The "how did you know?" turn about a solved item: a spoken item of its own, ungraded. */
  const explainItem = (i: TeachingItem): TeachingItem => ({ id: `${i.id}~how`, task: i.explain!.task, response: 'speech',
    expectedAnswer: i.explain!.expectedAnswer, ways: i.explain!.ways, checkResponse: () => null });
  /** The index of the last item asked "how did you know?": never two in a row. */
  const explained = useRef(-2);
  const itemAt = (s: { index: number; practice: string | null; explain: string | null }) =>
    s.practice && practiceItem.current?.id === s.practice ? practiceItem.current
      : s.explain ? explainItem(latest.current.items[s.index]) : latest.current.items[s.index];
  const item = state.practice && practiceItem.current?.id === state.practice ? practiceItem.current : options.items[state.index];
  const currentItem = () => itemAt(session.getSnapshot());
  /**
   * The learner's work on the open item, for the pause fact below: the objects' signature, whether the learner has
   * changed it since the item opened or was last checked, and the signature the tutor was last told about. A change
   * within a moment of a runtime action (a lever, a demonstration) is the host's, not the learner's.
   */
  const work = useRef({ key: '', sig: '', touched: false, noted: '', hostAt: 0, history: {} as Record<string, number[]> });
  const [workTick, setWorkTick] = useState(0);
  const lastSpeech = () => {
    if (aiRef.current.sharedVoiceTurns?.isVoiceActive()) return null;
    return latestLearnerUtterance(aiRef.current.conversation, speechFloor.current);
  };
  const checkResponse = (text: string) => currentItem().checkResponse(text);
  const commit = (fn: () => boolean) => {
    if (!mounted.current || !activeRef.current || suspended.current) return false;
    let applied = false;
    work.current.hostAt = Date.now();
    flushSync(() => { applied = fn(); });
    return applied;
  };
  /** A new response scope on the same surface: speech heard before it is not an answer to it. */
  const rescope = () => {
    pendingSpeech.current = null; dropSpokenMiss();
    speechFloor.current = aiRef.current.conversation.length;
    wasReady.current = false;
  };
  /**
   * A session item was just credited. Its work may show how the learner solved it (recorded); otherwise, if it carries
   * "how did you know?", the turn opens on the same screen. Not twice in a row, and not after help.
   */
  const afterSolved = () => {
    const s = session.getSnapshot();
    if (s.practice || s.explain || s.phase !== 'checked' || !s.lastResponse?.correct) return false;
    const i = latest.current.items[s.index];
    const shown = latest.current.wayShown?.(s.index) ?? null;
    if (shown) { if (session.noteWay(shown, 'work')) latest.current.onWay?.(s.index, shown); return false; }
    // After help, the way is the help's: only work the learner did alone is asked about.
    if (!i.explain?.ways.length || s.assisted || explained.current === s.index - 1) return false;
    if (!session.openExplain(`${i.id}~how`)) return false;
    explained.current = s.index;
    rescope();
    return true;
  };
  const closePractice = () => {
    if (!session.closePractice()) return false;
    practiceItem.current = null;
    latest.current.workspace.current?.endPractice?.();
    reset(true);
    return true;
  };
  const reset = (returned = false) => {
    pendingSpeech.current = null; dropSpokenMiss();
    latest.current.workspace.current?.clearPresentation?.();
    latest.current.onItemOpened?.(session.getSnapshot().index, returned);
    speechFloor.current = aiRef.current.conversation.length;
    wasReady.current = false;
  };
  const present = () => commit(() => {
    const i = currentItem(), s = session.getSnapshot();
    if (s.phase !== 'working' || !latest.current.workspace.current?.canPresent || !latest.current.onPresentStimulus) return false;
    if (presentations.current.has(i.id)) session.assist();
    presentations.current.add(i.id);
    latest.current.onPresentStimulus(s.index);
    return true;
  });
  const mount = useMemo<RuntimeMount>(() => ({ instanceId: options.instanceId,
    objectiveId: options.objectiveId || options.primitiveId + '-practice', planItemId: options.planItemId || options.instanceId,
    primitiveId: options.primitiveId, evalMode,
    adapter: {
      getTutorState: () => {
        const s = session.getSnapshot(), i = currentItem(), w = latest.current.workspace.current;
        const response = s.lastResponse;
        return { itemId: i.id, phase: suspended.current ? 'paused' : s.phase, task: i.task, completed: s.phase === 'completed',
          // The solved item stays on screen; this answer is never scored, and any honest way is right.
          ...(s.explain ? { explaining: latest.current.items[s.index].id } : {}),
          evidence: { attemptNumber: s.attempts.filter(a => a.itemId === i.id).length,
            correctness: response ? response.correct ? 'correct' : 'incorrect' : 'unknown',
            recentResponses: response ? [{ response: response.response, source: response.source, recognition: 'clear' }] : [] },
          demand: { ...w?.facts, ...(workHistory() ? { workHistory: workHistory() } : {}), response: i.response,
            presentation: isReady(w) ? 'ready' : 'not ready' },
          support: { level: s.assisted ? 2 : 0, answerExposure: s.answerExposure },
          workspace: { progression: 'observer', ...(w?.teaching ? { teaching: true } : {}), objects: w?.objects ?? [], demonstration: w?.demonstration ?? [],
            ...(w?.levers?.length ? { levers: w.levers } : {}),
            ...(s.practice ? { practice: { returnsTo: latest.current.items[s.index].id } } : {}),
            ...(i.expectedAnswer !== undefined ? { expectedAnswer: i.expectedAnswer } : {}), ...(i.sound ? { answerSound: i.sound } : {}),
            ...(aiRef.current.directed && w?.whenRight && !w.teaching ? { whenRight: w.whenRight } : {}),
            ...(s.phase === 'checked' && s.lastResponse?.correct && !s.practice && s.index === latest.current.items.length - 1 ? { finishing: true } : {}),
            ...(pendingSpeech.current ? { pendingResponse: pendingSpeech.current } : {}),
            lastResponse: response, attempts: s.attempts.slice(-20) } };
      },
      getAffordances: () => {
        const s = session.getSnapshot(), i = currentItem(), w = latest.current.workspace.current;
        if (!mounted.current || !activeRef.current || suspended.current || s.phase === 'completed') return [];
        // A teaching stretch offers nothing that counts as help on the item; only moving on, when the primitive can
        // (a pre-reader does not find a Next button: Chris, 2026-12-27).
        if (w?.teaching) {
          const next = w.nextSection;
          return [...(next ? [{ action: { type: 'workspace' as const, operation: 'next_section' },
            description: 'Show the next part of the lesson, as the learner\'s Next button does. Call it yourself as soon as every key '
              + 'idea of this part is taught and the learner has answered your last question, so the learner never waits or hunts '
              + 'for Next. No parameters. Then stop talking: the next part comes on screen and you are asked to teach it.',
            execute: () => commit(() => { next(); return true; }) }] : []), ...viewAffordances()];
        }
        const actions: ExecutableAffordance[] = [];
        const operation = (name: string, description: string, execute: ExecutableAffordance['execute'], assisted = false, exposure: 'none' | 'full' = 'none') => {
          actions.push({ action: { type: 'workspace', operation: name }, description, execute,
            ...(assisted ? { assistance: { level: 2, answerExposure: exposure } } : {}) });
        };
        // A lever on offer changes the screen and records the help itself; begin_help described as THE
        // step before guiding questions drew the tutor into words instead (number-line bench 09-27: 0/3 pulls).
        const leverOffered = !!w?.pullLever && !!w.levers?.some(l => !l.pulled) && !s.practice;
        operation('begin_help', leverOffered
          ? 'Begin a teaching exchange in words only. Records assistance without submitting an answer. No parameters. '
            + 'When the learner is stuck on this item, use pull_lever instead: it changes the screen and records the help itself.'
          : 'Begin a teaching exchange. Use before verbal help, questions that guide the solution, or demonstration. Records assistance without submitting an answer. No parameters.',
          input => !input?.targets?.length && commit(() => session.assist()), true);
        if (w?.objects.length && w.canDemonstrate && w.mark) {
          operation('demonstrate', 'Mark whole visible objects for a tutor demonstration. Supply targets from workspace.objects; [] clears it. These marks are NOT learner responses and do not change the assignment target. Only describe the marked objects; this action does not mark individual sides, corners, or other unregistered parts. Explain, then let the learner try.', input => {
            if (!Array.isArray(input?.targets)) return 'demonstrate needs targets: ids from workspace.objects, or [] to clear the marks.';
            const unknown = input.targets.filter(id => !latest.current.workspace.current?.objects.some(o => o.id === id));
            if (unknown.length) return `Not in workspace.objects: ${unknown.join(', ')}. Use ids listed there.`;
            return commit(() => { session.assist('full'); latest.current.workspace.current!.mark!(input.targets!); return true; });
          }, true, 'full');
        }
        const pullable = w?.levers?.filter(l => !l.pulled) ?? [];
        if (pullable.length && w?.pullLever && !s.practice && !s.explain && !(s.phase === 'checked' && s.lastResponse?.correct)) operation('pull_lever',
          'Pull one lever from workspace.levers on this item when the learner is stuck: pick the one whose "when" fits why. '
          + 'It changes the screen and is recorded as help. Supply lever: its id (without one, the first help lever is pulled). Wait for the visible result, then say what changed, '
          + 'in your own words, and let the learner try. A simplify lever opens an easier practice item first; the full item comes back after it.',
          input => {
            // A call without a lever pulls the one the observer would (number-line --audio 09-27: the tutor sent
            // pull_lever {} and the refusal left the stuck learner waiting for the observer).
            const levers = latest.current.workspace.current?.levers ?? [];
            const id = input?.lever || nextLever(levers, lastMiss(session.getSnapshot().attempts, currentItem().id));
            if (!id) return 'Every lever on this item is already pulled; their changes are on screen.';
            const lever = levers.find(l => l.id === id);
            if (!lever) return `No lever ${id} here. Levers: ${levers.map(l => l.id).join(', ')}.`;
            if (lever.pulled) return `${id} is already pulled; its change is on screen.`;
            let refusal: string | null = null;
            const applied = commit(() => {
              const pulled = latest.current.workspace.current?.pullLever?.(id);
              if (pulled === undefined || typeof pulled === 'string') { refusal = pulled ?? 'This item has no levers now.'; return false; }
              if (pulled !== true) {
                practiceItem.current = { ...pulled.practice, checkResponse: response =>
                  latest.current.checkPractice?.(pulled.practice.id, response) ?? null };
                if (!session.openPractice(pulled.practice.id)) {
                  practiceItem.current = null; latest.current.workspace.current?.endPractice?.();
                  refusal = 'The easier item could not open here.'; return false;
                }
                rescope();
              }
              session.assist('none', id);
              return true;
            });
            return refusal ?? applied;
          }, true);
        if (w?.canPresent && latest.current.onPresentStimulus && s.phase === 'working' && !s.explain) operation('present',
          // Nothing re-prompts the tutor after the receipt: add-sub 09-28 told the story around present and never asked.
          'Present this timed stimulus. Use only after preparing the learner; a repeat is assisted practice. No parameters. '
          + 'Nothing prompts you after it: once it is visible, say the rest of the task, ending with its question, in that same turn.', input =>
          !input?.targets?.length && present(), presentations.current.has(i.id));
        if (i.response === 'speech' && pendingSpeech.current) actions.push({ controller: 'observer',
          action: { type: 'workspace', operation: 'apply_tutor_verdict' },
          description: 'Record observed tutor feedback for this spoken turn and its settled transition.',
          execute: input => {
            const d = input?.dialogue, pending = pendingSpeech.current;
            // "How did you know?" moves on after any answer: "I don't know" is honest, never wrong.
            if (!d || !pending || (d.transition === 'advance' && d.verdict !== 'correct' && !s.explain)) return false;
            // The tutor credited what it heard, and the learner may have spoken again before the reading landed
            // (2026-10-17 knowledge-check). A credit stands on the utterance it judged. A correction of an earlier
            // utterance does not override a newer answer still waiting for feedback.
            const speech = d.responseId === pending.id ? pending
              : d.verdict === 'correct' && d.responseText !== undefined ? { id: d.responseId, text: d.responseText } : null;
            // The corrected try still goes in the record: a child who tried again quickly had it lost (letter S lesson, 2026-12-29).
            // The newer answer keeps waiting for its own verdict, and nothing on the board changes.
            if (!speech && d.responseText !== undefined && !d.fromWords && !s.explain) return commit(() =>
              session.submit(d.responseId, d.responseText!, 'speech', false, true, d.tutor) && session.retry());
            if (!speech) return false;
            // Only a reading of THIS answer that has already landed; a late one is dropped, never attached afterwards.
            const miss = d.verdict !== 'correct' && spokenMiss.current?.speechId === speech.id ? spokenMiss.current.miss ?? undefined : undefined;
            // The way the learner said they solved it, on a credited explanation only, and only once its reading has landed.
            const way = s.explain && d.verdict === 'correct' && spokenWay.current?.speechId === speech.id ? spokenWay.current.way ?? undefined : undefined;
            if (d.verdict === 'correct' && spokenMiss.current?.speechId === speech.id) flagCreditedMiss(spokenMiss.current.heard);
            // RP-2: a verdict from the learner's words stands only on a named miss, in a mode whose pilot allows it.
            if (d.fromWords && (!miss || !pinAllowsMissFromWords(options.primitiveId, evalMode))) return false;
            return commit(() => {
              if (!session.submit(speech.id, speech.text, 'speech', d.verdict === 'correct', true, d.tutor, miss)) return false;
              pendingSpeech.current = null; dropSpokenMiss();
              const credited = session.getSnapshot();
              if (credited.explain) {
                if (way && session.noteWay(way, 'words')) latest.current.onWay?.(credited.index, way);
                // The solved work stays on screen through the talk: a retry reopens the question, not the board.
                if (d.transition === 'retry') { session.retry(); rescope(); }
              } else if (d.verdict === 'correct' && !credited.practice) {
                latest.current.onSolved?.(credited.index, speech.text);
                // "How did you know?" opens in place of the advance the tutor asked for.
                if (afterSolved()) return true;
              } else if (d.verdict === 'correct') latest.current.onPracticeSolved?.(credited.practice!, speech.text, 'speech');
              if (d.transition === 'retry' && !credited.explain) { session.retry(); reset(); }
              if (d.transition === 'advance' && session.getSnapshot().practice) closePractice();
              else if (d.transition === 'advance') {
                session.advance();
                if (session.getSnapshot().phase !== 'completed') reset();
                else runtime?.afterVisibleResponse(() => { if (mounted.current) runtime.requestCompletion(); });
              }
              return true;
            });
          } });
        if (s.phase === 'checked' && s.explain) actions.push({ controller: 'observer', action: { type: 'retry' },
          description: 'Ask "how did you know?" again. The solved work stays on screen.',
          execute: () => commit(() => { if (!session.retry()) return false; rescope(); return true; }) });
        else if (s.phase === 'checked') actions.push({ controller: 'observer', action: { type: 'retry' },
          description: 'Reopen this same item and clear the working surface. Preserve all attempts and assistance. No automatic correction or speech.',
          execute: () => commit(() => { if (!session.retry()) return false; reset(); return true; }) });
        if (s.phase === 'checked' && s.lastResponse?.correct && s.practice) actions.push({ controller: 'observer', action: { type: 'advance' },
          description: 'After discussing the easier practice item, return to the full item it stood in for, blank. Its levers and assistance stay recorded.',
          execute: () => commit(closePractice) });
        else if (s.phase === 'checked' && (s.lastResponse?.correct || s.explain)) actions.push({ controller: 'observer', action: { type: 'advance' },
          description: 'After discussing the checked success, open the next blank item, or finish if this is the last. The new item has no inherited assistance.',
          execute: () => commit(() => {
            if (!session.advance()) return false;
            if (session.getSnapshot().phase !== 'completed') reset();
            else runtime?.afterVisibleResponse(() => { if (mounted.current) runtime.requestCompletion(); });
            return true;
          }) });
        // The lever first: a stuck learner's tutor reads the choices in order.
        const lever = actions.findIndex(a => a.action.type === 'workspace' && a.action.operation === 'pull_lever');
        if (lever > 0) actions.unshift(...actions.splice(lever, 1));
        return actions;
      },
      acceptsMissFromWords: responseId => pinAllowsMissFromWords(options.primitiveId, evalMode) && pendingSpeech.current?.id === responseId
        && spokenMiss.current?.speechId === responseId && !!spokenMiss.current.miss,
      suspension: { suspend: () => { suspended.current = true; latest.current.workspace.current?.clearPresentation?.(); },
        resume: () => { suspended.current = false; } },
    },
  }), [options.instanceId, options.primitiveId, options.objectiveId, options.planItemId, evalMode, session]);
  useLayoutEffect(() => { mounted.current = true; suspended.current = false; return () => {
    mounted.current = false; suspended.current = true; pendingSpeech.current = null; dropSpokenMiss();
  }; }, [mount]);
  const { runtime, changed } = usePrimitiveRuntime(mount);
  const runtimeStatus = useSyncExternalStore(runtime?.subscribe ?? noSubscription,
    () => runtime?.getSnapshot().status ?? 'empty', () => 'empty');
  const settledSummary = useRef<ReturnType<typeof teachingSummary>>(null);
  if (runtimeStatus === 'completed' && runtime?.getSnapshot().instanceId === options.instanceId) {
    settledSummary.current = teachingSummary(options.items.map(i => i.id), state);
  }
  const summary = settledSummary.current;
  // The record is the verdicts that moved the lesson (`scoreSession`); nothing re-grades a spoken answer afterwards.
  const scored = useMemo(() => summary ? scoreSession(options.items.map(i => i.id), state) : null, [summary, state, options.items]);
  useEffect(() => {
    if (!active || !runtime || !settledSummary.current) return;
    const restoreCompletion = () => {
      const snapshot = runtime.getSnapshot();
      if (snapshot.instanceId === options.instanceId && snapshot.status === 'active'
          && snapshot.task?.completed && snapshot.visibleRevision === snapshot.revision) runtime.requestCompletion();
    };
    const off = runtime.subscribe(restoreCompletion); restoreCompletion();
    return off;
  }, [active, runtime, runtimeStatus, options.instanceId]);
  useLayoutEffect(() => {
    // A focus/reconnect boundary cannot reuse speech heard on another surface.
    pendingSpeech.current = null; dropSpokenMiss();
    speechFloor.current = aiRef.current.conversation.length;
    wasReady.current = false;
  }, [active, ai.isConnected, ai.sessionResumeCount]);
  useEffect(() => { reset(); }, [session]);
  // The primitive's layout effects set `workspace.current`; this passive effect runs after all of them, in
  // this component and its children, so every render's scene reaches the tutor without a publish call of its own.
  // Unchanged scenes publish nothing (`changed` compares).
  useEffect(() => { if (mounted.current) { tellQuestion(); publishWorkspace(); teachUnderDirector(); } });
  useEffect(() => ai.sharedVoiceTurns?.subscribe({
    onTurnClose: () => { void Promise.resolve().then(() => { if (mounted.current) publishWorkspace(); }); },
  }), [ai.sharedVoiceTurns, changed]);
  const publishWorkspace = () => {
    if (!activeRef.current) return;
    const ready = isReady(latest.current.workspace.current) && !latest.current.workspace.current?.teaching;
    if (ready && !wasReady.current) speechFloor.current = aiRef.current.conversation.length;
    wasReady.current = ready;
    // Spoken input supplies context. Completed tutor feedback owns its judgment;
    // gestures retain the activity checker at their source.
    const speech = lastSpeech();
    if (ready && mounted.current && !suspended.current && currentItem().response === 'speech'
        && (session.getSnapshot().phase === 'working' || session.getSnapshot().phase === 'checked' && session.getSnapshot().lastResponse?.correct === false) && speech
        && !examinedSpeech.current.has(speech.id)) {
      examinedSpeech.current.add(speech.id);
      // Begun before this question was on the board: "Mm." for moon came a moment after sun opened, and was judged as sun (2027-01-02).
      if (aiRef.current.directed && speech.question !== undefined && speech.question !== questionId()) {
        runtime?.trace.record({ stage: 'learner_response', status: 'ignored', reason: 'The child began this before the question on the board.', input: { utterance: speech.text, question: speech.question } });
        trackWork(); changed();
        return;
      }
      // Every finished turn opens the answer the tutor's verdict lands on, whatever the transcript reads: she heard the
      // audio (USER RULING 2026-11-13: if the tutor says right, it is right; wrong, it is wrong).
      pendingSpeech.current = { id: speech.id, text: speech.text };
      runtime?.trace.record({ stage: 'learner_response', status: 'context', reason: 'Awaiting tutor feedback; transcript is supporting context.',
        input: { task: currentItem().task, utterance: speech.text,
          scope: { instanceId: latest.current.instanceId, itemId: currentItem().id } } });
      observeSpokenMiss(speech);
      if (aiRef.current.directed) { if (told.current.question?.id === questionId()) pipAnswered(speech); else answerUnderDirector(speech); }
    }
    trackWork();
    changed();
  };
  const trackWork = () => {
    const s = session.getSnapshot(), w = work.current, scene = latest.current.workspace.current;
    // Objects and facts both: Ten Frame, Number Bond and Place Value publish no objects and carry the work in facts.
    // A lever's note, the practice flag and the child agent's line are the host's, not the learner's.
    const { onScreen: _onScreen, practice: _practice, afterAMiss: _afterAMiss, ...facts } = scene?.facts ?? {};
    const sig = JSON.stringify([(scene?.objects ?? []).map(o => [o.id, o.label, o.selected, o.group ?? '']), facts]);
    // The task too: a new task on the same item (a taught section, then its check) is the host's change, not work.
    const key = `${currentItem().id}:${s.practice ?? ''}:${currentItem().task}`;
    const numbers = Object.entries(facts).filter((e): e is [string, number] => typeof e[1] === 'number');
    if (w.key !== key) {
      Object.assign(w, { key, sig, touched: false, noted: '', history: Object.fromEntries(numbers.map(([k, v]) => [k, [v]])) });
      return;
    }
    if (s.phase !== 'working') { Object.assign(w, { sig, touched: false, noted: '' }); return; }
    if (sig === w.sig) return;
    w.sig = sig;
    const host = Date.now() - w.hostAt < 1500;
    for (const [k, v] of numbers) w.history[k] = turnTo(w.history[k] ?? [], v, host);
    if (host) return;
    w.touched = true;
    setWorkTick(t => t + 1);
  };
  /** How the learner's numbers moved on this item, where they turned back: "markedOnBoard 0 → 10 → 9". Every family
   *  gets it from the facts it already publishes, so the credit rule can name a self-correction. */
  const workHistory = () => Object.entries(work.current.history).filter(([, path]) => path.length >= 3)
    .map(([k, path]) => `${k} ${path.join(' → ')}`).join('; ');
  // The learner changed their work and then stopped without submitting it: a moment to teach, so the tutor is told
  // it happened, once per state of the work, after it has finished speaking. A fact, no instruction; the doctrine
  // keeps the step with the learner. Nothing is sent before the learner has touched the work (reading and thinking
  // time), on spoken items, or on a one-tap answer (the tap submits). Counting-board build_n, text replay and Live
  // A/B 2026-10-07: with the fact the tutor taught during the build; without a rule it did the counting itself.
  useEffect(() => {
    const w = work.current;
    if (!w.touched || w.noted === w.sig || state.phase !== 'working' || ai.isAudioPlaying || (item.response !== 'gesture' && !item.acceptsGesture)) return;
    const sig = w.sig;
    const timer = setTimeout(() => {
      if (work.current.sig !== sig || !work.current.touched || aiRef.current.isAudioPlaying) return;
      work.current.noted = sig;
      const scene = latest.current.workspace.current;
      // The director's tutor sees no board of its own: told only that the child had stopped, she cheered on a wrong shell (2026-12-28).
      const board = aiRef.current.directed && scene?.whenRight
        ? ` On the board now: ${JSON.stringify(scene.objects.length ? scene.objects.map(o => o.label + (o.selected ? ' (chosen)' : '')) : scene.facts.shownWork ?? scene.facts).slice(0, 700)}. It is right when: ${scene.whenRight.slice(0, 300)}` : '';
      noteLearner(`The learner changed their work and has stopped for ${WORK_PAUSE_MS / 1000} seconds without submitting it.${board}`);
    }, WORK_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [workTick, state.phase, ai.isAudioPlaying, item.id, item.response, item.acceptsGesture]);

  /** The spoken question on screen under the director: the answers it has had, and whether Pip is closing it. */
  const asked = useRef({ key: '', tries: 0, quiet: 0, unsure: 0, replied: true, closing: false });
  const askedNow = () => {
    const s = session.getSnapshot(), key = `${s.index}:${currentItem().id}`;
    if (asked.current.key !== key) asked.current = { key, tries: 0, quiet: 0, unsure: 0, replied: true, closing: false };
    return asked.current;
  };
  const questionId = () => `${latest.current.instanceId}|${session.getSnapshot().index}:${currentItem().id}`;
  /** The spoken question Pip has been told, so she can answer the child's recording herself. Under the director, every question with a key;
   *  in an ordinary lesson she hears the child anyway, and needs it only for a sound OpenAI's detector takes for no speech. */
  const told = useRef<{ question: SpokenQuestion | null; sent: string }>({ question: null, sent: '' });
  const tellQuestion = (open = true) => {
    const ai = aiRef.current, s = session.getSnapshot(), i = currentItem(), w = latest.current.workspace.current;
    if (!ai.sendSpokenQuestion) return;
    const asks = open && activeRef.current && !suspended.current && s.phase !== 'completed' && !s.explain && i.response === 'speech' && i.expectedAnswer !== undefined
      && isReady(w) && !w?.teaching && (ai.directed || !!i.sound);
    const question: SpokenQuestion | null = asks ? { id: questionId(), task: i.task, answer: String(i.expectedAnswer), ...(i.sound ? { sound: i.sound } : {}),
      ...(ai.directed ? { wrong: notRightLine(i.task, w?.facts.afterAMiss), unheard: PIP_NOT_SURE } : {}),
      ...(ai.directed && askedNow().tries >= SPOKEN_TRIES - 1 ? { last: true } : {}) } : null;
    // A new connection has been told nothing.
    const sent = question ? `${ai.isConnected}|${ai.sessionResumeCount}|${JSON.stringify(question)}` : '';
    if (sent === told.current.sent) return;
    told.current = { question, sent };
    ai.sendSpokenQuestion(question);
  };
  useEffect(() => () => tellQuestion(false), []);
  /** Resolves once Pip has said the line just sent: her voice has come and gone. */
  const saidLine = async () => {
    const pause = () => new Promise(r => setTimeout(r, 100)), t0 = Date.now();
    while (mounted.current && !aiRef.current.isAudioPlaying && Date.now() - t0 < NO_VOICE_MS) await pause();
    for (let quiet = 0; mounted.current && quiet < 4 && Date.now() - t0 < LINE_MOST_MS;) { await pause(); quiet = aiRef.current.isAudioPlaying ? 0 : quiet + 1; }
  };
  /**
   * A teaching part with a written line, under the director: once Pip and the child are both quiet (and a child who just spoke has
   * had Pip's reply), she says the line; when she has said it, the part moves on as the learner's Next does. One run per part; a
   * part that changes or leaves the screen meanwhile is left alone. Replaces each activity saying and timing its own lines
   * (deep dive's sections talked over Pip's answer to "I don't know", weight lesson 2026-12-29).
   */
  const teaching = useRef<string | null>(null);
  const teachUnderDirector = () => {
    const w = latest.current.workspace.current, line = w?.teaching && w.nextSection ? w.teachLine?.trim() : '';
    if (!aiRef.current.directed || !activeRef.current || !line) return;
    const key = `${currentItem().id}|${line}`;
    if (teaching.current === key) return;
    teaching.current = key;
    const here = () => mounted.current && activeRef.current && !suspended.current && teaching.current === key
      && latest.current.workspace.current?.teaching === true && latest.current.workspace.current.teachLine?.trim() === line;
    const pause = (ms: number) => new Promise(r => setTimeout(r, ms));
    /** Both quiet for `ms`, and a child who spoke has had her reply (or `REPLY_GRACE_MS` has passed). */
    const quiet = async (ms: number) => {
      let still = 0, childAt = 0, spokeSince = true;
      while (here() && still < ms) {
        await pause(100);
        const child = !!aiRef.current.sharedVoiceTurns?.isVoiceActive(), pip = !!aiRef.current.isAudioPlaying;
        if (child) { childAt = Date.now(); spokeSince = false; }
        if (pip && childAt) spokeSince = true;
        const waitingReply = childAt && !spokeSince && Date.now() - childAt < REPLY_GRACE_MS;
        still = child || pip || waitingReply ? 0 : still + 100;
      }
    };
    void (async () => {
      const queue = sessionLines();
      let said = true;
      runtime?.trace.record({ stage: 'teaching_line', status: 'asked', reason: 'A teaching part with a written line: the runtime says it.', input: { itemId: currentItem().id, line } });
      if (queue) said = await queue(latest.current.instanceId, line);
      else {
        await quiet(QUIET_BEFORE_LINE_MS);
        if (!here()) return;
        aiRef.current.sendText("(the part's line)", { say: line, author: 'host' });
        await saidLine();
      }
      // Only its own line, said in full, ends a part: her opening, or her answer to the child, never does.
      if (!said) return;
      await quiet(AFTER_TEACHING_LINE_MS);
      const next = latest.current.workspace.current?.nextSection;
      if (!here() || !next) return;
      runtime?.trace.record({ stage: 'teaching_line', status: 'moved_on', reason: 'Pip has said the part\'s line.', input: { itemId: currentItem().id } });
      commit(() => { next(); return true; });
    })();
  };
  /** The next item opens, or the activity ends, and Pip asks what is on screen. */
  const stepOn = (credited: boolean) => {
    const before = { task: currentItem().task };
    const applied = commit(() => {
      const practising = !!session.getSnapshot().practice;
      if (!(credited ? session.advance() : session.moveOn())) return false;
      if (practising) { practiceItem.current = null; latest.current.workspace.current?.endPractice?.(); }
      if (session.getSnapshot().phase !== 'completed') reset();
      return true;
    });
    if (!applied) return;
    // Once the change is on screen, as after any other advance.
    setTimeout(() => {
      if (mounted.current && session.getSnapshot().phase === 'completed') { runtime?.requestCompletion(); return; }
      const task = runtime?.getSnapshot().task;
      if (mounted.current && activeRef.current && task?.phase === 'working') aiRef.current.sendText('(the next task)', { ...taskLine(task, before), author: 'host' });
    }, 0);
  };
  /** Pip has replied to this answer: the judge gets its time with the reply, and a question that is over moves on. `said` is her reply. */
  const afterReply = async (on: typeof asked.current, i: TeachingItem, speech: { id: string; text: string } | null, said: string, last: boolean, how: boolean, mine: () => boolean) => {
    const here = () => mounted.current && activeRef.current && asked.current === on && askedNow() === on;
    on.replied = true;
    // A child still talking, or Pip answering them, is not cut off by the next task.
    for (let until = Date.now() + JUDGE_WAIT_MS; here() && mine() && Date.now() < until;) {
      await new Promise(r => setTimeout(r, 100));
      if (aiRef.current.sharedVoiceTurns?.isVoiceActive()) until = Math.max(until, Date.now() + 1500);
    }
    if (!here() || !mine()) return;
    const s = session.getSnapshot(), credited = s.phase === 'checked' && !!s.lastResponse?.correct && !s.practice;
    if (!credited && !last) return;
    runtime?.trace.record({ stage: 'learner_response', status: 'moved_on', reason: credited ? 'The answer was credited and nothing had moved on.'
      : how ? 'Any answer ends "how did you know?".' : speech ? 'The last try on this question.' : 'The child stayed silent.', input: { itemId: i.id, tries: on.tries } });
    // The answer that ended it stays on the record as one that was not credited.
    // With no reply from the director nobody judged it, so nothing is recorded as wrong.
    if (!credited && !how && said !== DIRECTED_LAST_FALLBACK && speech && pendingSpeech.current?.id === speech.id) session.submit(speech.id, speech.text, 'speech', false, true, said);
    stepOn(credited);
  };
  const leaveAsked = (i: TeachingItem) => {
    runtime?.trace.record({ stage: 'learner_response', status: 'moved_on', reason: 'The child asked to go on.', input: { itemId: i.id } });
    const leave = sessionMoveOn();
    if (leave) leave(latest.current.instanceId); else stepOn(false);
  };
  /**
   * The child answered a question Pip was told: she has heard the recording and is answering it herself, and the dialogue observer reads that
   * reply. Here only the question's end is kept. A recording she did not answer goes to the director's written line.
   */
  const pipAnswered = (speech: { id: string; text: string }) => {
    const on = askedNow(), i = currentItem();
    if (on.closing && on.tries >= SPOKEN_TRIES) return;
    // An answer while she closes a silent question is heard after all.
    on.replied = false; on.tries++; on.quiet = 0;
    const last = on.tries >= SPOKEN_TRIES;
    on.closing = last;
    directedReply.current?.abort();
    const abort = new AbortController();
    directedReply.current = abort;
    const mine = () => directedReply.current === abort;
    const here = () => mounted.current && activeRef.current && asked.current === on && askedNow() === on;
    tellQuestion();
    void (async () => {
      const reply = () => tutorReplyTo(aiRef.current.conversation, speech.id);
      const t0 = Date.now();
      // Her voice can be over before the child's words are written down, so her words say that she replied.
      for (let quiet = 0; here() && mine() && quiet < 4 && Date.now() - t0 < (reply() ? LINE_MOST_MS : NO_VOICE_MS);) {
        await new Promise(r => setTimeout(r, 100));
        quiet = reply() && !aiRef.current.isAudioPlaying ? quiet + 1 : 0;
      }
      if (!here() || !mine()) return;
      if (!reply()) { on.tries--; on.closing = false; answerUnderDirector(speech); return; }
      runtime?.trace.record({ stage: 'learner_response', status: 'context', reason: 'Pip heard the recording and replied; the dialogue observer judges it.',
        input: { utterance: speech.text, reply: reply(), tries: on.tries, last } });
      if (isNotSure(reply())) {
        // She could not tell. That is no wrong answer, and no child says one sound again and again for her.
        on.tries--; on.closing = false; on.replied = true;
        if (pendingSpeech.current?.id === speech.id) { pendingSpeech.current = null; dropSpokenMiss(); changed(); }
        if (++on.unsure < NOT_SURE_TRIES) { tellQuestion(); return; }
        on.closing = true;
        aiRef.current.sendText("(Pip's reply to the child's answer)", { say: DIRECTED_LAST_FALLBACK, author: 'host' });
        await saidLine();
        if (here() && mine()) stepOn(false);
        return;
      }
      await afterReply(on, i, speech, reply(), last, false, mine);
      // Nobody could judge her reply: the child may have asked to go on, which the director reads from the words.
      if (!here() || !mine() || last || pendingSpeech.current?.id !== speech.id || speech.text === WORDLESS_SOUND) return;
      const { moveOn } = await directedSpokenReply({ task: i.task, heard: speech.text }, AbortSignal.any([abort.signal, AbortSignal.timeout(DIRECTED_REPLY_TIMEOUT_MS)]));
      if (moveOn && here() && mine()) { pendingSpeech.current = null; on.closing = true; leaveAsked(i); }
    })().finally(() => { if (mine()) on.replied = true; });
  };
  /**
   * What needs no ear is a written line (`directedSpokenAnswer.ts`): the director writes her reply to this answer, and the dialogue
   * observer reads it for the verdict as it reads any tutor reply. A newer answer replaces the request. The question ends
   * by itself (`directedSpokenAnswer.ts`): `null` is a child who has said nothing.
   */
  const answerUnderDirector = (speech: { id: string; text: string } | null) => {
    const on = askedNow(), i = currentItem(), how = !!session.getSnapshot().explain;
    // "What?", or an echo read as a word, answers nothing: if nothing follows, she asks again.
    if (on.closing || (speech && isFillerUtterance(speech.text))) return;
    on.replied = false;
    if (speech) { on.tries++; on.quiet = 0; }
    const last = how || !speech || on.tries >= SPOKEN_TRIES;
    on.closing = last;
    directedReply.current?.abort();
    const abort = new AbortController();
    directedReply.current = abort;
    const timer = setTimeout(() => abort.abort(), DIRECTED_REPLY_TIMEOUT_MS);
    const here = () => mounted.current && activeRef.current && asked.current === on && askedNow() === on;
    // What the clip says outranks the transcript, which writes a hissed "sss" down as "S." and a hummed "mmm" as nothing at all.
    const listened = speech && spokenMiss.current?.speechId === speech.id ? spokenMiss.current : null;
    void Promise.race([listened?.hearing, new Promise(r => setTimeout(r, listened?.hearing ? HEARD_WAIT_MS : 0))])
      .then(() => directedSpokenReply({ task: i.task, heard: speech ? withHearing(speech.text, listened?.heard) : '', last, how, ...(i.expectedAnswer !== undefined ? { expectedAnswer: String(i.expectedAnswer) } : {}) }, abort.signal))
      .then(async ({ line, moveOn }) => {
        // A reply that took too long still comes here, as the line that asks to hear it again: one slow reply left a question nobody could
        // answer, asked every half minute until the lesson was stopped (2026-12-29).
        if (directedReply.current !== abort || !here() || (!last && pendingSpeech.current?.id !== speech?.id)) return;
        runtime?.trace.record({ stage: 'learner_response', status: 'context', reason: 'The lesson director wrote the reply; the dialogue observer judges it.',
          input: { utterance: speech?.text ?? null, reply: line, tries: on.tries, last } });
        // Asking to go on answers nothing: it is not judged, and nothing is recorded as wrong.
        if (moveOn) { pendingSpeech.current = null; on.closing = true; }
        aiRef.current.sendText("(Pip's reply to the child's answer)", { say: line, interrupt: true, author: 'host' });
        await saidLine();
        if (moveOn) {
          if (here()) leaveAsked(i);
          return;
        }
        await afterReply(on, i, speech, line, last, how, () => directedReply.current === abort);
      })
      // However this request ended, the question listens for silence again unless a newer answer has taken over.
      .finally(() => { clearTimeout(timer); if (directedReply.current === abort) on.replied = true; });
  };
  // A spoken question under the director, and nobody is talking.
  const spokenOpen = !!ai.directed && active && state.phase === 'working' && currentItem().response === 'speech' && !currentItem().acceptsGesture;
  useEffect(() => {
    if (!spokenOpen || ai.isAudioPlaying) return;
    let since = Date.now();
    const timer = setInterval(() => {
      const on = askedNow(), w = latest.current.workspace.current;
      if (suspended.current || !activeRef.current || on.closing || !on.replied || !isReady(w) || w?.teaching || aiRef.current.sharedVoiceTurns?.isVoiceActive()) { since = Date.now(); return; }
      if (Date.now() - since < (on.quiet ? SPOKEN_SILENCE_MS : SPOKEN_ASK_AGAIN_MS)) return;
      since = Date.now();
      const task = runtime?.getSnapshot().task;
      if (!on.quiet++ && !session.getSnapshot().explain && task) aiRef.current.sendText('(the task again)', { ...taskLine(task), author: 'host' });
      else answerUnderDirector(null);
    }, 500);
    return () => clearInterval(timer);
  }, [spokenOpen, ai.isAudioPlaying, state.index, state.explain, state.practice]);
  /**
   * Handoff 20 Part B: which of the item's known wrong answers this pending answer is, read from the learner's
   * words in parallel with the tutor's reply. Advisory: it judges no credit and moves nothing; the dialogue
   * observer's not-credited verdict carries it onto the attempt, where the packet and `nextLever` read it.
   */
  const observeSpokenMiss = (speech: { id: string; text: string; priorTutor?: string }) => {
    dropSpokenMiss();
    const i = currentItem(), epoch = runtime?.getSnapshot().sessionEpoch;
    if (epoch) observeSpokenWay(speech, i, { sessionEpoch: epoch, instanceId: latest.current.instanceId, itemId: i.id });
    if ((!i.misses?.length && !i.hear) || i.expectedAnswer === undefined || !epoch) return;
    const abort = new AbortController(), entry: NonNullable<typeof spokenMiss.current> = { speechId: speech.id, miss: null, abort };
    spokenMiss.current = entry;
    hearSpokenAnswer(entry, i, { sessionEpoch: epoch, instanceId: latest.current.instanceId, itemId: i.id });
    if (!i.misses?.length || speech.text === WORDLESS_SOUND) return;
    const request: SpokenMissRequest = { scope: { sessionEpoch: epoch, instanceId: latest.current.instanceId, itemId: i.id },
      task: i.task.slice(0, 1500), expectedAnswer: String(i.expectedAnswer).slice(0, 2000), learner: speech.text.slice(-2000), misses: i.misses,
      // Which question the learner answered: an answer to a sub-question the tutor asked is no answer to the task (RP-2).
      ...(speech.priorTutor ? { priorTutor: speech.priorTutor.slice(-4000) } : {}) };
    const timer = setTimeout(() => abort.abort(), OBSERVATION_TIMEOUT_MS);
    void nameSpokenMiss(request, abort.signal).catch(() => abstainSpokenMiss(abort.signal.aborted ? 'timeout' : 'unavailable'))
      .then(decision => {
        if (spokenMiss.current !== entry) return;
        // The clip outranks the transcript: once the blind hearing has settled the answer, the words do not reopen it.
        if (!entry.heard) entry.miss = decision.miss;
        runtime?.trace.record({ stage: 'spoken_miss', status: decision.miss ? 'named' : decision.accepted ? 'unnamed' : 'abstained',
          reason: entry.heard ? `${decision.reason} (the audio reading already settled this answer)` : decision.reason,
          input: request, result: decision });
      })
      .finally(() => clearTimeout(timer));
  };
  /** On a "how did you know?" item: which of its known ways the learner's words describe. Advisory, like the miss reading. */
  const observeSpokenWay = (speech: { id: string; text: string }, i: TeachingItem, scope: SpokenWayRequest['scope']) => {
    if (!i.ways?.length) return;
    const abort = new AbortController(), entry: NonNullable<typeof spokenWay.current> = { speechId: speech.id, way: null, abort };
    spokenWay.current = entry;
    const request: SpokenWayRequest = { scope, task: i.task.slice(0, 1500), learner: speech.text.slice(-2000), ways: i.ways };
    const timer = setTimeout(() => abort.abort(), OBSERVATION_TIMEOUT_MS);
    void nameSpokenWay(request, abort.signal).catch(() => abstainSpokenWay(abort.signal.aborted ? 'timeout' : 'unavailable'))
      .then(decision => {
        if (spokenWay.current !== entry) return;
        entry.way = decision.way;
        runtime?.trace.record({ stage: 'spoken_way', status: decision.way ? 'named' : decision.accepted ? 'unnamed' : 'abstained',
          reason: decision.reason, input: request, result: decision });
      })
      .finally(() => clearTimeout(timer));
  };
  /**
   * The primary reading of an item with `hear`: the learner's clip, heard blind by `DECISIONS_HEAR_MODEL`. A pick
   * at the gate sets the miss (null when it heard the right answer), over the transcript reading; below the gate, or
   * with no clip, the transcript reading stands. It names misses only; credit is the tutor's verdict.
   */
  const hearSpokenAnswer = (entry: NonNullable<typeof spokenMiss.current>, i: TeachingItem, scope: SpokenHearRequest['scope']) => {
    if (!i.hear) return;
    const clip = latestLearnerClip();
    const input = { scope, hear: i.hear, misses: i.misses ?? [] };
    if (!clip) { runtime?.trace.record({ stage: 'spoken_audio', status: 'skipped', reason: 'No learner audio captured for this turn; the transcript reading stands.', input }); return; }
    // Its own clock: the transcript reading's 4 s timeout must not cut it off. A dropped answer still cancels it.
    const abort = new AbortController(), timer = setTimeout(() => abort.abort(), HEAR_TIMEOUT_MS);
    entry.abort.signal.addEventListener('abort', () => { if (spokenMiss.current !== entry) abort.abort(); });
    entry.hearing = hearSpoken({ ...input, audioBase64: clip.base64 }, abort.signal)
      .catch(() => abstainSpokenHear(abort.signal.aborted ? 'timeout' : 'unavailable'))
      .then(decision => {
        if (spokenMiss.current !== entry) return;
        if (decision.accepted) { entry.heard = decision; entry.miss = decision.miss; }
        runtime?.trace.record({ stage: 'spoken_audio', status: decision.miss ? 'named' : decision.accepted ? 'unnamed' : 'abstained',
          reason: `${decision.model ?? DECISIONS_HEAR_MODEL} heard a ${(clip.ms / 1000).toFixed(1)} s clip blind: ${decision.reason}`,
          input: { ...input, clipMs: clip.ms }, result: decision });
      })
      .finally(() => clearTimeout(timer));
  };
  /** The tutor credited an answer the clip confidently heard as something else: recorded for review, credit unchanged
   *  (USER RULING 2026-11-13: the tutor's verdict is the record). */
  const flagCreditedMiss = (heard?: SpokenHearDecision) => {
    // "Something else" is no confident other answer: a key with an accept rule takes words no option lists.
    if (!heard?.reading || heard.reading === 'correct' || heard.reading === 'other' || (heard.p ?? 0) < HEAR_FLAG) return;
    runtime?.trace.record({ stage: 'spoken_audio', status: 'disagrees',
      reason: `The tutor credited this answer; the clip was heard as "${heard.heard}" (${heard.reading}, ${heard.p!.toFixed(2)}). Credit stands.`,
      result: heard });
  };

  const submitGestureResponse = (response: string, miss?: string, missedFirst?: string) => {
    const open = currentItem();
    if (!mounted.current || !activeRef.current || suspended.current || open.id !== item.id
      || (open.response !== 'gesture' && !open.acceptsGesture)) return;
    // Read before any reopen: reopening clears the surface's checked placement.
    const correct = checkResponse(response);
    if (correct === null) return;
    // A say-or-show item is never locked after a wrong answer waiting on the tutor's retry: the learner's touch is a
    // new attempt, so the item reopens for it (USER 2026-12-13: a tap must always register). A credited item stays shut.
    const before = session.getSnapshot();
    if (open.acceptsGesture && before.phase === 'checked' && before.lastResponse && !before.lastResponse.correct) commit(() => {
      if (!session.retry()) return false;
      reset();
      return true;
    });
    if (!session.submit(`gesture:${++gestureSequence.current}`, response, 'gesture', correct, false, undefined, miss, missedFirst)) return;
    // The checked gesture answers the item: speech heard before it no longer waits for a verdict.
    if (open.response === 'speech') rescope();
    const credited = session.getSnapshot();
    if (correct && !credited.practice) latest.current.onSolved?.(credited.index, response);
    else if (correct) latest.current.onPracticeSolved?.(credited.practice!, response, 'gesture');
    if (correct && !credited.practice) commit(afterSolved);
    // Facts trigger the live conversation: what the learner did and what the board found, no instruction. A tail
    // telling the tutor to respond changed no reply in a text replay (2026-10-07); how they got there rides in the
    // packet's demand, which the doctrine's credit rule reads.
    const facts = `The learner submitted ${JSON.stringify(response)}. The board checked it: ${correct ? 'right' : 'not right'}.`;
    aiRef.current.sendText(facts, { scripted: false, author: 'host' });
  };
  /** A fact about what the learner is doing on the open item (a build that has stopped, say), for the tutor to act
   *  on. Facts only, as with a submission: what the tutor says is its own. */
  const noteLearner = (facts: string) => {
    if (!mounted.current || !activeRef.current || suspended.current || currentItem().id !== item.id
      || session.getSnapshot().phase !== 'working') return;
    aiRef.current.sendText(facts, { scripted: false, author: 'host' });
  };
  /**
   * The learner made a wrong pick that the activity can tell by itself, on work it only submits when it is right (a hop, a shell, a
   * picture in the basket). Under the director it is spoken to like any wrong answer; before, five seconds passed and she was told
   * only that the child had stopped (2026-12-28). The free tutor sees the board and speaks for herself.
   */
  const noteTry = (what: string) => {
    if (!aiRef.current.directed) return;
    work.current.noted = work.current.sig;
    noteLearner(`The learner submitted ${JSON.stringify(what)}. The board checked it: not right. The task is still open.`);
  };
  /** A tap-to-hear request (say this card word or this sound, once): silent and host-authored, so it is never a
   *  learner turn or an answer. The text names question-side audio only. `say` is the exact line, when code wrote it:
   *  the tutor says it alone, and the next tap may cut it off. */
  const requestHear = (text: string, say?: string) => {
    if (!mounted.current || !activeRef.current || suspended.current) return;
    aiRef.current.sendText(text, { silent: true, author: 'host', ...(say ? { say, tapped: true } : {}) });
  };
  return { state, item, summary, scored, submitGestureResponse, noteLearner, noteTry, requestHear, publishWorkspace, present: () => currentItem().id === item.id && present(),
    currentItemId: () => currentItem().id,
    canAttempt: active && state.phase === 'working' && !state.explain && !suspended.current,
    isBlocked: () => !mounted.current || !activeRef.current || suspended.current || currentItem().id !== item.id || session.getSnapshot().phase !== 'working',
    tutorSpeaking: ai.isAudioPlaying, stop: () => runtime?.stop() };
}
