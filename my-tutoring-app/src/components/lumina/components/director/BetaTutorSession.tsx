'use client';
/**
 * The beta tutor session (Chris, 2026-12-28): the tutor chooses the lesson as it teaches. The lesson opens on its objectives,
 * and the lesson planner's varied activities for all of them arrive as a pool (`service/director/beta/lessonPlan.ts`) that
 * is built ahead, a few at a time. Pip teaches one, the child works it, the activity's own result is judged in code, and the
 * tutor then decides what comes next (`beta/next.ts`): another activity from the pool on the same idea, the next idea, or
 * back to an earlier one. With no plan (it failed, or is late) the tutor picks each piece itself (kind 'piece').
 *
 * The board is never a bare spinner (Chris, 2026-12-28): whenever no piece is ready it shows something of the lesson's own
 * to look at and tap (`beta/board.ts`), and Pip teaches from it. While the child waits only quick pieces are asked for, and
 * a piece that takes too long is raced by another; the slow, model-written ones are only built two ideas ahead.
 *
 * Pip says only the lines this session sends (backend director mode). Design: the "Beta: the tutor builds the lesson as
 * it teaches" doc (2026-12-28).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { useLuminaAIContext } from '@/contexts/LuminaAIContext';
import { useEvaluationContext } from '../../evaluation';
import type { ExhibitManifest, IntroBriefingData, ManifestItem, OrderedComponent } from '../../types';
import type { SignedLearningObservations } from '../../service/studentContext/types';
import { buildCompleteExhibitFromManifestStreaming } from '../../service/lessonApi';
import { activityWords, directorActivities, findables, onePiece, pieceTasks } from '../../service/director/lessonActivities';
import type { DirectorMove } from '../../service/director/plan';
import { getPrimitive } from '../../config/primitiveRegistry';
import {
  NONE_FITS, PLAIN_LINES, REPORTS_NOTHING, addTry, heardFirst, answersAloud, howItWorks, currentObjective, pieceManifest, recordResult, resultOf, startObjectives,
  type ObjectiveRun, type PieceChoice, type PieceLines, type PiecePick, type PieceResult,
} from '../../service/director/beta/pieces';
import type { LessonObjective } from '../../service/manifest/flattenManifest';
import { OrderedSection } from '../ManifestOrderRenderer';
import { useLessonWorkspace } from '../live-activity/LessonWorkspace';
import { activityAsks, lessonPrimitiveContext, onIdea, printProblemsOf, workspaceBinding } from '../live-activity/lessonWorkspacePlan';
import { buildLearnerProfile, childLine, type LearnerProfile } from '../../service/learner/profile';
import type { ChildReading } from '../../service/learner/printCheck';
import { isLivePrimitive } from '../live-activity/activityContract';
import { PipCharacter } from '../PipCharacter';
import { thingsWithParts } from '../../things/lessonThings';
import { boardLeft, boardLines, boardWords, countOpen, type BoardLine, foundLine, hereLine, notFoundLine, tapLine, waitingBoard, boardDone, FIND_OUT_LINE } from '../../service/director/beta/board';
import { bringNext, buildNext, poolFrom, spokenSpare, type PieceState, type PlannedPiece } from '../../service/director/beta/lessonPlan';
import { applyNext, earlierIdeas, offered, plainNext, possibleMoves, type NextChoice, type NextOption, type PieceEnd } from '../../service/director/beta/next';
import { helloLine, doneLine } from '../../service/director/topicWords';
import { MOST_NUDGES, childsWork, quietAllowed } from '../../service/director/beta/quiet';
import { CALM_MS, mayConsiderLeaving, plainLeave, type LeaveChoice } from '../../service/director/beta/leave';
import { taskLine } from '../live-activity/runtime/contract';
import { usePipScene } from '../../pip/PipSurfaceContext';
import { BoardLayers } from './BoardLayers';
import { WaitingBoard } from './WaitingBoard';
import { useActivityNotes } from './useActivityNotes';
import { asksForHelp, boardTask } from './readyLines';
import { useReactionLog } from './useReactionLog';
import { askDirector, logDirectorAsks } from './askDirector';
import { bossAnswers, speakSessionLines } from '../live-activity/runtime/sessionLines';
import { newAttempts, spokenDid, type Attempt } from '../../service/director/beta/did';
import { SpokenPrompts } from '../../ui/spokenPrompts';
import { isPreReaderGrade } from '../../utils/kindergartenMode';

/** If Pip's voice never starts for a line, the lesson goes on after this long. */
const NO_VOICE_MS = 8000;
/** Her audio can pause between pieces of one line: she is done when it has been quiet this long. */
const QUIET_MS = 350;
/** An activity's own teaching waits this long at most for her answer to the child. */
const MOST_ANSWER_MS = 12_000;
/** The board changes with her first word about what comes next, or after this long without one. */
const VOICE_ON_MS = 900;
/** A press during her opening may be an answer: this long until the activity has judged it. */
const JUDGE_MS = 350;
/** An activity with a boss has its task up well within this. */
const TASK_UP_MS = 1500;
/** Wrong taps for one part on the waiting board before she shows it. */
const SHOW_AFTER = 3;

/** While the child waits, a second quick piece is started when the first has not come after this long. */
const SECOND_PIECE_MS = 12_000;
/** The planner's first activity is waited for this long before a quick one is started beside it, while Pip teaches from the board. */
const PLAN_MS = 30_000;
/** The same later in the lesson, where one is nearly always ready. */
const LATE_MS = 6000;
/** Planned activities made at once, and how many are kept made or on their way ahead of the child. */
const BUILD_AT_ONCE = 3, KEEP_READY = 4;
/** No piece after this long: the lesson goes on to the next idea. */
const GIVE_UP_MS = 45_000;
/** The same, when only a slow activity teaches the idea. */
const GIVE_UP_SLOW_MS = 100_000;
/** How long the tutor has to choose what comes after a piece before the plain rule does. */
const NEXT_MS = 2500;
/** The same when it is asked while the activity is still closing, so nobody waits on it. */
const EARLY_NEXT_MS = 8000;
/** The waiting board opens with this many ready lines (two parts, then a question), so the child never waits; then the tutor leads. */
const OPENING_LINES = 3;
/** After her lines on the waiting board, Pip leaves the child this long before the next one. */
const EXPLORE_MS = 6000;
/** A piece with no result to report is over when the child has played with it and stopped for this long. */
const EXPLORED_MS = 12_000;
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/** A piece made ready: the agent's pick and the built activity. */
interface ReadyPiece { objectiveId: string; pick: PiecePick; section: OrderedComponent; item: ManifestItem }

export const BetaTutorSession: React.FC<{
  /** The lesson's sections so far: the brief, then each piece as it is added. */
  sections: OrderedComponent[];
  topic: string;
  gradeLevel: string;
  subject?: string;
  brief: IntroBriefingData;
  objectives: LessonObjective[];
  /** The planner's activities for the whole lesson, on their way (`service/director/beta/lessonPlan.ts`). */
  plan?: Promise<ExhibitManifest | null>;
  learningObservations?: SignedLearningObservations | null;
  /** What this child can do, from their records (`service/learner/profile.ts`). Absent: the grade's default. */
  learner?: Promise<LearnerProfile>;
  /** Adds a built piece to the lesson, so the providers (evaluation, workspace, tutor context) know it. */
  onPiece: (section: OrderedComponent, item: ManifestItem) => void;
  onDetailItemClick?: (item: string) => void;
  onFinished?: () => void;
}> = ({ sections, topic, gradeLevel, subject, brief, objectives, plan, learningObservations, learner, onPiece, onDetailItemClick, onFinished }) => {
  const ai = useLuminaAIContext();
  const evaluation = useEvaluationContext();
  const workspace = useLessonWorkspace();
  const aiRef = useRef(ai); aiRef.current = ai;
  const evaluationRef = useRef(evaluation); evaluationRef.current = evaluation;
  const workspaceRef = useRef(workspace); workspaceRef.current = workspace;
  const sectionsRef = useRef(sections); sectionsRef.current = sections;

  const [runs, setRuns] = useState<ObjectiveRun[]>(() => startObjectives(objectives));
  const runsRef = useRef(runs);
  const setRunsBoth = (next: ObjectiveRun[]) => { runsRef.current = next; setRuns(next); };
  const [shown, setShown] = useState<string | null>(null);
  const [building, setBuilding] = useState(false);
  const [talking, setTalking] = useState(false);
  const [finished, setFinished] = useState(false);
  const recent = useRef<string[]>([]);
  const remember = (line: string) => { recent.current = [...recent.current, line].slice(-10); };
  const log = (event: string, fields: Record<string, unknown> = {}) =>
    aiRef.current.sendActivityMessage({ type: 'director_event', event: `beta-${event}`, activityId: shownRef.current, ...fields });

  // ── The child: what they can do, from their records, checked against every piece before it is shown ──
  const learnerRef = useRef<Promise<LearnerProfile> | null>(null);
  const profileNow = useRef<LearnerProfile | null>(null);
  const learnerOf = () => (learnerRef.current ??= (learner ?? Promise.resolve(buildLearnerProfile({ grade: gradeLevel })))
    .catch(() => buildLearnerProfile({ grade: gradeLevel }))
    .then(p => { profileNow.current = p; log('learner', { reads: p.reads, from: p.readsFrom, printable: p.printable, seen: p.seen, because: p.because }); return p; }));
  const readingOf = (p: LearnerProfile): ChildReading => ({ reads: p.reads, says: childLine(p) });
  const childReading = (): ChildReading | undefined => (profileNow.current ? readingOf(profileNow.current) : undefined);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void learnerOf(); }, []);
  const shownRef = useRef<string | null>(null);
  useEffect(() => logDirectorAsks(log), []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Pip's voice: a line, and a promise that she has finished it ──────────
  const speech = useRef({ resolve: null as (() => void) | null, heard: false, quiet: 0 as ReturnType<typeof setTimeout> | 0, noVoice: 0 as ReturnType<typeof setTimeout> | 0 });
  const finishLine = useCallback(() => {
    const s = speech.current;
    if (s.noVoice) clearTimeout(s.noVoice);
    if (s.quiet) clearTimeout(s.quiet);
    s.noVoice = 0; s.quiet = 0;
    const r = s.resolve; s.resolve = null;
    r?.();
  }, []);
  const speakNow = useCallback((line: string, cutIn = false): Promise<void> => {
    remember(`Pip: ${line}`);
    log('say', { line });
    finishLine();
    return new Promise<void>(resolve => {
      const s = speech.current;
      s.resolve = resolve; s.heard = false;
      s.noVoice = setTimeout(() => { if (!speech.current.heard) finishLine(); }, NO_VOICE_MS);
      aiRef.current.sendText('(the tutor\'s line)', { say: line, ...(cutIn ? { interrupt: true } : {}) });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishLine]);
  /** One line at a time: the lesson's, the activity's and her answers wait for each other. `still` drops a line whose moment passed. */
  const lineQueue = useRef<Promise<void>>(Promise.resolve());
  /** How many of her lines were cut short by an answer to the child. */
  const cuts = useRef(0);
  const say = useCallback((line: string | undefined, still?: () => boolean, cutIn = false): Promise<void> => {
    if (!line?.trim()) return Promise.resolve();
    // Her line about the child's answer does not wait for a sentence the child has already moved past.
    if (cutIn) { if (speech.current.resolve) cuts.current++; finishLine(); }
    lineQueue.current = lineQueue.current.then(() => (still && !still() ? undefined : speakNow(line, cutIn)));
    return lineQueue.current;
  }, [speakNow, finishLine]);
  useEffect(() => {
    const s = speech.current;
    setTalking(ai.isAudioPlaying);
    if (ai.isAudioPlaying) {
      if (s.resolve) s.heard = true;
      if (s.quiet) { clearTimeout(s.quiet); s.quiet = 0; }
      return;
    }
    if (s.resolve && s.heard) s.quiet = setTimeout(() => { s.quiet = 0; finishLine(); }, QUIET_MS);
  }, [ai.isAudioPlaying, finishLine]);

  const reaction = useReactionLog(ai.isAudioPlaying, log);
  // ── What the piece on the board tells the tutor: a right answer, a question that came up ──
  /** What the child did on the board that is up, for the tutor's stay-or-go. */
  const did = useRef<string[]>([]);
  /** When the child last did something on the piece, and whether they have done anything on it at all. */
  const child = useRef({ at: 0, acted: false });
  /** How many times the child has done or said something. */
  const acts = useRef(0);
  /** Wakes her opening lines when the child starts before they are over. */
  const began = useRef<(() => void) | null>(null);
  const childActed = () => { acts.current++; if (shownRef.current && (!child.current.acted || Date.now() - child.current.at > 4000)) did.current.push('worked on it'); child.current = { at: Date.now(), acted: true }; began.current?.(); };
  /** Pip is still saying the piece's opening lines. */
  const openingPiece = useRef(false);
  /** Ends the piece on the board: the tutor has stopped it, and Pip has said so. */
  const struggled = useRef<(() => void) | null>(null);
  const finishedPiece = useRef<string | null>(null);
  const activityNotes = useActivityNotes({
    subscribe: ai.subscribeActivityNotes,
    active: () => {
      const s = shownRef.current ? sectionsRef.current.find(x => x.instanceId === shownRef.current) : undefined;
      return s ? { instanceId: s.instanceId, kind: s.componentId, title: s.title ?? s.componentId } : null;
    },
    opening: () => openingPiece.current && !child.current.acted,
    hasBoss: id => Boolean(workspaceRef.current?.items.has(id)),
    task: id => boardTask(workspaceRef.current?.runtime.getSnapshot(), id),
    subscribeTask: workspace?.runtime.subscribe,
    // A missed task used to wait for its Try again button: a four-year-old told to try again tapped the board and nothing moved.
    reopen: () => workspaceRef.current?.learnerProgress('retry', true),
    answered: (right, what) => { reaction.owed(); did.current.push(`${right ? 'right' : 'wrong'}: ${what.replace(/^\[[^\]]*\]\s*/, '').slice(0, 160)}`); childActed(); },
    stop: () => struggled.current?.(),
    gradeLevel, child: childReading, recent: () => recent.current, log,
    // Once the piece is finished only the answer that finished it is still spoken to; its closing notes are not the lesson's.
    say: (line, still, answer) => say(line, () => still() && (answer || finishedPiece.current !== shownRef.current), answer),
  });
  /** Pip's answer to something the child said, on its way: an activity's own teaching waits for it. */
  const answering = useRef<Promise<unknown>>(Promise.resolve());
  /** The activity whose teaching part the boss runtime is saying a line for (`TeachingWorkspace.teachLine`), from its first line on. */
  const leadsOn = useRef<string | null>(null);
  useEffect(() => speakSessionLines(async (instanceId, line) => {
    leadsOn.current = instanceId;
    const up = () => liveRef.current && shownRef.current === instanceId;
    const answered = async () => { for (let on: Promise<unknown> | null = null; on !== answering.current;) { on = answering.current; await Promise.race([on, wait(MOST_ANSWER_MS)]); } };
    // Pip opens the activity first; then its own teaching goes on.
    while (up() && openingPiece.current) await wait(50);
    // A line cut short by her answer to the child is taught once more; the activity moves on only after that answer.
    for (let go = 0; go < 2 && up(); go++) {
      await answered();
      const before = cuts.current;
      await say(line, up);
      const cut = cuts.current !== before;
      await answered();
      if (!cut) break;
    }
    return up();
  }, instanceId => { if (shownRef.current === instanceId) skip.current?.(); }), [say]);
  // An answer said out loud is judged on the boss path and sends no note: the tutor reads it from the record (`did.ts`).
  const seen = useRef<{ on: string | null; attempts: Attempt[]; tasks: Record<string, string> }>({ on: null, attempts: [], tasks: {} });
  useEffect(() => workspace?.runtime.subscribe(() => {
    const snap = workspace.runtime.getSnapshot(), now = snap.task?.workspace?.attempts;
    if (!now || !snap.instanceId || snap.instanceId !== shownRef.current) return;
    if (seen.current.on !== snap.instanceId) seen.current = { on: snap.instanceId, attempts: [], tasks: {} };
    // A right answer often reaches the record as the next task comes up, so each task is kept by its item.
    if (snap.task?.itemId && snap.task.task) seen.current.tasks[snap.task.itemId] = snap.task.task;
    const fresh = newAttempts(seen.current.attempts, now);
    if (!fresh.length) return;
    seen.current.attempts = now.slice();
    for (const a of fresh) { const line = spokenDid(a, seen.current.tasks[a.itemId]); if (line) did.current.push(line); }
  }), [workspace]);
  /**
   * No piece can leave the child sitting in silence (Chris's comparison panel hid its last question and never finished: two
   * minutes of nothing, 2026-12-28). When the child has stopped, the tutor decides: another nudge, or on to the next idea,
   * said out loud. A piece that reports nothing is asked about as soon as the child has played with it and paused.
   */
  const quietEnd = (piece: OrderedComponent, objective: string, over: () => boolean) => new Promise<'moved'>(resolve => {
    const boss = () => Boolean(workspaceRef.current?.items.has(piece.instanceId));
    child.current.at = Date.now();
    const onBoard = () => { const s = workspaceRef.current?.runtime.getSnapshot(); return s?.instanceId === piece.instanceId ? s.task : null; };
    let nudges = 0, asking = false, seen = acts.current, work = childsWork(onBoard());
    /** The task up now, and how many things the child had done when it came. */
    let task0 = { id: onBoard()?.itemId, acts: acts.current };
    const offRuntime = workspaceRef.current?.runtime.subscribe(() => {
      if (!boss()) return;
      const now = childsWork(onBoard());
      if (now === work) return;
      work = now;
      childActed();
      if (onBoard()?.itemId !== task0.id) task0 = { id: onBoard()?.itemId, acts: acts.current };
    });
    const timer = setInterval(() => {
      if (over() || !liveRef.current) { clearInterval(timer); offRuntime?.(); return; }
      if (asking) return;
      if (aiRef.current.isAudioPlaying || aiRef.current.sharedVoiceTurns?.isVoiceActive()) { child.current.at = Date.now(); return; }
      const { at, acted } = child.current, quiet = Date.now() - at;
      if (quiet < ((REPORTS_NOTHING.has(piece.componentId) || (!boss() && isPreReaderGrade(gradeLevel))) && acted ? EXPLORED_MS
        : quietAllowed({ preReader: isPreReaderGrade(gradeLevel), started: nudges > 0 || acts.current !== task0.acts, aloud: onBoard()?.demand.response === 'speech' }))) return;
      // They did something since the last nudge: this pause is a new one, on another task or another try. It took the board away from a child
      // who had just said "mmmm" to a question they had not been asked twice (2026-12-28).
      if (acts.current !== seen) { nudges = 0; seen = acts.current; }
      asking = true;
      void (async () => {
        const snap = workspaceRef.current?.runtime.getSnapshot();
        const task = snap?.instanceId === piece.instanceId && snap.task?.phase === 'working' ? taskLine(snap.task).say : undefined;
        // The first pause on a piece with a task to say is a moment to say it again, not to leave.
        if (task && !nudges) await say(task, () => !over());
        else {
          const choice = nudges >= MOST_NUDGES ? plainLeave(did.current, quiet) : await stayOrGo(objective, `${piece.title ?? piece.componentId}: ${activityWords(piece.data, 90)}`.slice(0, 1000), [], quiet, task?.slice(0, 400));
          // The child went on meanwhile: nothing is said or changed.
          if (!over() && child.current.at === at && !aiRef.current.sharedVoiceTurns?.isVoiceActive()) {
            await say(choice.say, () => !over());
            if (choice.move === 'go' && !over()) { clearInterval(timer); offRuntime?.(); resolve('moved'); return; }
          }
        }
        nudges++;
        child.current.at = Date.now();
      })().finally(() => { asking = false; });
    }, 1000);
  });

  // ── A piece's result: the activity's own evaluation ─────────────────────
  const waiting = useRef<{ instanceId: string; resolve: (r: PieceResult | 'skip') => void } | null>(null);
  useEffect(() => {
    const w = waiting.current;
    if (!w) return;
    const result = (evaluation?.finishedResults ?? []).find(r => r.instanceId === w.instanceId);
    if (!result) return;
    waiting.current = null;
    log('result', { piece: w.instanceId, score: result.score, success: result.success });
    w.resolve(resultOf(result));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evaluation?.finishedResults]);
  const resultFor = (instanceId: string) => new Promise<PieceResult | 'skip'>(resolve => {
    waiting.current = { instanceId, resolve };
    // It may already be in: a child who finished while Pip was still talking (the lesson's closure is from its first render).
    const done = (evaluationRef.current?.finishedResults ?? []).find(r => r.instanceId === instanceId);
    if (done) { waiting.current = null; resolve(resultOf(done)); }
  });

  // ── Asking for and building a piece ──────────────────────────────────────
  const seq = useRef(0);
  /** What the tutor asked the next piece on an idea to be like, by objective. */
  const wants = useRef(new Map<string, string>());
  /** Builds an activity and writes Pip's lines for what it really shows. */
  const buildPiece = useCallback(async (run: ObjectiveRun, choice: PieceChoice & { config?: Record<string, unknown> }): Promise<ReadyPiece | null> => {
    const instanceId = `beta-${++seq.current}-${choice.componentId.replace(':', '-')}`;
    const manifest = pieceManifest({ topic, gradeLevel, subject, objective: run.objective, pick: choice, instanceId });
    let section: OrderedComponent | undefined;
    try {
      const t1 = Date.now();
      const exhibit = await buildCompleteExhibitFromManifestStreaming(manifest, brief, undefined, learningObservations);
      section = exhibit.orderedComponents?.find(c => c.instanceId === instanceId);
      // What it was asked to be, beside what it is (piece-fits in the log shows its tasks): a builder that made something else shows here.
      log('built', { piece: instanceId, ok: Boolean(section), ms: Date.now() - t1, objective: run.objective.id, pick: `${choice.componentId}/${choice.evalMode}`, title: choice.title, intent: choice.intent?.slice(0, 600) ?? null });
    } catch (e) {
      log('built', { piece: instanceId, ok: false, error: e instanceof Error ? e.message : 'error' });
    }
    const item = manifest.layout?.find(i => i.instanceId === instanceId);
    if (!section || !item) return null;
    // Its boss refused what was made (one item it cannot ask is enough): on the board Pip would hand it over and never hear an answer.
    const made = section, binds = (data: unknown) => Boolean(workspaceBinding({ instanceId, primitiveId: made.componentId, pin: item.config?.targetEvalMode,
      objectiveIds: made.objectiveIds ?? item.objectiveIds ?? [], data }));
    const cut = onePiece(section.data);
    if (cut !== section.data && isLivePrimitive(section.componentId) && binds(cut)) section = { ...section, data: cut };
    if (isLivePrimitive(section.componentId) && !binds(section.data)) { log('unheard', { piece: instanceId }); return null; }
    // A child who cannot read yet never has to read print to do it: the next piece in the plan comes instead.
    const child = await learnerOf(), unreadable = printProblemsOf(section.componentId, section.data, child);
    if (unreadable.length) { log('print', { piece: instanceId, reads: child.reads, problems: unreadable.slice(0, 4) }); return null; }
    // Pip's lines are written from what the piece really shows, so she never describes a frame that is not there.
    const t2 = Date.now();
    // Read beside the lines, so it adds no wait: an activity on another letter or number than the lesson's never reaches the child.
    const asks = activityAsks(section.componentId, section.data).slice(0, 12).map(a => ({ id: a.id, ask: a.ask.slice(0, 700) }));
    const fits = askDirector<{ off: boolean; strays?: string[]; confidence: number; reason: string }>({ kind: 'piece-fits', topic: topic.slice(0, 500), objective: run.objective.text.slice(0, 600),
      activity: `${choice.componentId}/${choice.evalMode}: ${choice.title}`.slice(0, 400), tasks: pieceTasks(section.data), ...(asks.length ? { asks } : {}) });
    const writeLines = (data: unknown) => askDirector<{ result: PieceLines | null; why?: string; repaired?: string[]; usd?: number }>({
      kind: 'piece-lines', topic, gradeLevel, child: childReading(), objective: { id: run.objective.id, text: run.objective.text },
      piece: { componentId: choice.componentId, evalMode: choice.evalMode, title: choice.title, intent: choice.intent.slice(0, 600), how: howItWorks(choice.componentId) },
      content: activityWords(data, 400), finds: findables(data), afterMiss: run.tries.some(t => t.result === 'miss'),
    });
    let lines = await writeLines(section.data);
    log('lines', { piece: instanceId, ok: Boolean(lines?.result), why: lines?.why ?? null, ...(lines?.repaired ? { repaired: lines.repaired } : {}), usd: lines?.usd ?? null, ms: Date.now() - t2 });
    const fit = await fits;
    if (fit?.off) { log('off-target', { piece: instanceId, objective: run.objective.id, confidence: fit.confidence }); return null; }
    // A question about something else than the lesson ("Red skin" in a weight lesson) is taken out; with too few left, the next piece comes.
    if (fit?.strays?.length) {
      const kept = onIdea(section.componentId, section.data, fit.strays), refused = kept === 'refuse' || (kept.data !== section.data && !binds(kept.data));
      log('strays', { piece: instanceId, refused, cut: !refused && kept.data !== section.data, asks: asks.filter(a => fit.strays!.includes(a.id)).map(a => a.ask.slice(0, 160)) });
      if (refused) return null;
      if (kept.data !== section.data) {
        section = { ...section, data: kept.data as OrderedComponent['data'] };
        // Pip's lines were written from the questions that are gone.
        lines = await writeLines(section.data);
      }
    }
    // No lines: the piece still runs, with a plain hand-over and nothing that could describe it wrongly.
    const said: PieceLines = lines?.result ? { ...lines.result } : { ...PLAIN_LINES };
    // A picture card asks for each part itself; a hand-over that names another one ("Can you find the arm?") sends the child there.
    if (choice.componentId === 'picture-card') said.handOver = 'Your turn!';
    return { objectiveId: run.objective.id, pick: { ...choice, ...said }, section, item };
  }, [topic, gradeLevel, subject, brief, learningObservations]);

  /** `quick`: the child is waiting. `onPick` is told the pick, so a second piece asked for meanwhile is a different one. */
  const readyPiece = useCallback(async (run: ObjectiveRun, quick: boolean, avoid: string[] = [], onPick?: (componentId: string) => void): Promise<ReadyPiece | 'none' | null> => {
    const t0 = Date.now();
    const ask = {
      kind: 'piece', topic, gradeLevel, child: readingOf(await learnerOf()),
      objective: { id: run.objective.id, text: run.objective.text },
      others: runsRef.current.filter(r => r.objective.id !== run.objective.id).map(r => r.objective.text),
      tried: run.tries.map(t => ({ componentId: t.componentId, evalMode: t.evalMode, title: sectionsRef.current.find(s => s.instanceId === t.instanceId)?.title ?? t.componentId, result: t.result })),
      // The lesson opened on this drawing with its parts to tap: a card of the same drawing would be the same thing again.
      recent: recent.current, quick, avoid: thingsWithParts(topic, objectives.map(o => o.text)).length === 1 ? [...avoid, 'picture-card'] : avoid, ...(wants.current.has(run.objective.id) ? { want: wants.current.get(run.objective.id) } : {}),
    };
    type Reply = { result: PieceChoice | null; why?: string; usd?: number };
    let reply = await askDirector<Reply>(ask);
    // One dropped request must not cost the child an idea.
    if (!reply) { await wait(800); reply = await askDirector<Reply>(ask); }
    const choice = reply?.result ?? null;
    log('pick', { objective: run.objective.id, quick, pick: choice ? `${choice.componentId}/${choice.evalMode}` : null, why: choice?.why ?? reply?.why ?? 'no reply', usd: reply?.usd ?? null, ms: Date.now() - t0 });
    if (!choice) return null;
    if (choice.componentId === NONE_FITS) return 'none';
    onPick?.(choice.componentId);
    return buildPiece(run, choice);
  }, [topic, gradeLevel, objectives, buildPiece]);

  // ── The lesson's plan: a pool of activities, built ahead ──────────────────
  const pool = useRef<PlannedPiece[]>([]);
  const jobs = useRef(new Map<string, { state: PieceState; done: Promise<ReadyPiece | null>; piece?: ReadyPiece }>());
  const stateOf = (id: string): PieceState => jobs.current.get(id)?.state ?? 'waiting';
  const planLeft = (objectiveId: string) => pool.current.filter(p => p.objectiveId === objectiveId && !['used', 'failed'].includes(stateOf(p.id)));
  const startBuild = (p: PlannedPiece) => {
    const known = jobs.current.get(p.id);
    if (known) return known.done;
    const run = runsRef.current.find(r => r.objective.id === p.objectiveId)!;
    const job: { state: PieceState; done: Promise<ReadyPiece | null>; piece?: ReadyPiece } = { state: 'building', done: Promise.resolve(null) };
    job.done = buildPiece(run, p).catch(() => null).then(piece => {
      job.state = piece ? 'ready' : 'failed';
      job.piece = piece ?? undefined;
      log('plan-built', { plan: p.id, objective: p.objectiveId, pick: `${p.componentId}/${p.evalMode}`, ok: Boolean(piece) });
      if (!piece) {
        const spare = spokenSpare(pool.current, stateOf, p, thingsWithParts(topic, objectives.map(o => o.text))[0]?.thing);
        if (spare) { pool.current.push(spare); log('plan-spare', { for: p.id, pick: `${spare.componentId}/${spare.evalMode}` }); }
      }
      buildAhead();
      return piece;
    });
    jobs.current.set(p.id, job);
    return job.done;
  };
  /** Keeps a few activities ready while the child works, so what the tutor picks comes up at once. */
  const buildAhead = () => {
    while (liveRef.current) {
      const states = Array.from(jobs.current.values()).map(j => j.state);
      if (states.filter(s => s === 'building').length >= BUILD_AT_ONCE || states.filter(s => s === 'building' || s === 'ready').length >= KEEP_READY) return;
      const p = buildNext(pool.current, stateOf, runsRef.current.filter(r => r.status === 'open').map(r => r.objective.id));
      if (!p) return;
      void startBuild(p);
    }
  };
  /** Resolves once the plan is in, or has failed (an empty pool: the tutor then picks each piece itself). */
  const planned = useRef<Promise<void> | null>(null);
  const loadPlan = () => (planned.current ??= (async () => {
    const t0 = Date.now(), manifest = await plan;
    pool.current = manifest ? poolFrom(manifest, objectives, gradeLevel) : [];
    log('plan', { ms: Date.now() - t0, pieces: pool.current.map(p => `${p.objectiveId}: ${p.componentId}/${p.evalMode} "${p.title}"`),
      objectives: objectives.map(o => ({ id: o.id, text: o.text.slice(0, 400) })), planned: pool.current.map(p => ({ id: p.id, objective: p.objectiveId, intent: p.intent.slice(0, 300) })) });
    buildAhead();
  })().catch(e => { log('plan', { error: e instanceof Error ? e.message : 'error' }); }));
  /** An activity of the plan for this idea: the tutor's choice if it is ready, else the first that is. Null when the plan has none left. */
  const fromPlan = async (objectiveId: string, chosen?: string): Promise<ReadyPiece | null> => {
    await loadPlan();
    for (;;) {
      const p = bringNext(pool.current, stateOf, objectiveId, chosen, !runsRef.current.find(r => r.objective.id === objectiveId)?.tries.length, gradeLevel);
      if (!p) return null;
      if (stateOf(p.id) === 'ready') return jobs.current.get(p.id)!.piece!;
      void startBuild(p);
      // Whichever of this idea's activities is made first ends the wait.
      await Promise.race(planLeft(objectiveId).flatMap(x => { const j = jobs.current.get(x.id); return j?.state === 'building' ? [j.done] : []; }));
    }
  };

  /**
   * The piece for an objective while the child waits: the one built ahead if there is one, against a quick one started now
   * (or after a while, when the first is itself quick). The first ready wins; nothing is waited on past `GIVE_UP_MS`.
   */
  const pieceNow = (run: ObjectiveRun, ahead: Promise<ReadyPiece | 'none' | null> | undefined, secondAfter = 300) => new Promise<ReadyPiece | 'none' | null>(resolve => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let open = 0, nothingFits = false, settled = false, second = false;
    const picked: string[] = [];
    const settle = (p: ReadyPiece | 'none' | null, why: string) => {
      if (settled) return;
      settled = true; timers.forEach(clearTimeout);
      log('ready', { objective: run.objective.id, why });
      resolve(p);
    };
    const enter = (p: Promise<ReadyPiece | 'none' | null>, name: string) => {
      open++;
      void p.catch(() => null).then(r => {
        open--;
        if (settled) return;
        if (r && r !== 'none') { settle(r, name); return; }
        if (r === 'none') nothingFits = true;
        // Failed or nothing fits: try the second at once, and stop when nothing is left to wait for.
        if (!second) startSecond('the first gave nothing'); else if (!open) settle(nothingFits ? 'none' : null, 'nothing came');
      });
    };
    const startSecond = (why: string) => {
      if (settled || second) return;
      second = true;
      log('second', { objective: run.objective.id, why, avoid: picked });
      // No quick activity teaches this idea: a slow one is worth the wait, with the board to teach from meanwhile.
      if (nothingFits) { clearTimeout(giveUp); timers.push(setTimeout(() => settle(null, 'gave up'), GIVE_UP_SLOW_MS)); }
      const planned = pool.current.map(p => p.componentId), done = runsRef.current.flatMap(r => r.tries.map(t => t.componentId));
      enter(readyPiece(run, !nothingFits, Array.from(new Set([...picked, ...planned, ...done])).slice(0, 29)), 'second');
    };
    const giveUp = setTimeout(() => settle(null, 'gave up'), GIVE_UP_MS);
    timers.push(giveUp);
    if (ahead) {
      enter(ahead, 'built ahead');
      // A tick, so a piece that is already built wins without asking for another.
      timers.push(setTimeout(() => startSecond('the one built ahead is not ready'), secondAfter));
    } else {
      enter(readyPiece(run, true, [], c => picked.push(c)), 'first');
      timers.push(setTimeout(() => startSecond('the first is slow'), SECOND_PIECE_MS));
    }
  });

  // ── The board while no piece is on it ───────────────────────────────────
  const [board] = useState(() => waitingBoard(topic, objectives.map(o => o.text), brief));
  const [about, setAbout] = useState<string | null>(null);
  const [linesLeft] = useState(() => ({ current: boardLines(board) }));
  const linesSaid = useRef(0);
  /** The part Pip asked the child to tap, until it is found. */
  const finding = useRef<string | null>(null);
  const tapped = useRef<string | null>(null);
  const wake = useRef<(() => void) | null>(null);
  const onBoardTap = (name: string) => { reaction.owed(); tapped.current = name; log('tap', { name }); finishLine(); wake.current?.(); };
  const boardAt = useRef(Date.now());
  const handMoved = useRef(0);
  const words = useRef<string | null>(null);
  /** Her line on leaving the drawing, while she says it: the board changes with it. */
  const leaving = useRef<Promise<void> | null>(null);
  /** The tutor agent's stay-or-go for the board as it is now; a plain rule when it does not answer. */
  const stayOrGo = async (objective: string, about: string, left: string[], quietMs: number, asked?: string, next?: string): Promise<LeaveChoice> => {
    const t0 = Date.now();
    const reply = await askDirector<{ result: LeaveChoice | null; usd?: number }>({
      kind: 'leave', topic, gradeLevel, objective, board: about, did: did.current.slice(-20), left, ...(asked ? { asked } : {}),
      quietSeconds: Math.round(quietMs / 1000), boardSeconds: Math.round((Date.now() - boardAt.current) / 1000), ...(next ? { next } : {}), recent: recent.current.slice(-6),
    });
    const choice = reply?.result ?? plainLeave(did.current, quietMs);
    log('leave', { move: choice.move, line: choice.say, why: choice.why ?? null, by: reply?.result ? 'tutor' : 'code', did: did.current.slice(-20), quietMs, usd: reply?.usd ?? null, ms: Date.now() - t0 });
    return choice;
  };
  /** The tutor's choice of what comes after a piece; the plain rule when it does not answer in time. */
  const whatNext = async (id: string, end: PieceEnd, childAsked: boolean, all = runsRef.current, within = NEXT_MS): Promise<Pick<NextChoice, 'move' | 'how' | 'piece' | 'objectiveId' | 'say'>> => {
    const t0 = Date.now(), run = all.find(r => r.objective.id === id)!;
    const title = (instanceId: string, or: string) => sectionsRef.current.find(s => s.instanceId === instanceId)?.title ?? or;
    // A child who asked to move on is not given another go at it.
    const left = heardFirst(planLeft(id), gradeLevel, run.tries.length > 0), upNext = all.find(r => r.status === 'open' && r.objective.id !== id);
    const toDo = left.length;
    const moves = possibleMoves(all, id, toDo, childAsked || end === 'left').filter(m => !(childAsked && m === 'again'));
    const options = (pieces: PlannedPiece[], objective: string): NextOption[] => pieces.slice(0, 12).map(p => ({ id: p.id, objective, title: p.title.slice(0, 300), what: p.intent.slice(0, 250), ready: stateOf(p.id) === 'ready', aloud: answersAloud(p.componentId, p.evalMode) }));
    const again = offered(options(left, run.objective.text), run.tries.length, all.length, all.some(r => r.tries.some(t => answersAloud(t.componentId, t.evalMode))));
    const reply = await Promise.race([askDirector<{ result: NextChoice | null; usd?: number }>({
      kind: 'next', topic, gradeLevel, objective: run.objective.text, moves,
      tries: run.tries.map((t, i) => ({ title: title(t.instanceId, t.componentId).slice(0, 300), componentId: t.componentId, evalMode: t.evalMode, end: i === run.tries.length - 1 ? end : t.result ?? 'left' })),
      did: [...did.current, ...(childAsked ? ['asked to move on'] : [])].slice(-20),
      upNext: upNext?.objective.text,
      planned: { again, next: upNext ? options(heardFirst(planLeft(upNext.objective.id), gradeLevel), upNext.objective.text) : [] },
      earlier: earlierIdeas(all, id).map(r => ({ id: r.objective.id, text: r.objective.text })), recent: recent.current.slice(-6),
    }), wait(within).then(() => null)]);
    const choice = reply?.result ?? { ...plainNext(all, id, end, toDo), ...(again.length && again.length < left.length ? { piece: again[0].id } : {}), say: '' };
    log('next', { objective: id, end, move: choice.move, piece: choice.piece ?? null, how: choice.how ?? null, line: choice.say, why: reply?.result?.why ?? null, by: reply?.result ? 'tutor' : 'code', moves, usd: reply?.usd ?? null, ms: Date.now() - t0 });
    return choice;
  };
  /**
   * Pip teaches from the board while the next piece is made, and until the child is done with it. A piece being ready never
   * takes the board away: the tutor is asked once the child is not in the middle of something, and says so before leaving.
   */
  const teachWhile = async (piece: Promise<ReadyPiece | 'none' | null>, objective: string, bridge = ''): Promise<ReadyPiece | 'none' | null> => {
    let got: { piece: ReadyPiece | 'none' | null } | null = null;
    void piece.then(p => { got = { piece: p }; wake.current?.(); });
    const ready = () => got as { piece: ReadyPiece | 'none' | null } | null;
    await Promise.race([piece, wait(400)]);
    // The child finished the last piece and Pip has closed it: a ready one follows it straight away.
    if (ready() && shownRef.current) return piece;
    if (shownRef.current) { await say(bridge || 'Let\'s look at this together!'); shownRef.current = null; setShown(null); }
    did.current = [];
    boardAt.current = Date.now();
    let actAt = Date.now(), askedAt = 0;
    const partsLeft = () => boardLeft(board, did.current);
    const openAsk = (find: string | null) => (find ? `tap the ${find}` : countOpen(board, did.current));
    const partNamed = (name?: string) => (name && board.show === 'parts' ? board.parts.find(p => p.toLowerCase() === name.toLowerCase()) ?? null : null);
    const pause = async (ms: number) => {
      if (tapped.current || words.current) return;
      await Promise.race([new Promise<void>(r => { wake.current = r; }), wait(ms)]);
      wake.current = null;
    };
    /** The tutor's choice, dropped when the child does something first: that is answered, and the tutor is asked again after it. */
    const unless = (asked: Promise<LeaveChoice>) => Promise.race([asked, new Promise<null>(r => { if (tapped.current || words.current) r(null); else wake.current = () => { if (tapped.current || words.current) r(null); }; })]);
    let misses = 0;
    while (liveRef.current) {
      const ripe = ready();
      // Nothing to move on to: the lesson goes to its next idea with this same board up.
      if (ripe && (!ripe.piece || ripe.piece === 'none')) break;
      const name = tapped.current, heard = words.current; tapped.current = null; words.current = null;
      const find = finding.current;
      if (name) {
        // Every tap gets its answer, whatever else is ready.
        misses = find && name !== find ? misses + 1 : 0;
        // Still not found: she shows it, rather than ask a fourth time.
        const show = Boolean(find) && misses >= SHOW_AFTER;
        const line = find ? (name === find ? foundLine(find) : show ? hereLine(find) : notFoundLine(name, find)) : tapLine(board, name, did.current.map(d => d.replace(/^tapped the /, '')));
        did.current.push(find ? `was asked for the ${find} and tapped the ${name}${name === find ? ': right' : ''}` : board.show === 'count' ? `counted ${name}` : `tapped the ${name}`);
        if (find) log('find', { asked: find, tapped: name, right: name === find });
        if (name === find || show) { finding.current = null; misses = 0; }
        setAbout(show ? find : !find || name === find ? name : null);
        await say(line ?? undefined, undefined, true);
        actAt = Date.now(); askedAt = 0;
        continue;
      }
      if (heard) {
        // The child spoke: the tutor answers now, whatever else is waiting.
        did.current.push(`said: ${heard}`);
        const choice = await stayOrGo(objective, boardWords(board), partsLeft(), 0, openAsk(find), ripe?.piece && ripe.piece !== 'none' ? ripe.piece.pick.title : undefined);
        actAt = Date.now();
        if (tapped.current) continue;
        if (choice.move === 'go' && ripe) { leaving.current = say(choice.say, undefined, true); break; }
        if (choice.say) { finding.current = partNamed(choice.find) ?? finding.current; await say(choice.say, undefined, true); actAt = Date.now(); }
        continue;
      }
      if (ripe?.piece && boardDone(board, did.current)) { leaving.current = say(FIND_OUT_LINE); break; }
      const now = Date.now();
      if (ripe && ripe.piece !== 'none' && ripe.piece && now - askedAt > EXPLORE_MS && mayConsiderLeaving({
        sinceAct: now - actAt, sinceMove: now - handMoved.current, asking: Boolean(openAsk(find)), unanswered: false })) {
        const left = partsLeft();
        const choice = await unless(stayOrGo(objective, boardWords(board), left, now - actAt, openAsk(find), ripe.piece.pick.title));
        askedAt = Date.now();
        // The child did something meanwhile: that comes first, and the question is asked again after it.
        if (!choice || tapped.current || words.current) { askedAt = 0; continue; }
        if (choice.move === 'go') { leaving.current = say(choice.say); break; }
        if (choice.say) { finding.current = partNamed(choice.find); await say(choice.say); actAt = Date.now(); await pause(EXPLORE_MS); continue; }
      }
      // While it is being made, or while the tutor stays: Pip's next line from the board, once the child is not busy.
      let next: BoardLine | undefined;
      if (!find && now - actAt >= (did.current.length ? CALM_MS : 0)) {
        if (linesSaid.current < OPENING_LINES || board.show !== 'parts') next = linesLeft.current.shift();
        else if (partsLeft().length) {
          const choice = await unless(stayOrGo(objective, boardWords(board), partsLeft(), now - actAt));
          if (!choice || tapped.current || words.current) continue;
          if (choice.move === 'stay' && choice.say) next = { say: choice.say, about: null, find: partNamed(choice.find) ?? undefined };
          else { actAt = Date.now(); await pause(EXPLORE_MS); continue; }
        }
        if (next) linesSaid.current++;
      }
      if (next?.say) {
        finding.current = next.find ?? null;
        setAbout(next.about);
        await say(next.say);
        actAt = Date.now();
        await pause(next.about ? 300 : EXPLORE_MS);
      } else await pause(700);
    }
    setAbout(null);
    finding.current = null;
    return piece;
  };

  // ── What the child says: the director answers ────────────────────────────
  const skip = useRef<(() => void) | null>(null);
  useEffect(() => ai.subscribeLearnerWords(text => {
    acts.current++;
    child.current.at = Date.now();
    remember(`Child: ${text}`);
    const id = shownRef.current;
    const pieces = sectionsRef.current.filter(s => s.componentId !== 'curator-brief');
    // On the waiting board her words go to the tutor's stay-or-go, which answers them.
    // She stops what she was saying to listen, so the answer does not wait behind it.
    if (!id) { words.current = text; finishLine(); wake.current?.(); return; }
    if (!pieces.length) return;
    // An answer to the piece's own spoken question belongs to the item's boss path (the workspace writes Pip's reply and
    // the dialogue observer judges it, and asking to go on is heard there too); a second reply from here would talk over it.
    const task = workspaceRef.current?.runtime.getSnapshot().task;
    if (bossAnswers(workspaceRef.current?.runtime.getSnapshot())) return;
    const activities = directorActivities(pieces, kind => Boolean(getPrimitive(kind as OrderedComponent['componentId'])?.supportsEvaluation));
    // Help for a task is for that task: solved meanwhile, or another one up, it would be about something that is gone.
    const asked = boardTask(workspaceRef.current?.runtime.getSnapshot(), id);
    const stillOn = () => {
      if (shownRef.current !== id) return false;
      const now = boardTask(workspaceRef.current?.runtime.getSnapshot(), id);
      return !asked?.open || Boolean(now?.open && now.key === asked.key);
    };
    const hand = task && taskLine(task).say && task.phase === 'working' && task.demand?.response !== 'speech' ? taskLine(task).say!.slice(0, 600) : null;
    // "I don't know" is answered at once, with the line written when the task came up; asking the tutor then took up to 4.6 s (2026-12-29).
    const help = hand && asked && asksForHelp(text) ? activityNotes.help(asked.key) : null;
    if (help) { log('help', { said: text, say: help }); void say(help, stillOn, true); return; }
    const said = askDirector<{ result: DirectorMove | null }>({ kind: 'move', topic, activities, activityId: id, recent: recent.current, said: text,
      ...(hand ? { handTask: hand } : {}) })
      .then(reply => {
        const move = reply?.result;
        log('move', { said: text, move: move?.move ?? null, say: move?.say ?? null });
        // A child who spoke is always answered: with no reply from the tutor, the task is said again.
        if (!move) return hand ? say(hand, stillOn, true) : undefined;
        const answer = say(move.say, move.move === 'next' ? undefined : stillOn, true);
        // "Next!" on a piece: the child wants to move on, and the lesson does.
        if (move.move === 'next') skip.current?.();
        return answer;
      });
    answering.current = said.catch(() => undefined);
  }), [ai, topic, say, finishLine]);

  // ── The lesson ───────────────────────────────────────────────────────────
  // The lesson runs once, and stops only when the session really unmounts (React's dev double mount runs the
  // effects twice; a flag owned by the first run would stop the lesson it started).
  const started = useRef(false);
  const liveRef = useRef(true);
  useEffect(() => { liveRef.current = true; return () => { liveRef.current = false; }; }, []);
  useEffect(() => {
    if (!ai.isConnected || started.current) return;
    started.current = true;
    void (async () => {
      try { await lesson(); } catch (e) { log('error', { error: e instanceof Error ? e.message : String(e) }); }
    })();
    async function lesson() {
      const first = currentObjective(runsRef.current);
      if (!first) return;
      setBuilding(true);
      // The first piece is a quick one, made while Pip says hello.
      // The board has something to do on it, so the plan's first activity is worth waiting for; with little on the board a quick one starts sooner.
      let firstPiece: ReturnType<typeof pieceNow> | null = pieceNow(first, fromPlan(first.objective.id), board.show === 'wonders' ? SECOND_PIECE_MS : PLAN_MS);
      /** What the tutor chose to bring next: a planned activity, or (null) one made fresh to its own description. */
      let chosen: string | null | undefined;
      // Pieces built ahead while the child works, by objective.
      const ahead = new Map<string, Promise<ReadyPiece | 'none' | null>>();
      /** What the tutor said on choosing what comes next, for when that is not ready yet. */
      let bridge = '';
      await say(`${helloLine(topic, brief.today)} Let's get started!`);
      while (liveRef.current) {
        const run = currentObjective(runsRef.current);
        if (!run) break;
        setBuilding(true);
        const coming: ReturnType<typeof pieceNow> = firstPiece ?? pieceNow(run, chosen === null ? undefined : ahead.get(run.objective.id) ?? fromPlan(run.objective.id, chosen), LATE_MS);
        firstPiece = null;
        chosen = undefined;
        ahead.delete(run.objective.id);
        const piece: ReadyPiece | 'none' | null = await teachWhile(coming, run.objective.text, bridge);
        bridge = '';
        if (!liveRef.current) return;
        if (!piece || piece === 'none') {
          leaving.current = null;
          log('no-piece', { objective: run.objective.id, why: piece === 'none' ? 'nothing on the menu teaches it' : 'pick or build failed' });
          setRunsBoth(runsRef.current.map(r => (r.objective.id === run.objective.id ? { ...r, status: 'moved_on' } : r)));
          continue;
        }
        const { pick, section, item } = piece;
        // No line announces an activity ("Now let's look at a letter and say its sound!", 2026-12-29; principle 11): it comes up and Pip
        // teaches it. Leaving the drawing, the board changes as she closes it.
        const brought = leaving.current ?? Promise.resolve();
        const voiced = Boolean(leaving.current);
        leaving.current = null;
        for (const t = Date.now(); voiced && !aiRef.current.isAudioPlaying && Date.now() - t < VOICE_ON_MS;) await wait(40);
        if (!liveRef.current) return;
        log('show', { piece: section.instanceId, objective: run.objective.id });
        remember(`Done in this lesson: ${pick.componentId}/${pick.evalMode}`);
        setRunsBoth(addTry(runsRef.current, run.objective.id, { instanceId: section.instanceId, componentId: pick.componentId, evalMode: pick.evalMode }));
        onPiece(section, item);
        setBuilding(false);
        child.current = { at: Date.now(), acted: false };
        did.current = [];
        boardAt.current = Date.now();
        openingPiece.current = true;
        shownRef.current = section.instanceId;
        setShown(section.instanceId);
        // While Pip teaches and the child works, the next objective's piece is built, so a right answer does not wait.
        // The very next one is a quick one: a child can finish a piece in half a minute, and a slow one took 104 s. The one
        // after that has a whole piece's time to be made, so it may be any activity.
        // The plan's activities are built ahead by themselves; this is for a lesson whose plan failed.
        const job = Array.from(jobs.current.values()).find(j => j.piece === piece);
        if (job) job.state = 'used';
        void loadPlan().then(() => {
          buildAhead();
          if (pool.current.length) return;
          runsRef.current.filter(r => r.status === 'open' && r.objective.id !== run.objective.id).slice(0, 2).forEach((r, i) => {
            if (!ahead.has(r.objective.id)) ahead.set(r.objective.id, readyPiece(r, i === 0));
          });
        });
        // One idea first, unless the waiting board has just taught it from the same drawing. A child who starts at once is not
        // talked over: the rest is left out, and they hear what to do.
        const taught = pick.componentId === 'picture-card' && board.show === 'parts' && linesSaid.current > 0;
        const start = new Promise<void>(r => { began.current = r; });
        await Promise.race([brought, start]);
        let talk = Promise.resolve(), talked = true;
        for (const line of [pick.open, ...(taught ? [] : pick.teach)].filter(Boolean)) {
          if (child.current.acted) break;
          talked = false;
          talk = say(line, () => !child.current.acted).then(() => { talked = true; });
          await Promise.race([talk, start]);
        }
        began.current = null;
        if (child.current.acted) await wait(JUDGE_MS);
        // The activity's own first task, said in full: under the director nobody else says it, and a pre-reader cannot read it.
        const taskNow = () => boardTask(workspaceRef.current?.runtime.getSnapshot(), section.instanceId);
        // It opens by teaching aloud itself: there is nothing for the child to do yet, so no "Your turn!".
        const leads = () => leadsOn.current === section.instanceId;
        for (const t = Date.now(); !taskNow() && !leads() && workspaceRef.current?.items.has(section.instanceId) && Date.now() - t < TASK_UP_MS;) await wait(50);
        const task = taskNow();
        // Got right already: the next task is on its way, with its own words.
        const solved = () => did.current.some(d => d.startsWith('right:'));
        if (task || !leads()) await say(task ? /\byour turn\b/i.test(task.say) ? task.say : `Your turn! ${task.say}` : pick.handOver, () => !solved(), !talked);

        openingPiece.current = false;
        // The tutor chooses what comes next as soon as the last task is solved: the activity's own result comes seconds later, and
        // choosing only then left the child eleven seconds with nothing (letter S lesson, 2026-12-28).
        let early: ReturnType<typeof whatNext> | null = null;
        const chooseEarly = () => {
          const snap = workspaceRef.current?.runtime.getSnapshot();
          if (!early && snap?.instanceId === section.instanceId && snap.task?.workspace?.finishing) early = whatNext(run.objective.id, 'right', false, recordResult(runsRef.current, section.instanceId, 'right'), EARLY_NEXT_MS);
        };
        const offEarly = workspaceRef.current?.runtime.subscribe(chooseEarly);
        chooseEarly();
        let over = false;
        const result = await Promise.race([resultFor(section.instanceId), new Promise<'skip'>(r => { skip.current = () => r('skip'); }),
          new Promise<'stopped'>(r => { struggled.current = () => r('stopped'); }),
          quietEnd(section, run.objective.text, () => over)]);
        over = true;
        offEarly?.();
        skip.current = null;
        struggled.current = null;
        waiting.current = null;
        if (!liveRef.current) return;
        const end: PieceEnd = result === 'right' || result === 'miss' ? result : 'left';
        if (end === 'left') {
          // Its next task must not be said over what comes after it.
          workspaceRef.current?.focus(null);
          log('left', { piece: section.instanceId, by: result === 'skip' ? 'child' : 'tutor' });
        }
        else setRunsBoth(recordResult(runsRef.current, section.instanceId, end));
        finishedPiece.current = section.instanceId;
        // The tutor chooses while Pip finishes speaking to the last answer, so choosing costs the child no silence.
        const [choice, spoken] = await Promise.all([
          (async () => (end === 'right' && early ? await Promise.race([early, wait(NEXT_MS).then(() => null)]) : null) ?? whatNext(run.objective.id, end, result === 'skip', runsRef.current, early && end === 'right' ? 0 : NEXT_MS))(),
          activityNotes.answered()]);
        if (!liveRef.current) return;
        // A piece that was left has been closed out loud already, and praise for the last answer closes a finished one.
        // The last answer already had its praise: another line about it only keeps the child from what comes next (12-28: 11 to 16 seconds).
        if (end === 'miss' || (end === 'right' && !spoken)) {
          await say(choice.say || (end === 'right' ? pick.right : pick.miss));
        }
        // Left by the tutor: her line on leaving closed it.
        else if (result !== 'moved') bridge = choice.say;
        const on = choice.move === 'back' ? choice.objectiveId! : run.objective.id;
        if (choice.move === 'next') wants.current.delete(on);
        else { if (choice.how) wants.current.set(on, choice.how); ahead.delete(on); }
        chosen = choice.piece ?? (choice.move !== 'next' && choice.how ? null : undefined);
        setRunsBoth(applyNext(runsRef.current, run.objective.id, choice));
        buildAhead();
      }
      if (!liveRef.current) return;
      setBuilding(false);
      shownRef.current = null;
      setShown(null);
      // No piece at all (a topic the beta's activities do not teach yet): say so plainly, never "You did it!".
      // "You did it" only when the child got one right; otherwise thanks for trying.
      const taught = runsRef.current.some(r => r.tries.length > 0);
      const gotOne = runsRef.current.some(r => r.status === 'got');
      await say(gotOne ? doneLine(topic) : taught ? 'Thanks for playing with me! We can try these again soon.'
        : 'I don\'t have a game for this one yet. Let\'s pick another topic!');
      setFinished(true);
      log('finished', { runs: runsRef.current.map(r => ({ id: r.objective.id, status: r.status, tries: r.tries.map(t => t.result) })) });
      onFinished?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ai.isConnected]);

  // The piece on the board is the one the tutor context and the workspace attend to.
  const { sessionMode, isConnected, switchPrimitive } = ai;
  useEffect(() => {
    if (!shown) { workspaceRef.current?.focus(null); return; }
    const section = sections.find(s => s.instanceId === shown);
    if (!section) return;
    workspaceRef.current?.focus(section.instanceId);
    if (sessionMode === 'lesson' && isConnected) switchPrimitive(lessonPrimitiveContext(section, workspaceRef.current?.items.get(section.instanceId)));
  }, [shown, sections, sessionMode, isConnected, switchPrimitive]);

  // A picture that moves Pip into its own scene has her there; she is never on screen twice.
  const inScene = usePipScene().surface !== null;
  const preReader = isPreReaderGrade(gradeLevel);
  const hearPrompt = useCallback((text: string) => { void say(text, undefined, true); }, [say]);
  const pieces = sections.filter(s => s.componentId !== 'curator-brief' && s.audience !== 'caregiver');
  const current = currentObjective(runs);
  return (
    <div className="mx-auto flex w-full max-w-7xl gap-6 px-2 pb-10" data-tutor-beta>
      <aside className="sticky top-6 hidden h-fit w-44 shrink-0 flex-col items-center gap-3 pt-6 md:flex">
        {!inScene && <PipCharacter mood={talking ? 'speaking' : 'listening'} talking={talking} size={150} />}
      </aside>
      <section className="min-w-0 flex-1">
        {/* The lesson's ideas: the one Pip is teaching glows, and each gets a check when the child has it. */}
        <nav className="mb-4 flex flex-wrap gap-2" aria-label="What we're learning">
          {runs.map((r, i) => (
            <span key={r.objective.id} data-objective={r.objective.id} data-status={r.status}
              className={`flex h-10 min-w-10 items-center justify-center gap-2 rounded-full border px-3 text-base ${
                current?.objective.id === r.objective.id ? 'border-cyan-300/70 bg-cyan-400/15 text-cyan-100'
                  : r.status === 'got' ? 'border-emerald-300/40 bg-emerald-400/10 text-emerald-100' : 'border-white/10 bg-slate-900/40 text-slate-400'}`}>
              {r.status === 'got' ? <Check className="h-5 w-5 text-emerald-300" /> : i + 1}
            </span>
          ))}
        </nav>
        <SpokenPrompts.Provider value={preReader ? hearPrompt : null}>
        <div className="relative min-h-[70vh] overflow-hidden rounded-3xl border border-white/10 bg-slate-950/40 p-4 backdrop-blur-xl" onPointerMove={() => { handMoved.current = Date.now(); }} onPointerDownCapture={childActed} onKeyDownCapture={childActed} data-board={shown ? 'piece' : building ? 'building' : 'idle'}>
          {/* One board that changes in place: the waiting board and each piece slide over one another, and a thing on both flies across. */}
          <BoardLayers current={shown ?? 'waiting'} layers={[
            { key: 'waiting', node: (
              <div className="flex min-h-[64vh] flex-col items-center justify-center gap-6 text-center" data-waiting={finished || !current ? 'finished' : board.show}>
                {/* Once every idea is done the lesson is closing: the check, never the waiting board's picture again. */}
                {finished || !current ? <Check className="h-20 w-20 text-emerald-300" /> : <WaitingBoard board={board} about={about} onTap={onBoardTap} preReader={preReader} />}
              </div>
            ) },
            // Every piece stays mounted, so its work survives; only the one Pip is teaching shows.
            ...pieces.map((section, i) => ({ key: section.instanceId, keep: true, node: (
              <div data-piece={section.instanceId}>
                <OrderedSection item={section} index={i} onDetailItemClick={onDetailItemClick} onTermClick={onDetailItemClick} hideChrome />
              </div>
            ) })),
          ]} />
        </div>
        </SpokenPrompts.Provider>
      </section>
    </div>
  );
};
