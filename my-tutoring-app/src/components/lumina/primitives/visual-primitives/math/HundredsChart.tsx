'use client';

import React, { useState, useCallback, useMemo, useRef, useEffect, useLayoutEffect } from 'react';
import {
  LuminaCard,
  LuminaCardContent,
  LuminaCardHeader,
  LuminaCardTitle,
  LuminaCardDescription,
  LuminaChallengeCounter,
  LuminaPrompt,
  LuminaAnswerChoice,
  LuminaFeedbackCard,
  LuminaActionButton,
  type AnswerChoiceState,
} from '../../../ui';
import {
  usePrimitiveEvaluation,
  type PrimitiveEvaluationResult,
} from '../../../evaluation';
import type { HundredsChartMetrics } from '../../../evaluation/types';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { useWorkspaceProgressFor } from '../../../components/live-activity/runtime/useWorkspaceProgress';
import { leverScene } from '../../../components/live-activity/bossLevers';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import { hundredsChartBoss } from './hundredsChart.boss';
import {
  answerChoice, describeHundredsChartCheck, hundredsChartMatches, hundredsChartMiss, hundredsChartScene, pipTry,
  type PipSlip,
} from './hundredsChartWorkspace';
import {
  DOTS_LEVER, HUNDREDS_LEVERS, MODEL_LEVER, PRACTICE_NOTE, TALLY_LEVER, hopDots, modelChart, rowTally, startsShown,
  type ChartModel,
} from './hundredsChartLevers';
import { usePhaseResults, type PhaseConfig, practiceScore } from '../../../hooks/usePhaseResults';
import PhaseSummaryPanel from '../../../components/PhaseSummaryPanel';
import { SoundManager } from '../../../utils/SoundManager';

// ============================================================================
// Data Types (Single Source of Truth)
// ============================================================================

export interface HundredsChartChallenge {
  id: string;
  type: 'highlight_sequence' | 'complete_sequence' | 'identify_pattern' | 'find_skip_value';
  instruction: string;
  skipValue: number;
  startNumber: number;
  /** Pre-highlighted cells for complete_sequence / find_skip_value */
  givenCells: number[];
  /** All correct cells for highlight_sequence / complete_sequence */
  correctCells: number[];
  /** For identify_pattern: the correct description */
  correctAnswer: string;
  /** Multiple choice options for identify_pattern / find_skip_value */
  options: string[];
  hint: string;
  /** Within-mode support tier (set by the generator when config.difficulty is
   *  present). Drives the tutor's reveal depth so it doesn't leak what a hard
   *  tier withheld on screen. */
  supportTier?: 'easy' | 'medium' | 'hard';
  /** The item-space count this challenge came from (calibration only; never rendered or sent to the tutor). */
  itemSpace?: { space: string; structure: string; beta: number };
  /** Cell modes only: Pip's wrong try, tapped on the chart when the item opens; the child checks and fixes it. Set by
   *  the generator (`stampPipTries`); a try that is not wrong by the chart's own check is dropped (`pipTry`). */
  pipCells?: number[];
  /** The known slip in Pip's try (`PipSlip`), told to the tutor as a kind, never as a number. */
  pipSlip?: PipSlip;
}

export interface HundredsChartData {
  title: string;
  description?: string;
  challenges: HundredsChartChallenge[];
  gridMax?: number; // default 100
  gradeBand?: '1' | '2' | '3' | '4';

  // Evaluation props
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<HundredsChartMetrics>) => void;
}

// ============================================================================
// Constants
// ============================================================================

const CHALLENGE_TYPE_CONFIG: Record<string, PhaseConfig> = {
  highlight_sequence:  { label: 'Highlight', icon: '🔦', accentColor: 'purple' },
  complete_sequence:   { label: 'Complete',  icon: '✨',        accentColor: 'blue' },
  identify_pattern:    { label: 'Identify',  icon: '🔍', accentColor: 'emerald' },
  find_skip_value:     { label: 'Find Skip', icon: '🧮', accentColor: 'amber' },
};

const CELL_COLORS = [
  'bg-purple-500/60',
  'bg-blue-500/60',
  'bg-emerald-500/60',
  'bg-amber-500/60',
  'bg-rose-500/60',
  'bg-cyan-500/60',
];

const RETRY_PENALTY = 0.15;

// ============================================================================
// Props
// ============================================================================

interface HundredsChartProps {
  data: HundredsChartData;
  className?: string;
  runtimePlanItemId?: string;
  /** The RESOLVED plan mode, kept exactly as mounted. */
  runtimeEvalMode?: string;
}

const useHundredsChartProgress = useWorkspaceProgressFor('hundreds-chart');

// ============================================================================
// Component
// ============================================================================

function HundredsChartSurface({ data, className, runtimePlanItemId }: HundredsChartProps) {
  const {
    title,
    description,
    challenges = [],
    gridMax = 100,
    instanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    onEvaluationSubmit,
  } = data;

  const workspace = useRef<TeachingWorkspace | null>(null);
  const stableInstanceIdRef = useRef(instanceId || `hundreds-chart-${Date.now()}`);
  const resolvedInstanceId = instanceId || stableInstanceIdRef.current;
  /** Bound after the state it clears is declared; the progress hook calls it only after render. */
  const reopen = useRef<(retry: boolean, index: number) => void>(() => {});
  /** Bound below; a spoken answer the observer credited (`onSolved`). */
  const solvedAloud = useRef<(index: number) => void>(() => {});
  /** Bound below; an answer the observer credited on the simplify lever's practice item. */
  const practiceAloud = useRef<(source: 'speech' | 'gesture') => void>(() => {});
  /** The challenge a correct Check already recorded, so its `onSolved` records nothing twice. */
  const checkedCorrect = useRef<string | null>(null);

  // -------------------------------------------------------------------------
  // Challenge progress: the teaching workspace owns it
  // -------------------------------------------------------------------------
  const progress = useHundredsChartProgress({
    challenges,
    getChallengeId: (ch) => ch.id,
    instanceId: resolvedInstanceId, objectiveId, planItemId: runtimePlanItemId,
    workspace, assignment: hundredsChartBoss.assignment,
    onItemOpened: (index, retry) => reopen.current(retry, index),
    onSolved: index => solvedAloud.current(index),
    onPracticeSolved: (_id, source) => practiceAloud.current(source),
  });
  const {
    currentIndex: currentChallengeIndex,
    currentAttempts,
    results: challengeResults,
    isComplete: allChallengesComplete,
    recordResult,
  } = progress;
  const canAttempt = progress.canAttempt !== false;

  const phaseResults = usePhaseResults({
    challenges,
    results: challengeResults,
    isComplete: allChallengesComplete,
    getChallengeType: (ch) => ch.type,
    phaseConfig: CHALLENGE_TYPE_CONFIG,
  });

  // In-item levers (`hundredsChartLevers.ts`), keyed by the session item they were pulled on, and the easier
  // practice chart a simplify lever puts in place of the session item until the observer returns to it.
  const [leverState, setLeverState] = useState<{ item: string; pulled: string[] }>({ item: '', pulled: [] });
  const [practice, setPractice] = useState<HundredsChartChallenge | null>(null);
  const sessionChallenge = challenges[currentChallengeIndex] ?? null;
  const currentChallenge = practice ?? sessionChallenge;
  const pulledLevers = sessionChallenge && leverState.item === sessionChallenge.id ? leverState.pulled : [];

  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------
  // An item with Pip's try opens with Pip's numbers tapped (`pipTry`); every other item opens blank.
  const [selectedCells, setSelectedCells] = useState<Set<number>>(() => new Set(pipTry(challenges[currentChallengeIndex], gridMax) ?? []));
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState<'success' | 'error' | 'info' | ''>('');
  const [currentRetries, setCurrentRetries] = useState(0);

  // Drag-to-paint state
  const isDraggingRef = useRef(false);
  const dragModeRef = useRef<'select' | 'deselect'>('select');
  const gridRef = useRef<HTMLDivElement>(null);

  // A chart as it opens: blank, or with Pip's try on it. A practice chart is never Pip's.
  const openWith = (shown: HundredsChartChallenge | null | undefined) => {
    setSelectedCells(new Set(pipTry(shown, gridMax) ?? []));
    setSelectedOption(null);
    setFeedback('');
    setFeedbackType('');
  };
  // A fresh challenge starts as it opens; Try again puts the item back as it opened (Pip's try, if it has one).
  reopen.current = (retry, index) => {
    if (!retry) setPractice(null);
    openWith(retry ? (practice ?? challenges[index]) : challenges[index]);
    if (!retry) setCurrentRetries(0);
  };

  // -------------------------------------------------------------------------
  // Evaluation Hook
  // -------------------------------------------------------------------------
  const {
    submitResult: submitEvaluation,
    hasSubmitted: hasSubmittedEvaluation,
    submittedResult,
    elapsedMs,
  } = usePrimitiveEvaluation<HundredsChartMetrics>({
    primitiveType: 'hundreds-chart',
    instanceId: resolvedInstanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    onSubmit: onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  // -------------------------------------------------------------------------
  // Grid
  // -------------------------------------------------------------------------
  const cols = 10;
  const gridNumbers = useMemo(() => {
    return Array.from({ length: gridMax }, (_, i) => i + 1);
  }, [gridMax]);

  // Which cells are pre-highlighted (given in challenge)
  const givenSet = useMemo(() => {
    if (!currentChallenge) return new Set<number>();
    return new Set(currentChallenge.givenCells ?? []);
  }, [currentChallenge]);

  // Pip's numbers, drawn orange while they are still tapped.
  const pipSet = useMemo(() => new Set(pipTry(currentChallenge, gridMax) ?? []), [currentChallenge, gridMax]);

  const isInteractive = currentChallenge?.type === 'highlight_sequence' ||
                        currentChallenge?.type === 'complete_sequence';

  const currentSolved = challengeResults.some(r => r.challengeId === currentChallenge?.id && r.correct);
  /** Learner input is closed while a checked answer waits for Try again, and once the challenge is solved. */
  const learnerBlocked = () => !canAttempt || currentSolved || allChallengesComplete;

  // -------------------------------------------------------------------------
  // Drag-to-paint handlers
  // -------------------------------------------------------------------------
  const applyCellAction = useCallback((num: number) => {
    if (givenSet.has(num)) return;
    SoundManager.tick();
    setSelectedCells(prev => {
      const next = new Set(prev);
      if (dragModeRef.current === 'select') {
        next.add(num);
      } else {
        next.delete(num);
      }
      return next;
    });
    setFeedback('');
    setFeedbackType('');
  }, [givenSet]);

  const getCellNumFromElement = useCallback((el: Element | null): number | null => {
    if (!el) return null;
    const attr = el.getAttribute('data-cell');
    return attr ? parseInt(attr, 10) : null;
  }, []);

  const handlePointerDown = (num: number) => {
    if (learnerBlocked() || !isInteractive) return;
    if (givenSet.has(num)) return;

    isDraggingRef.current = true;
    // If cell is already selected, drag mode = deselect; otherwise select
    dragModeRef.current = selectedCells.has(num) ? 'deselect' : 'select';
    applyCellAction(num);
  };

  const handlePointerEnter = (num: number) => {
    if (!isDraggingRef.current || !isInteractive || learnerBlocked()) return;
    applyCellAction(num);
  };

  /** A keyboard (or assistive) activation arrives as a click with no pointer press behind it: one toggle. */
  const handleKeyActivate = (num: number) => {
    if (learnerBlocked() || !isInteractive || givenSet.has(num)) return;
    dragModeRef.current = selectedCells.has(num) ? 'deselect' : 'select';
    applyCellAction(num);
  };

  // Global mouseup / touchend to stop drag
  useEffect(() => {
    const stopDrag = () => { isDraggingRef.current = false; };
    window.addEventListener('mouseup', stopDrag);
    window.addEventListener('touchend', stopDrag);
    return () => {
      window.removeEventListener('mouseup', stopDrag);
      window.removeEventListener('touchend', stopDrag);
    };
  }, []);

  // Touch drag: touchmove doesn't fire on new elements, so use elementFromPoint
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDraggingRef.current || !isInteractive || learnerBlocked()) return;
    e.preventDefault(); // prevent scroll while painting
    const touch = e.touches[0];
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const num = getCellNumFromElement(el);
    if (num !== null) applyCellAction(num);
  };

  // -------------------------------------------------------------------------
  // Other handlers
  // -------------------------------------------------------------------------
  const handleOptionSelect = (option: string) => {
    if (learnerBlocked() || !currentChallenge) return;
    SoundManager.select();
    setSelectedOption(option);
    setFeedback('');
    setFeedbackType('');
  };

  const handleCheck = () => {
    if (!currentChallenge || learnerBlocked()) return;
    const view = { cells: selectedCells, option: selectedOption };
    const isCorrect = hundredsChartMatches(currentChallenge, view);


    if (isCorrect && practice) {
      // An easier practice chart is ungraded: its success records nothing for the session.
      SoundManager.playCorrect();
      setFeedback('Correct!');
      setFeedbackType('success');
    } else if (isCorrect) {
      SoundManager.playCorrect();
      setFeedback('Correct!');
      setFeedbackType('success');

      const score = Math.max(0, 100 - currentRetries * RETRY_PENALTY * 100);
      checkedCorrect.current = currentChallenge.id;
      recordResult({
        challengeId: currentChallenge.id,
        correct: true,
        attempts: currentAttempts + 1,
        score,
      });
    } else {
      SoundManager.playIncorrect();
      if (!practice) setCurrentRetries(r => r + 1);
      setFeedback(currentChallenge.hint || 'Not quite. Try again!');
      setFeedbackType('error');
    }
    progress.commitCheck(describeHundredsChartCheck(currentChallenge, view), isCorrect, hundredsChartMiss(currentChallenge, view));
  };

  // A spoken description or skip value the observer credited (`onSolved` fires once per challenge, for a Check too):
  // the result a correct Check records, and the credited choice shown as chosen. The shared lifecycle plays the sound.
  solvedAloud.current = (index) => {
    const solved = challenges[index];
    const key = solved ? answerChoice(solved) : null;
    if (!solved || key === null || checkedCorrect.current === solved.id) return;
    recordResult({ challengeId: solved.id, correct: true, attempts: currentAttempts + 1,
      score: Math.max(0, 100 - currentRetries * RETRY_PENALTY * 100) });
    setSelectedOption(key);
    setFeedback('Correct!');
    setFeedbackType('success');
  };

  // A spoken answer credited on the practice item: shown there as on a session item, recorded nowhere. The full item
  // comes back blank when the practice closes. A tap shows its own credit in the check.
  practiceAloud.current = (source) => {
    const key = practice ? answerChoice(practice) : null;
    if (source !== 'speech' || !practice || key === null) return;
    setSelectedOption(key);
    setFeedback('Correct!');
    setFeedbackType('success');
  };

  // -------------------------------------------------------------------------
  // Completion: the runtime advances; once every challenge is solved, submit once
  // -------------------------------------------------------------------------
  const hasAutoSubmittedRef = useRef(false);
  useEffect(() => {
    if (!allChallengesComplete || hasSubmittedEvaluation || hasAutoSubmittedRef.current) return;
    // The live host has no evaluation provider; a workspace family submits only under one.
    if (progress.recordsEvaluation === false) return;
    hasAutoSubmittedRef.current = true;
    const totalCorrect = challengeResults.filter(r => r.correct).length;
    const overallScore = Math.round(
      challengeResults.reduce((sum, r) => sum + (r.score ?? 0), 0) / Math.max(challengeResults.length, 1)
    );
    const metrics: HundredsChartMetrics = {
      type: 'hundreds-chart',
      totalChallenges: challenges.length,
      correctCount: totalCorrect,
      accuracy: totalCorrect / Math.max(challenges.length, 1),
      averageAttempts: challengeResults.reduce((s, r) => s + r.attempts, 0) / Math.max(challengeResults.length, 1),
    };
    submitEvaluation(overallScore >= 70, overallScore, metrics, { challengeResults });
  }, [allChallengesComplete, hasSubmittedEvaluation, progress.recordsEvaluation, challengeResults, challenges.length, submitEvaluation]);

  // -------------------------------------------------------------------------
  // Derived
  // -------------------------------------------------------------------------
  const isMultipleChoice = currentChallenge?.type === 'identify_pattern' ||
                           currentChallenge?.type === 'find_skip_value';

  const canCheck = isInteractive
    ? selectedCells.size > 0
    : isMultipleChoice
      ? selectedOption !== null
      : false;

  // The session item's levers (`HUNDREDS_LEVERS`); easy starts with the hop dots shown, which is not a pull. A help
  // picture is drawn on the session item only while it is pulled, never on a practice chart.
  const leverSession = { challenges, gridMax };
  const tapped = Array.from(selectedCells).sort((a, b) => a - b);
  const leverCtx = { tapped, session: leverSession };
  const shownLevers = sessionChallenge
    ? [...startsShown(sessionChallenge).filter(id => !pulledLevers.includes(id)), ...pulledLevers] : pulledLevers;
  const itemLevers = sessionChallenge ? HUNDREDS_LEVERS.declare(sessionChallenge, leverCtx, shownLevers) : [];
  const helpOn = (id: string) => !practice && itemLevers.some(l => l.id === id && l.pulled);
  const dotCells = sessionChallenge && helpOn(DOTS_LEVER) ? hopDots(sessionChallenge, tapped) : null;
  const dotSet = new Set(dotCells ?? []);
  const tally = sessionChallenge && helpOn(TALLY_LEVER) ? rowTally(sessionChallenge, tapped, gridMax) : null;
  const shownModel: ChartModel | null = sessionChallenge && helpOn(MODEL_LEVER) ? modelChart(sessionChallenge, leverSession) : null;

  // What the tutor and the observer are shown, republished every render: the challenge, and on a choice mode the
  // choice tapped so far.
  useLayoutEffect(() => {
    if (!currentChallenge || !sessionChallenge) return;
    const scene = hundredsChartScene(currentChallenge, { gridMax, option: selectedOption });
    const levers = practice ? [] : itemLevers;
    const onScreen = practice ? '' : HUNDREDS_LEVERS.onScreen(sessionChallenge, leverCtx, levers.filter(l => l.pulled).map(l => l.id));
    const published = leverScene(scene, { support: practice ? '' : HUNDREDS_LEVERS.support(sessionChallenge, leverCtx), onScreen });
    workspace.current = {
      ...published,
      facts: { ...published.facts, ...(practice ? { practice: PRACTICE_NOTE } : {}) },
      levers,
      pullLever: (id: string) => {
        const lever = levers.find(l => l.id === id);
        if (practice || !lever) return `No lever ${id} on this item.`;
        if (lever.pulled) return `${id} is already on screen.`;
        const next = { item: sessionChallenge.id, pulled: [...pulledLevers, id] };
        if (lever.kind === 'simplify') {
          const easier = HUNDREDS_LEVERS.simpler(sessionChallenge, leverCtx, id);
          if (!easier) return 'This item is already the plainest of its kind.';
          setLeverState(next); setPractice(easier); openWith(easier);
          return { practice: hundredsChartBoss.assignment(easier) };
        }
        setLeverState(next);
        return true as const;
      },
      // Back to the full item, blank: the practice chart is not the learner's work on it.
      endPractice: () => { setPractice(null); openWith(sessionChallenge); },
    };
  });

  // Overall score for summary panel
  const localOverallScore = useMemo(() => {
    if (challengeResults.length === 0) return 0;
    return Math.round(
      challengeResults.reduce((s, r) => s + (r.score ?? 0), 0) / challengeResults.length
    );
  }, [challengeResults]);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <LuminaCard className={className}>
      <LuminaCardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <LuminaCardTitle className="text-lg">{title}</LuminaCardTitle>
            {description && (
              <LuminaCardDescription className="text-sm mt-1">{description}</LuminaCardDescription>
            )}
          </div>
          {challenges.length > 0 && (
            <LuminaChallengeCounter
              current={Math.min(currentChallengeIndex + 1, challenges.length)}
              total={challenges.length}
            />
          )}
        </div>
      </LuminaCardHeader>

      <LuminaCardContent className="space-y-4">
        {/* Completion summary */}
        {allChallengesComplete && phaseResults.length > 0 && (
          <PhaseSummaryPanel
            phases={phaseResults}
            overallScore={practiceScore(progress.practiceSummary) ?? (submittedResult?.score ?? localOverallScore)}
            durationMs={elapsedMs}
            heading="Challenge Complete!"
            celebrationMessage="You mastered the hundreds chart patterns!"
            className="mb-6"
          />
        )}

        {practice && <div className="text-center text-xs text-amber-300" data-practice>Practice chart</div>}

        {/* Challenge instruction */}
        {currentChallenge && !allChallengesComplete && (
          <LuminaPrompt>
            <p className="text-sm font-medium">{currentChallenge.instruction}</p>
            {isInteractive && (
              <p className="text-slate-400 text-xs mt-1">
                {pipSet.size
                  ? "Pip's numbers are orange. Tap a number to take it off or to add it."
                  : 'Click or drag across cells to select them'}
              </p>
            )}
          </LuminaPrompt>
        )}

        {/* Pip comes from the workspace runner (`pip/WorkspacePip.tsx`): the dock above, and the chart with its choices
            as one region, so no connector crosses a choice. */}
        {!allChallengesComplete && <PipDock />}

        <PipWorkspace className="space-y-4">
        {/* Hundreds Chart Grid — bespoke drag-to-paint interaction surface */}
        <div className="flex flex-wrap items-start justify-center gap-4">
          <div data-pip-object="chart" className="flex items-start gap-1">
          <div
            ref={gridRef}
            className="grid gap-[2px] w-fit select-none"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
            onTouchMove={handleTouchMove}
          >
            {gridNumbers.map(num => {
              const isGiven = givenSet.has(num);
              const isSelected = selectedCells.has(num);
              const isHighlighted = isGiven || isSelected;

              // Determine color based on context
              let cellBg = 'bg-white/5 hover:bg-white/15';
              if (isGiven) {
                cellBg = `${CELL_COLORS[0]} ring-1 ring-purple-400/40`;
              } else if (isSelected && pipSet.has(num)) {
                cellBg = 'bg-orange-500/70 ring-1 ring-orange-300/60';
              } else if (isSelected) {
                cellBg = `${CELL_COLORS[1]} ring-1 ring-blue-400/40`;
              }

              // Non-clickable states
              const clickable = !allChallengesComplete && !currentSolved && canAttempt && isInteractive && !isGiven;

              return (
                <button
                  key={num}
                  type="button"
                  data-cell={num}
                  data-pip-object={`cell-${num}`}
                  data-pip-try={isSelected && pipSet.has(num) ? '' : undefined}
                  onMouseDown={(e) => {
                    e.preventDefault(); // prevent text selection
                    if (clickable) handlePointerDown(num);
                  }}
                  onMouseEnter={() => {
                    if (clickable) handlePointerEnter(num);
                  }}
                  onTouchStart={() => {
                    if (clickable) handlePointerDown(num);
                  }}
                  onClick={(e) => {
                    // A pointer press already toggled on mousedown/touchstart; only a click with no press
                    // behind it (keyboard, assistive tech) toggles here.
                    if (e.detail === 0 && clickable) handleKeyActivate(num);
                  }}
                  disabled={!clickable && !isGiven}
                  className={`
                    relative w-9 h-9 sm:w-10 sm:h-10 rounded text-xs sm:text-sm font-medium
                    transition-colors duration-75 border border-white/5
                    ${cellBg}
                    ${isHighlighted ? 'text-white font-bold' : 'text-slate-300'}
                    ${clickable ? 'cursor-pointer' : 'cursor-default'}
                    ${!clickable && !isHighlighted ? 'opacity-70' : ''}
                  `}
                >
                  {num}
                  {dotSet.has(num) && (
                    // The help lever `hop_dots`: a cell passed over between two highlighted or tapped numbers.
                    <span data-lever="hop-dot" aria-hidden
                      className="pointer-events-none absolute bottom-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-amber-300" />
                  )}
                </button>
              );
            })}
          </div>
          {tally && (
            // The help lever `row_tally`: a dot per highlighted or tapped number in each row, the learner's own work.
            <div className="grid gap-[2px]" data-lever="row-tally" aria-hidden>
              {tally.map((count, row) => (
                <div key={row} data-tally-row={row} className="flex h-9 sm:h-10 w-16 flex-wrap content-center items-center gap-0.5 pl-1">
                  {Array.from({ length: count }, (_, i) => <span key={i} data-tally-dot className="h-1.5 w-1.5 rounded-full bg-amber-300" />)}
                </div>
              ))}
            </div>
          )}
          </div>
          {shownModel && <ModelChart model={shownModel} />}
        </div>

        {/* Multiple choice options */}
        {isMultipleChoice && currentChallenge && !allChallengesComplete && (
          <div className="flex flex-wrap gap-2 justify-center">
            {currentChallenge.options.map((opt) => {
              let state: AnswerChoiceState;
              if (currentSolved) {
                state = selectedOption === opt ? 'correct' : 'dimmed';
              } else {
                state = selectedOption === opt ? 'selected' : 'idle';
              }
              return (
                <LuminaAnswerChoice
                  key={opt}
                  data-pip-object={`option-${opt}`}
                  state={state}
                  onClick={() => handleOptionSelect(opt)}
                  disabled={currentSolved || !canAttempt}
                  className="w-auto p-3 text-center"
                >
                  {opt}
                </LuminaAnswerChoice>
              );
            })}
          </div>
        )}
        </PipWorkspace>

        {/* Feedback */}
        {feedback && (
          <LuminaFeedbackCard status={feedbackType === 'success' ? 'correct' : 'incorrect'}>
            {feedback}
          </LuminaFeedbackCard>
        )}

        {/* The chart's own Check; the runtime advances. */}
        {!allChallengesComplete && currentChallenge && !currentSolved && (
          <div className="flex justify-center gap-3">
            <LuminaActionButton
              action="check"
              onClick={handleCheck}
              disabled={!canCheck || !canAttempt}
            />
          </div>
        )}
      </LuminaCardContent>
    </LuminaCard>
  );
}

/** The help lever `model_chart`: another count on a small 1-30 chart, its description under it; never the item's. */
function ModelChart({ model }: { model: ChartModel }) {
  const on = new Set(model.cells);
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-slate-900/40 p-2" data-lever="model-chart">
      <div className="text-[10px] text-slate-400">Another chart:</div>
      <div className="grid gap-[1px]" style={{ gridTemplateColumns: 'repeat(10, minmax(0, 1fr))' }}>
        {Array.from({ length: 30 }, (_, i) => i + 1).map(n => (
          <div key={n} data-model-cell={n} data-on={on.has(n) || undefined}
            className={`flex h-5 w-5 items-center justify-center rounded-sm text-[8px] ${on.has(n) ? 'bg-emerald-500/60 text-white' : 'bg-white/5 text-slate-500'}`}>
            {n}
          </div>
        ))}
      </div>
      <div className="max-w-[13rem] text-center text-xs text-slate-200" data-model-caption>{model.caption}</div>
    </div>
  );
}

// The teaching workspace is the only path: an unbound mount shows the "needs the tutor" card.
const HundredsChart = withWorkspaceOnly<HundredsChartProps>('hundreds-chart', HundredsChartSurface, props => props.data.title);

export default HundredsChart;
