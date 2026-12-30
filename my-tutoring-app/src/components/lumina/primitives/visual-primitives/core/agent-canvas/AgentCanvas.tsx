'use client';

/**
 * Agent Canvas: a general agent primitive (USER 2026-11-09/10). An author agent writes a small program the child
 * operates (drag, place, connect, set, run), plays it itself in a browser, and ships it when its own playthrough
 * reaches the goal and its own wrong attempt does not (`service/agent-kit/canvas/canvasAuthor.ts`).
 *
 * This component is the host. The program runs in a sandboxed frame and reports whether its goal is met, plain facts of
 * what is on screen, and what the child's hands did. The host owns everything around it: the prompt, Check, the
 * verdict, the sounds, the tutor's scene and the evaluation record. The program never tells the child they are right.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import {
  LuminaCard, LuminaCardHeader, LuminaCardTitle, LuminaCardDescription, LuminaCardContent,
  LuminaBadge, LuminaButton, LuminaActionButton, LuminaChallengeCounter, LuminaFeedbackCard, LuminaPrompt,
} from '../../../../ui';
import { usePrimitiveEvaluation, type PrimitiveEvaluationResult } from '../../../../evaluation';
import type { AgentCanvasMetrics } from '../../../../evaluation/types';
import type { TeachingWorkspace } from '../../../../components/live-activity/runtime/useTeachingWorkspace';
import type { TeachingEvaluationResult } from '../../../../components/live-activity/runtime/useWorkspaceRunner';
import { withWorkspaceOnly } from '../../../../components/live-activity/runtime/withTeachingWorkspace';
import { useWorkspaceProgressFor } from '../../../../components/live-activity/runtime/useWorkspaceProgress';
import { usePhaseResults, type PhaseConfig, practiceScore } from '../../../../hooks/usePhaseResults';
import PhaseSummaryPanel from '../../../../components/PhaseSummaryPanel';
import { SoundManager } from '../../../../utils/SoundManager';
import { PipDock, PipWorkspace } from '../../../../pip/WorkspacePip';
import { CanvasFrame, acceptsParams, type CanvasAct } from '../../../../service/agent-kit/canvas/CanvasFrame';
import { canvasHearLetterRequest, canvasHearPartRequest, canvasHearRequest, canvasPage, canvasScene, describeCanvasWork, isPreschoolBand, withoutAnswers, type CanvasChallenge, type CanvasTry } from './agentCanvasWorkspace';
import { agentCanvasBoss, agentCanvasLevers } from './agentCanvas.boss';
import { useAuthoredLevers } from '../../../../service/agent-kit/useAuthoredLevers';
import { CanvasPilotVote } from './CanvasPilotVote';
import { namedEvidence, reportNamedEvidence } from './namedMisconception';
import { mergeVoice, pretendVoice, voiceFeed } from '../../../../service/agent-kit/canvas/canvasVoice';
import { LessonVoiceBridge } from './LessonVoiceBridge';
import { judgedByPick, partAsk, partPicked } from '../../../../service/core/agent-canvas/letterAsk';
import { letterTallies, type LetterHands } from './letterTries';
import { lettersOf, problemTries } from './problemTries';
import { cardLine } from '../../../../service/childAgent/cardLines';
import { movesNeeded, reportHands, tellsWrongPicks, watchHands, type HandsWatch } from './canvasHands';
import { LuminaIcon } from '../../../../ui';

// ============================================================================
// Data contract
// ============================================================================

export interface AgentCanvasData {
  title: string;
  description: string;
  /** 1-6 canvases, each written, played and checked by the author agent. REQUIRED. */
  challenges: CanvasChallenge[];
  /** One page shared by every challenge that carries `params` instead of its own `html` (several problems on one program). */
  page?: string;
  challengeType: 'canvas';
  gradeBand?: string;
  /** How the session was authored (for QA; never shown). */
  agentDebug?: Record<string, unknown>;
  /** The library canvas this lesson serves, when it came from the library or the pilot. */
  canvasId?: string;
  /**
   * Check itself when the goal is met (preschool USER 2026-12-13, every grade USER 2026-12-19): a child who finishes
   * should not have to find and press Check. A goal that turns true after the child worked on the canvas, and stays true
   * a moment, is checked as if Check were pressed. A wrong canvas is never checked by itself: the child keeps trying.
   * Absent: on. `false` brings back the Check button as the only way to check.
   */
  autoCheck?: boolean;
  /** Which run of a long canvas this lesson shows (`pickSet`): a play day asks for it by how the child did last time. */
  set?: 'easy' | 'normal' | 'stretch';
  /** A pilot canvas (passed the check, not promoted): the finished lesson asks the pilot student for a vote. */
  pilot?: { studentId: string | null };

  // Evaluation props (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<AgentCanvasMetrics>) => void;
}

interface AgentCanvasProps {
  data: AgentCanvasData;
  className?: string;
  runtimeEvalMode?: string;
  runtimePlanItemId?: string;
}

const PHASE_TYPE_CONFIG: Record<string, PhaseConfig> = {
  canvas: { label: 'Canvas', icon: '🛠️', accentColor: 'cyan' },
};

const useCanvasProgress = useWorkspaceProgressFor('agent-canvas');

/** How long a met goal must hold before it checks itself: the drop lands, and a goal passed through mid-drag does not count. */
export const AUTO_CHECK_MS = 900;

const AgentCanvasSurface: React.FC<AgentCanvasProps> = ({ data, className, runtimePlanItemId }) => {
  const { title, description, challenges = [], page, challengeType, gradeBand, instanceId, skillId, subskillId, objectiveId,
    exhibitId, onEvaluationSubmit, canvasId } = data;
  const workspace = useRef<TeachingWorkspace | null>(null);
  // The child's voice for a canvas that listens: the live lesson's (through the bridge) and the tester's stand-in.
  const lessonVoice = useMemo(voiceFeed, []);
  const voice = useMemo(() => mergeVoice(lessonVoice.source, pretendVoice.source), [lessonVoice]);
  const stableInstanceId = useRef(instanceId || `agent-canvas-${Date.now()}`);
  const resolvedInstanceId = instanceId || stableInstanceId.current;

  // What the page last reported. `goal` is null until it reports, so Check waits for a running canvas.
  const [goal, setGoal] = useState<boolean | null>(null);
  const [scene, setScene] = useState<unknown>(null);
  /** The page listens for the child's voice and the child may act (`CanvasFrame`). */
  const [hearing, setHearing] = useState(false);
  const [run, setRun] = useState(0);
  const [acts, setActs] = useState(0);
  const [pageError, setPageError] = useState<string | null>(null);
  const [tries, setTries] = useState<CanvasTry[]>([]);
  const [verdict, setVerdict] = useState<'correct' | 'incorrect' | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; status: 'correct' | 'incorrect' } | null>(null);
  /** Per problem, the wrong choice its canvas already showed to be wrong. Start over does not clear it. */
  const wrongTries = useRef(new Map<string, string>());
  const finish = useRef<(result: TeachingEvaluationResult) => void>(() => {});
  /** Load the page fresh: nothing it reported before holds. */
  /** The problem the child has missed a pick on: Pip may now say the child agent's line for it. */
  const [missedOn, setMissedOn] = useState<string | null>(null);
  /** The last spoken answer the tutor credited, for the page to act out (the kit's useSaid). Only the page of the problem
   *  it answered gets it: a credit moves on at once, and the next problem's page is not told the last one's sentence. */
  const [said, setSaid] = useState<{ n: number; text: string; itemId: string } | undefined>(undefined);
  /** True while Check commits: a credit then is the canvas's own, not words to act out. */
  const checking = useRef(false);
  const reload = () => { setRun(n => n + 1); setGoal(null); setScene(null); setPageError(null); setActs(0); sawUnmet.current = false; };
  const autoCheck = data.autoCheck ?? true;
  /** The page reported the goal unmet on this item: a met goal after it is the child's work, not where the page began. */
  const sawUnmet = useRef(false);

  const progress = useCanvasProgress<CanvasChallenge>({
    challenges, getChallengeId: (ch) => ch.id,
    instanceId: resolvedInstanceId, objectiveId, planItemId: runtimePlanItemId,
    workspace, assignment: agentCanvasBoss.assignment,
    // Try again keeps the child's work on the canvas (they change it). Opening an item never reloads its page: the
    // child may already have worked on it. A new item is a new frame by its key, or on a shared page its params posted.
    onItemOpened: (_index, retry) => { setVerdict(null); setFeedback(null); if (!retry) setTries([]); },
    onFinished: result => finish.current(result),
    // A spoken answer the tutor credited goes to the page, which may act it out ("the big dog runs").
    onSolved: (index, response) => {
      const itemId = challenges[index]?.id;
      if (!checking.current && itemId && response?.trim()) setSaid(s => ({ n: (s?.n ?? 0) + 1, text: response, itemId }));
    },
  });
  const { currentIndex, results: challengeResults, isComplete } = progress;
  const allChallengesComplete = isComplete || !!progress.practiceSummary;
  const session = challenges[currentIndex] ?? null;
  // The problem on screen: the session's problem, the same problem with a pulled help's params, or a simplify lever's
  // practice problem. Each is the lesson's one program with other params, so pulling a lever mounts it fresh.
  const levers = useAuthoredLevers(session, agentCanvasLevers, agentCanvasBoss.assignment, () => { reload(); setVerdict(null); setFeedback(null); });
  const current = levers.shown;
  // An explain item is said to the tutor: nothing on the canvas is checked.
  const explain = current?.teach ?? null;
  // A new item is a new page: nothing the last one reported holds.
  const shownId = useRef(current?.id);
  useEffect(() => {
    if (shownId.current === current?.id) return;
    shownId.current = current?.id;
    setGoal(null); setScene(null); setPageError(null); setActs(0); sawUnmet.current = false;
  }, [current?.id]);
  // Several problems on one program keep one page: the next problem's params are posted to it (`CanvasFrame` swap),
  // so DI's run of examples does not reload between items. The page is built once, with the first problem shown.
  const swapPage = acceptsParams(page) && !!current && !current.html;
  const baked = useRef<CanvasChallenge | null>(null);
  if (swapPage && !baked.current) baked.current = current;
  const pageFor = swapPage ? baked.current : current;
  const html = useMemo(() => (pageFor ? canvasPage(pageFor, page) : ''), [pageFor, page]);
  const solved = verdict === 'correct';
  const locked = !current || progress.canAttempt === false || allChallengesComplete || verdict !== null;

  const phaseResults = usePhaseResults({
    challenges, results: challengeResults, isComplete: allChallengesComplete,
    getChallengeType: () => challengeType, phaseConfig: PHASE_TYPE_CONFIG,
    getScore: (rs) => Math.round(rs.reduce((s, r) => s + (typeof r.score === 'number' ? r.score : r.correct ? 100 : 0), 0) / Math.max(rs.length, 1)),
  });
  const { submitResult, hasSubmitted, submittedResult, elapsedMs } = usePrimitiveEvaluation<AgentCanvasMetrics>({
    primitiveType: 'agent-canvas', instanceId: resolvedInstanceId, skillId, subskillId, objectiveId, exhibitId,
    // The canvas the child played: reports show its title, not "Agent Canvas".
    activity: { id: canvasId, title },
    onSubmit: onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  // The play note's record of the child's hands (`canvasHands.ts`): one watcher per problem on screen.
  const hands = useRef<HandsWatch | null>(null);
  const tellTry = useRef(progress.noteTry); tellTry.current = progress.noteTry;
  const sceneNow = useRef<unknown>(null);
  /** The first wrong letter or word of this problem. True when it is the first. */
  const wrongPart = (picked: string): boolean => {
    const seen = session ? letterHands.current.get(session.id) : undefined;
    if (!seen || seen.wrong || !current) return false;
    seen.wrong = { picked, helped: current.id !== session.id };
    seen.answeredAt ??= Date.now();
    return true;
  };
  const pickedWords = (picked: string) => { const a = partAsk(current?.params); return `picked ${picked} for ${a?.word ?? a?.letter}`; };
  /** A letter hunt's tap or a full word mat, judged by what was picked (`judgedByPick`). */
  const judgePick = (how: 'tap' | 'scene', id?: string) => {
    if (locked || !current || judgedByPick(current.params) !== how) return;
    const picked = partPicked(current.params, id, sceneNow.current);
    if (picked && wrongPart(picked)) hands.current?.said(pickedWords(picked));
  };
  // The same watch, problem by problem: what the child did first (`problemTries.ts`).
  const letterHands = useRef(new Map<string, LetterHands>());
  useEffect(() => {
    sceneNow.current = null;
    if (session && !letterHands.current.has(session.id)) letterHands.current.set(session.id, { shownAt: Date.now() });
  }, [session?.id]); // eslint-disable-line react-hooks/exhaustive-deps -- once per problem
  useEffect(() => {
    if (!current || !session) return;
    const watch = watchHands(current, (what, id, pressed) => {
      const picked = partPicked(current.params, id, sceneNow.current);
      if (picked) wrongPart(picked);
      const seen = letterHands.current.get(session.id);
      if (seen) { seen.miss ??= { what, helped: current.id !== session.id }; seen.answeredAt ??= Date.now(); }
      if (canvasId) reportHands({ kind: 'wrong', canvasId, problem: session.id, what: picked ? pickedWords(picked) : what });
      setMissedOn(session.id);
      const said = picked ?? what.replace(/^[^:]*: /, '');
      if (!wrongTries.current.has(current.id)) wrongTries.current.set(current.id, `the first choice on the canvas was wrong: ${said}`);
      // Check says its own verdict; a wrong hop or a wrong picture in the basket has no other way to reach the tutor.
      if (!pressed) tellTry.current?.(said);
    });
    hands.current = watch;
    return () => { watch.stop(); if (hands.current === watch) hands.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new problem or a lever's version of it, never a new object for the same one
  }, [current?.id, session?.id, canvasId, run]);
  const reported = useRef(new Set<string>());
  useEffect(() => {
    if (!canvasId) return;
    for (const r of challengeResults) {
      const c = challenges.find(x => x.id === r.challengeId);
      if (!c || !r.correct || reported.current.has(c.id)) continue;
      reported.current.add(c.id);
      reportHands({ kind: 'solved', canvasId, problem: c.id, needed: movesNeeded(c.proof), tells: tellsWrongPicks(c) });
    }
  }, [challengeResults, canvasId, challenges]);
  const gameOver = challenges.length > 0 && (allChallengesComplete || !!progress.sessionFinished);
  useEffect(() => {
    if (gameOver && canvasId) reportHands({ kind: 'over', canvasId, problems: challenges.length });
  }, [gameOver, canvasId, challenges.length]);

  const ready = goal !== null;

  const check = () => {
    if (!current || explain || locked || !ready) return;
    const correct = goal === true;
    setVerdict(correct ? 'correct' : 'incorrect');
    setFeedback({ text: correct ? 'Yes, that works.' : 'Not yet. Look at what the canvas shows, then change something.', status: correct ? 'correct' : 'incorrect' });
    const work = describeCanvasWork(correct ? scene : withoutAnswers(current, scene));
    const seen = session ? letterHands.current.get(session.id) : undefined;
    if (seen) seen.answeredAt ??= Date.now();
    // A problem built to test a named misconception: this Check is evidence for or against it.
    const named = session ? namedEvidence(current, { correct, scene, earlierTries: tries.length, helped: current.id !== session.id }) : null;
    if (named && current.missId) reportNamedEvidence(named, { missId: current.missId, source: `canvas:${canvasId ?? title}#${current.id}`, subskillId });
    setTries(t => [...t, { work, correct }]);
    checking.current = true;
    try { progress.commitCheck(work, correct, correct ? undefined : 'goal_unmet', wrongTries.current.get(current.id)); } finally { checking.current = false; }
    // The workspace plays the credit sound itself (`useTeachingWorkspace`); a miss is the host's.
    if (!correct) { SoundManager.playIncorrect(); hands.current?.missed(); }
  };

  // Auto-check: the goal met after it was unmet, held for a moment with no new hand action, checks itself.
  if (goal === false) sawUnmet.current = true;
  const checkNow = useRef(check); checkNow.current = check;
  useEffect(() => {
    if (!autoCheck || goal !== true || !sawUnmet.current || locked || explain || pageError) return;
    const t = setTimeout(() => checkNow.current(), AUTO_CHECK_MS);
    return () => clearTimeout(t);
  }, [autoCheck, goal, acts, locked, explain, pageError]);

  const onAct = (act: CanvasAct) => {
    if (locked) return;
    setActs(n => n + 1);
    if (canvasId) reportHands({ kind: 'move', canvasId });
    hands.current?.act(act);
    const seen = session ? letterHands.current.get(session.id) : undefined;
    if (seen) { seen.touched = true; seen.moves = (seen.moves ?? 0) + 1; }
    judgePick('tap', act.id ?? undefined);
    setFeedback(null);
    SoundManager.playById(act.type === 'drop' ? 'snap' : 'tap');
  };

  finish.current = (result) => {
    if (hasSubmitted || progress.recordsEvaluation === false) return;
    const total = challenges.length;
    const partTries = problemTries(canvasId, challenges, letterHands.current, result.teachingAttempts ?? []), tallies = letterTallies(lettersOf(partTries), result.teachingAttempts ?? []);
    const metrics: AgentCanvasMetrics = {
      type: 'agent-canvas', challengeType, totalChallenges: total, correctCount: result.solvedCount, attemptsCount: result.attemptsCount,
      firstTryCount: result.firstTryCount, hintsViewed: 0, overallAccuracy: result.accuracy,
      averageAttemptsPerChallenge: total ? Math.round((result.attemptsCount / total) * 10) / 10 : 0,
      ...(data.set ? { set: data.set } : {}),
      ...(partTries.length ? { partTries } : {}), ...(tallies.length ? { componentTallies: tallies } : {}),
      // Each problem's own difficulty, for per-problem analysis; the set's score is never stamped on its parts.
      ...(challenges.some(c => c.difficulty) ? { problemDifficulty: challenges.map(c => ({ challengeId: c.id, ...(c.difficulty ? { band: c.difficulty.band, score: c.difficulty.score } : {}), ...(c.teach ? { explain: true } : {}) })) } : {}),
    };
    submitResult(result.passed, result.accuracy, metrics,
      { challengeResults: result.outcomes, learningResponses: result.learningResponses,
        teachingAttempts: result.teachingAttempts, assistanceProvenance: result.assistanceProvenance },
      undefined, result.diagnosisEvidence);
  };

  useLayoutEffect(() => {
    if (!current || allChallengesComplete) return;
    const published = levers.publish(canvasScene(current, { scene, tries, solved, preschool: isPreschoolBand(gradeBand),
      // Only on the problem as it was set: a pulled help or an easier one has its own words.
      ...(current.id === session?.id ? { afterAMiss: cardLine(canvasId, current.id), missed: missedOn === current.id } : {}) }));
    workspace.current = current.teach || current.spoken?.open ? published : { ...published, whenRight: current.goal };
  });

  const localScore = useMemo(() => phaseResults.length ? Math.round(phaseResults.reduce((s, p) => s + p.score, 0) / phaseResults.length) : 0, [phaseResults]);

  if (!challenges.length) {
    return <LuminaCard className={className}><LuminaCardContent className="p-6 text-slate-400">No canvas yet.</LuminaCardContent></LuminaCard>;
  }

  return (
    <LuminaCard className={cn(isPreschoolBand(gradeBand) && 'mx-auto max-w-5xl', className)}>
      <LuminaCardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <LuminaCardTitle>{title}</LuminaCardTitle>
          <div className="flex items-center gap-2">
            {gradeBand && <LuminaBadge accent="cyan">{gradeBand}</LuminaBadge>}
            {challenges.length > 1 && <LuminaChallengeCounter current={Math.min(currentIndex + 1, challenges.length)} total={challenges.length} variant={isPreschoolBand(gradeBand) ? 'bars' : 'text'} />}
          </div>
        </div>
        {description && <LuminaCardDescription>{description}</LuminaCardDescription>}
      </LuminaCardHeader>

      <LuminaCardContent className="space-y-4">
        {allChallengesComplete && phaseResults.length > 0 && (
          <PhaseSummaryPanel phases={phaseResults} overallScore={practiceScore(progress.practiceSummary) ?? (submittedResult?.score ?? localScore)}
            durationMs={elapsedMs} heading="Canvas complete!" celebrationMessage="You made it work." className="mb-2" />
        )}
        {allChallengesComplete && data.pilot && data.canvasId && (
          <CanvasPilotVote canvasId={data.canvasId} studentId={data.pilot.studentId} objective={objectiveId}
            outcome={{ score: submittedResult?.score ?? localScore, passed: submittedResult?.success, elapsedMs, problems: challenges.length,
              results: challengeResults.map(r => ({ id: r.challengeId, correct: r.correct, attempts: r.attempts })) }} />
        )}

        {!allChallengesComplete && current && (
          <LuminaPrompt accent="cyan"><div className="text-base" data-canvas-prompt="">{current.ask}</div></LuminaPrompt>
        )}

        <LessonVoiceBridge feed={lessonVoice} hearing={hearing}
          scope={current ? { sessionEpoch: 'canvas-voice', instanceId: resolvedInstanceId, itemId: current.id } : undefined} />
        <PipDock />
        <PipWorkspace className="space-y-3">
          {current && !allChallengesComplete && (
            <>
              <CanvasFrame key={swapPage ? 'one-page' : current.id} html={html} title={current.title} run={run} locked={locked} roomy
                swap={swapPage && baked.current ? { id: current.id, params: current.params ?? {}, bakedId: baked.current.id } : undefined}
                onGoal={met => { setGoal(met); hands.current?.goal(met); }} onScene={facts => { sceneNow.current = facts; setScene(facts); hands.current?.scene(facts); judgePick('scene'); }} onAct={onAct} voice={voice} onHearing={setHearing}
                onSay={word => { if (!locked) progress.requestHear?.(canvasHearRequest(word)); }}
                onSayLetter={request => { if (!locked) progress.requestHear?.(canvasHearLetterRequest(request)); }}
                onSayPart={line => { if (!locked) progress.requestHear?.(canvasHearPartRequest(line), line); }}
                onWrongTry={what => { if (!locked) hands.current?.said(what); if (!locked && !wrongTries.current.has(current.id)) wrongTries.current.set(current.id, `the first choice on the canvas was wrong: ${what}`); }} onError={setPageError} said={said?.itemId === current.id ? said : undefined} />
              {pageError && <p className="text-sm text-rose-300">The canvas reported an error. Press Start over.</p>}
              {/* An explain item: the character and its wrong idea sit under the canvas the child talks about. */}
              {explain && (
                <div className="flex items-start gap-3" data-pip-object="character">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-amber-300/60 bg-amber-400/20 text-2xl" aria-hidden="true"><LuminaIcon text="🙋" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold uppercase tracking-wide text-amber-200">{explain.character}</div>
                    <div className="mt-1 rounded-2xl rounded-tl-sm border border-amber-300/30 bg-amber-400/10 px-4 py-3 text-base text-slate-100">“{explain.holds}”</div>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <LuminaButton tone="ghost" onClick={() => { if (!locked) { reload(); setFeedback(null); } }} disabled={locked || (!acts && !pageError)}>Start over</LuminaButton>
                {explain
                  ? <span className="text-sm text-slate-400" data-canvas-say="">🎤 Say your answer out loud.</span>
                  // Auto-check: the canvas moves on by itself. A preschooler gets no Check (tapped too early, it marks them wrong);
                  // for older children it stays as a quiet button.
                  : autoCheck && isPreschoolBand(gradeBand) ? null : autoCheck
                    ? <LuminaButton tone="ghost" data-canvas-auto-check="" onClick={check} disabled={locked || !ready}>Check</LuminaButton>
                    : <LuminaActionButton action="check" onClick={check} disabled={locked || !ready}>Check</LuminaActionButton>}
              </div>
            </>
          )}
          {feedback && <LuminaFeedbackCard status={feedback.status}><p>{feedback.text}</p></LuminaFeedbackCard>}
        </PipWorkspace>
      </LuminaCardContent>
    </LuminaCard>
  );
};

const AgentCanvas = withWorkspaceOnly<AgentCanvasProps>('agent-canvas', AgentCanvasSurface, props => props.data.title);

/** Agent Canvas runs only on the teaching workspace: Check commits, and the runtime moves to the next item. */
export default AgentCanvas;
