'use client';
/**
 * FoundationExplorer: one picture, its parts taught one at a time, each followed by a quick question.
 *
 * Taught only on the shared tutor workspace (`withWorkspaceOnly`; its wiring is `foundationExplorer.card.ts` +
 * `foundationExplorer.boss.ts`). Each concept is first a teaching section: the runtime says its line (`teachLine`)
 * and moves on (`nextSection`), or the child presses Next. Then its self-check is the item: a tap is checked here at
 * once, a spoken choice is judged by the tutor. The activity never speaks, praises or moves on by itself
 * (Chris, 2026-12-29: "the boss mode controls the interaction").
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { FoundationExplorerData } from '../types';
import { drawPicture, findParts } from '../service/lessonApi';
import type { PartSpot } from '../service/pictures/look';
import { SoundManager } from '../utils/SoundManager';
import { isPreReaderGrade } from '../utils/kindergartenMode';
import { usePrimitiveEvaluation, type FoundationExplorerMetrics } from '../evaluation';
import { drawnSet } from '../things/things';
import { LuminaAnswerChoice, LuminaButton, LuminaDrawn, LuminaLabeledPicture, LuminaPrompt } from '../ui';
import type { TeachingWorkspace } from '../components/live-activity/runtime/useTeachingWorkspace';
import type { TeachingEvaluationResult } from '../components/live-activity/runtime/useWorkspaceRunner';
import { useWorkspaceProgressFor } from '../components/live-activity/runtime/useWorkspaceProgress';
import { withWorkspaceOnly } from '../components/live-activity/runtime/withTeachingWorkspace';
import { PipDock, PipWorkspace } from '../pip/WorkspacePip';
import { foundationExplorerBoss } from './foundationExplorer.boss';
import {
  choiceTarget, describePick, foundationItems, foundationMiss, optionOrder, teachLineFor, workspaceScene,
} from './foundationExplorerWorkspace';

interface FoundationExplorerProps {
  data: FoundationExplorerData & { title?: string; instanceId?: string; skillId?: string; subskillId?: string; exhibitId?: string };
  className?: string;
  runtimePlanItemId?: string;
  runtimeEvalMode?: string;
}

const useFoundationProgress = useWorkspaceProgressFor('foundation-explorer');

/** The one picture: made once, its parts found for readers so each concept's name sits on its part. */
function useDiagram(data: FoundationExplorerData, preReader: boolean): { src: string | null; spots: PartSpot[] } {
  const [src, setSrc] = useState<string | null>(null);
  const [spots, setSpots] = useState<PartSpot[]>([]);
  useEffect(() => {
    let live = true;
    if (!data.diagram?.imagePrompt) return;
    drawPicture({ show: data.diagram.imagePrompt, view: data.diagram.view ?? 'parts', parts: data.concepts.map(c => ({ name: c.name, color: c.color })) })
      .then(url => {
        if (!live || !url) return;
        setSrc(url);
        if (!preReader) findParts(url, data.concepts.map(c => c.name)).then(s => { if (live) setSpots(s); }, () => {});
      }, () => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.diagram?.imagePrompt]);
  return { src, spots };
}

const FoundationSurface: React.FC<FoundationExplorerProps> = ({ data, className = '', runtimePlanItemId }) => {
  const workspace = useRef<TeachingWorkspace | null>(null);
  const preReader = isPreReaderGrade(data.gradeLevel);
  const items = useMemo(() => foundationItems(data), [data]);
  const instanceId = useMemo(() => data.instanceId || `foundation-explorer-${Date.now()}`, [data.instanceId]);
  /** Concepts already taught: a check opens only after its section. */
  const [taught, setTaught] = useState<ReadonlySet<string>>(() => new Set());
  const [picked, setPicked] = useState<number | null>(null);
  const tries = useRef(0);
  const finish = useRef<(r: TeachingEvaluationResult) => void>(() => {});
  const solvedAloud = useRef<(index: number) => void>(() => {});
  const progress = useFoundationProgress({
    challenges: items, getChallengeId: item => item.id,
    instanceId, objectiveId: data.objectiveId, planItemId: runtimePlanItemId, workspace,
    // While a concept is being taught there is nothing to answer: no key, and speech is no answer.
    assignment: item => (taught.has(item.id) ? foundationExplorerBoss.assignment(item)
      : { id: item.id, task: `Teach ${item.concept.name} on the picture.`, response: 'gesture' }),
    onItemOpened: () => setPicked(null),
    onFinished: r => finish.current(r),
    onSolved: index => solvedAloud.current(index),
  });
  const item = items[progress.currentIndex] ?? null;
  const stage: 'teach' | 'check' = item && !taught.has(item.id) ? 'teach' : 'check';
  const open = !!item && stage === 'check' && progress.canAttempt !== false && picked === null;
  const done = progress.isComplete && !!progress.sessionFinished;
  const { src, spots } = useDiagram(data, preReader);

  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<FoundationExplorerMetrics>({
    primitiveType: 'foundation-explorer', instanceId, skillId: data.skillId, subskillId: data.subskillId,
    objectiveId: data.objectiveId, exhibitId: data.exhibitId,
  });
  finish.current = result => {
    if (hasSubmitted || progress.recordsEvaluation === false) return;
    submitResult(result.passed, result.accuracy, {
      type: 'foundation-explorer', evalMode: 'self_check', totalConcepts: items.length, conceptsMastered: result.solvedCount,
      overallAccuracy: result.accuracy, firstTryCount: result.firstTryCount, totalAttempts: tries.current, hintsViewed: 0,
      objectiveVerb: data.objectiveVerb,
    }, { challengeResults: result.outcomes, learningResponses: result.learningResponses,
      teachingAttempts: result.teachingAttempts, assistanceProvenance: result.assistanceProvenance },
    undefined, result.diagnosisEvidence);
  };
  // A choice credited from the learner's words: the right choice shows as chosen.
  solvedAloud.current = index => {
    const solved = items[index];
    if (!solved || picked !== null) return;
    progress.mergeResult({ challengeId: solved.id, correct: true, attempts: progress.currentAttempts + 1 });
    setPicked(solved.concept.selfCheck.correctIndex);
  };

  const teachNext = () => { if (item) setTaught(prev => new Set(prev).add(item.id)); };
  const choose = (original: number) => {
    if (!open || !item) return;
    const correct = original === item.concept.selfCheck.correctIndex;
    tries.current += 1;
    setPicked(original);
    if (correct) SoundManager.playCorrect(); else SoundManager.playIncorrect();
    progress.commitCheck(describePick(item, original), correct, correct ? undefined : foundationMiss());
  };

  // What the tutor is shown, republished every render. A section's line is the runtime's to say, and it moves on once said.
  useLayoutEffect(() => {
    if (!item) return;
    workspace.current = stage === 'teach'
      ? { ...workspaceScene(data, item, 'teach', null, preReader), teaching: true, teachLine: teachLineFor(item.concept, preReader), nextSection: teachNext }
      : { ...workspaceScene(data, item, 'check', picked, preReader) };
  });

  const concept = item?.concept ?? null;
  // Our drawings of this question's choices (all or none), named by the choices' words.
  const emoji = useMemo(() => (concept?.selfCheck.optionEmojis?.length ? drawnSet(concept.selfCheck.optionEmojis, concept.selfCheck.options) : null), [concept]);
  const color = concept?.color ?? data.themeColor ?? '#6366f1';
  const stateOf = (i: number) => (picked !== i ? 'idle' : i === concept?.selfCheck.correctIndex ? 'correct' : 'incorrect');
  return (
    <div className={`mx-auto flex w-full max-w-5xl flex-col items-center gap-5 p-4 ${className}`} data-foundation-surface={done ? 'done' : `${item?.id ?? ''}:${stage}`}>
      {/* Which parts are done, which is now: a picture of progress, not a menu. */}
      <div className="flex flex-wrap justify-center gap-2" aria-hidden="true">
        {data.concepts.map((c, i) => {
          const now = i === item?.index && !done, got = progress.results.some(r => r.challengeId === `check-${i + 1}` && r.correct);
          return <span key={c.id} className={`h-3 w-10 rounded-full ${got ? 'bg-emerald-400/80' : now ? '' : 'bg-white/10'}`} style={now ? { backgroundColor: c.color } : undefined} />;
        })}
      </div>
      <div className="relative w-full overflow-hidden rounded-3xl border border-white/10 bg-black/40">
        <div className="relative flex aspect-[16/10] w-full items-center justify-center" data-pip-object="picture">
          {src ? (preReader || !spots.length
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={src} alt={data.diagram?.description ?? ''} draggable={false} className="h-full w-full object-contain" />
            : <LuminaLabeledPicture src={src} alt={data.diagram?.description ?? ''}
                labels={spots.map(p => ({ ...p, color: data.concepts.find(c => c.name === p.name)?.color ?? color, active: p.name === concept?.name }))} />)
            : <div className="h-full w-full animate-pulse bg-slate-800/50" aria-label="Drawing the picture" />}
        </div>
      </div>
      <PipDock />
      <PipWorkspace className="w-full">
        {concept && !done && stage === 'teach' && (
          <div className="flex w-full flex-col items-center gap-4 text-center" data-foundation-teach={concept.id}>
            <h3 className="text-3xl font-semibold" style={{ color }}>{concept.name}</h3>
            {!preReader && <p className="max-w-2xl text-lg text-slate-200">{concept.briefDefinition}</p>}
            {!preReader && concept.inContext?.whereToFind && <p className="max-w-2xl text-base text-slate-400">{concept.inContext.whereToFind}</p>}
            <LuminaButton tone="primary" onClick={teachNext}>Next</LuminaButton>
          </div>
        )}
        {concept && !done && stage === 'check' && (
          <div className="flex w-full flex-col items-center gap-4">
            {!preReader && <LuminaPrompt className="w-full text-center">{concept.selfCheck.prompt}</LuminaPrompt>}
            <div className="grid w-full max-w-3xl grid-cols-2 gap-4 sm:grid-cols-3" role="group" aria-label="The choices">
              {optionOrder(concept).map(i => {
                const pic = concept.selfCheck.optionEmojis?.[i];
                return (
                  <LuminaAnswerChoice key={i} data-pip-object={choiceTarget(i)} state={stateOf(i)} disabled={!open} onClick={() => choose(i)}
                    aria-label={concept.selfCheck.options[i]} className="flex min-h-32 w-full flex-col items-center justify-center gap-2 p-4">
                    {pic && <span className="text-7xl leading-none" aria-hidden="true"><LuminaDrawn set={emoji} emoji={pic} grow={1.3} /></span>}
                    {(!preReader || !pic) && <span className="text-lg text-slate-100">{concept.selfCheck.options[i]}</span>}
                  </LuminaAnswerChoice>
                );
              })}
            </div>
          </div>
        )}
      </PipWorkspace>
    </div>
  );
};

/** Taught only on the shared tutor workspace (its boss: `foundationExplorer.boss.ts`). */
const FoundationExplorer = withWorkspaceOnly<FoundationExplorerProps>('foundation-explorer', FoundationSurface,
  props => props.data.title ?? props.data.objectiveText ?? 'Foundation explorer');
export default FoundationExplorer;
