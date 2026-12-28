'use client';
/**
 * The comparison panel, as the tutor teaches it (the shared workspace; DESIGN_PRINCIPLES.md: the tutor runs the session,
 * the app does the wiring). Both things are on the board as pictures; each item is one check, answered by a tap the
 * activity judges in code (`comparisonPanelWorkspace.ts`). The tutor decides what Pip says and when to move on: this
 * surface sends no line and never advances by itself.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { LuminaAnswerChoice } from '../ui';
import { SoundManager } from '../utils/SoundManager';
import { drawnThingsNamed } from '../things/things';
import { drawPicture } from '../service/lessonApi';
import { isPreReaderGrade } from '../utils/kindergartenMode';
import { usePrimitiveEvaluation, type ComparisonPanelMetrics } from '../evaluation';
import type { ComparisonData } from '../types';
import type { TeachingWorkspace } from '../components/live-activity/runtime/useTeachingWorkspace';
import type { TeachingEvaluationResult } from '../components/live-activity/runtime/useWorkspaceRunner';
import { useWorkspaceProgressFor } from '../components/live-activity/runtime/useWorkspaceProgress';
import { withWorkspaceOnly } from '../components/live-activity/runtime/withTeachingWorkspace';
import { PipDock, PipWorkspace } from '../pip/WorkspacePip';
import { comparisonPanelBoss, compareBossItems } from './comparisonPanel.boss';
import { choiceTarget, compareMatches, compareMiss, describeCompare, workspaceScene, type CompareChoice } from './comparisonPanelWorkspace';

const useCompareProgress = useWorkspaceProgressFor('comparison-panel');

/** Our drawings when the library has both things (PRINCIPLES.md 8), otherwise made pictures. */
function useComparisonPictures(data: ComparisonData): [string | null, string | null] {
  const [pics, setPics] = useState<[string | null, string | null]>([null, null]);
  useEffect(() => {
    let live = true;
    const drawn = drawnThingsNamed([data.item1.name, data.item2.name]);
    if (drawn) { setPics([drawn[0].src, drawn[1].src]); return; }
    if (!data.item1.visualPrompt || !data.item2.visualPrompt) return;
    Promise.all([drawPicture({ show: data.item1.visualPrompt, aspectRatio: '1:1' }), drawPicture({ show: data.item2.visualPrompt, aspectRatio: '1:1' })])
      .then(([a, b]) => { if (live) setPics([a || null, b || null]); }).catch(() => {});
    return () => { live = false; };
  }, [data.item1.name, data.item2.name, data.item1.visualPrompt, data.item2.visualPrompt]);
  return pics;
}

interface ComparisonPanelProps { data: ComparisonData; runtimePlanItemId?: string; runtimeEvalMode?: string; className?: string }

const ComparisonSurface: React.FC<ComparisonPanelProps> = ({ data, runtimePlanItemId, className = '' }) => {
  const workspace = useRef<TeachingWorkspace | null>(null);
  const items = useMemo(() => compareBossItems(data), [data]);
  const preReader = isPreReaderGrade(data.gradeLevel);
  const [startTime] = useState(Date.now());
  const instanceId = useMemo(() => data.instanceId || `comparison-panel-${Date.now()}`, [data.instanceId]);
  const [tapped, setTapped] = useState<CompareChoice | null>(null);
  const taps = useRef<NonNullable<ComparisonPanelMetrics['frameAnswers']>>([]);
  const finish = useRef<(r: TeachingEvaluationResult) => void>(() => {});
  const progress = useCompareProgress({
    challenges: items, getChallengeId: item => item.id,
    instanceId, objectiveId: data.objectiveId, planItemId: runtimePlanItemId,
    workspace, assignment: comparisonPanelBoss.assignment,
    onItemOpened: () => setTapped(null),
    onFinished: r => finish.current(r),
  });
  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<ComparisonPanelMetrics>({
    primitiveType: 'comparison-panel', instanceId, skillId: data.skillId, subskillId: data.subskillId,
    objectiveId: data.objectiveId, exhibitId: data.exhibitId, onSubmit: data.onEvaluationSubmit,
  });
  const [image1, image2] = useComparisonPictures(data);
  const item = items[progress.currentIndex] ?? null;
  const open = !!item && progress.canAttempt !== false && tapped === null;

  const answer = (choice: CompareChoice) => {
    if (!open || !item) return;
    const correct = compareMatches(item, choice);
    setTapped(choice);
    taps.current.push({ ask: item.id, answer: describeCompare(item, data, item.answer), tapped: describeCompare(item, data, choice),
      isCorrect: correct, attemptNumber: taps.current.filter(t => t.ask === item.id).length + 1 });
    if (correct) SoundManager.playCorrect(); else SoundManager.playIncorrect();
    progress.commitCheck(describeCompare(item, data, choice), correct, compareMiss(item, choice));
  };

  finish.current = result => {
    if (hasSubmitted || progress.recordsEvaluation === false) return;
    const metrics: ComparisonPanelMetrics = {
      type: 'comparison-panel', item1Explored: true, item2Explored: true, bothItemsExplored: true,
      totalGates: items.length, gatesCompleted: result.solvedCount, gateAttempts: taps.current.length, gateResults: [],
      firstAttemptSuccessRate: items.length ? Math.round((result.firstTryCount / items.length) * 100) : 0,
      overallAccuracy: result.accuracy, timeSpentExploring: Date.now() - startTime, sectionsRevealed: items.length,
      frameAnswers: taps.current,
    };
    submitResult(result.passed, result.accuracy, metrics,
      { challengeResults: result.outcomes, learningResponses: result.learningResponses,
        teachingAttempts: result.teachingAttempts, assistanceProvenance: result.assistanceProvenance },
      undefined, result.diagnosisEvidence);
  };

  useLayoutEffect(() => {
    if (!item) return;
    workspace.current = { ...workspaceScene(data, item, tapped, preReader) };
  });

  const stateOf = (choice: CompareChoice) => (tapped !== choice ? 'idle' : item && compareMatches(item, choice) ? 'correct' : 'incorrect');
  const picture = (n: 1 | 2) => {
    const it = n === 1 ? data.item1 : data.item2, src = n === 1 ? image1 : image2;
    return (
      <div className="flex w-full flex-col items-center gap-3">
        <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-white/10 bg-slate-900/60">
          {src ? <img src={src} alt={it.name} draggable={false} className="h-full w-full object-contain" />
            : <div className="h-full w-full animate-pulse bg-slate-800/60" aria-label={`Drawing the ${it.name}`} />}
        </div>
        <span className="text-xl font-semibold text-slate-100">{it.name}</span>
        {!preReader && it.points?.length ? (
          <ul className="space-y-1 text-center text-sm text-slate-400">{it.points.map(p => <li key={p}>{p}</li>)}</ul>
        ) : null}
      </div>
    );
  };
  const which = item?.kind === 'which';

  return (
    <div className={`mx-auto flex w-full max-w-4xl flex-col items-center gap-6 p-4 ${className}`} data-comparison-surface={item?.id ?? 'done'}>
      {!preReader && item && (
        <p className="text-center text-lg text-slate-200" data-compare-ask>
          {item.kind === 'which' ? `"${item.feature}": which one is that?` : `Is this right? "${item.statement}"`}
        </p>
      )}
      <PipDock />
      <PipWorkspace className="w-full">
      <div className="grid w-full grid-cols-2 gap-6" role="group" aria-label="The two things">
        {([1, 2] as const).map(n => (
          which ? (
            <LuminaAnswerChoice key={n} data-pip-object={choiceTarget(n)} className="flex w-full justify-center p-3" state={stateOf(n)}
              disabled={!open} onClick={() => answer(n)} aria-label={n === 1 ? data.item1.name : data.item2.name}>
              {picture(n)}
            </LuminaAnswerChoice>
          ) : <div key={n} data-pip-object={choiceTarget(n)} className="w-full p-3">{picture(n)}</div>
        ))}
      </div>
      {item?.kind === 'statement' && (
        <div className="flex gap-8" role="group" aria-label="Yes or no">
          {[true, false].map(v => (
            <LuminaAnswerChoice key={String(v)} data-pip-object={choiceTarget(v)} className="flex h-24 w-32 items-center justify-center"
              state={stateOf(v)} disabled={!open} onClick={() => answer(v)} aria-label={v ? 'Yes' : 'No'}>
              {v ? <ThumbsUp className="h-12 w-12 text-emerald-300" /> : <ThumbsDown className="h-12 w-12 text-rose-300" />}
            </LuminaAnswerChoice>
          ))}
        </div>
      )}
      </PipWorkspace>
    </div>
  );
};

/** Taught only on the shared tutor/JEV workspace (its boss: `comparisonPanel.boss.ts`). */
export const ComparisonPanel = withWorkspaceOnly<ComparisonPanelProps>('comparison-panel', ComparisonSurface, props => props.data.title);
