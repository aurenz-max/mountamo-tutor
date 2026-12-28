'use client';

/**
 * A pre-reader's deep dive as Pip's walk through one of our drawings (`service/core/deep-dive-agent/walk.ts`): one part at a
 * time, lit while Pip says what it is and what it does, then the child taps it and the tap is judged here. No sections, no
 * Next: the shared runtime opens the next step after a right tap (Chris, 2026-12-28: "she is not really walking through deep
 * dive, im just clicking next"). Every picture is the library's drawing ("image library only please").
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLuminaAIContext } from '@/contexts/LuminaAIContext';
import { LuminaCard, LuminaCardContent, LuminaCardHeader, LuminaCardTitle, LuminaChallengeCounter, LuminaPrompt } from '../../../../ui';
import { usePrimitiveEvaluation, type PrimitiveEvaluationResult } from '../../../../evaluation';
import type { DeepDiveMetrics } from '../../../../evaluation/types';
import { TutorStage } from '../../../../components/director/TutorStage';
import type { TeachingWorkspace } from '../../../../components/live-activity/runtime/useTeachingWorkspace';
import type { TeachingEvaluationResult } from '../../../../components/live-activity/runtime/useWorkspaceRunner';
import { useWorkspaceProgressFor } from '../../../../components/live-activity/runtime/useWorkspaceProgress';
import { PipDock, PipWorkspace, tutorSpeakingFor } from '../../../../pip/WorkspacePip';
import { useSpeechScope } from '../../../../pip/useSpeechScope';
import { drawnThing } from '../../../../things/things';
import { partLine, viewedThing } from '../../../../things/views';
import { SoundManager } from '../../../../utils/SoundManager';
import { deepDiveBoss } from './deepDive.boss';
import { deepDiveItems, deepDiveMiss, describeWalkPick, walkObject, walkScene } from './deepDiveWorkspace';
import type { DeepDiveData, WalkStepBlockData } from './types';

/** With no voice heard on the step this soon, the part stays lit for the time the line takes to say, then goes dark. */
const NO_VOICE_MS = 2500;
const MS_PER_WORD = 380;

const useDeepDiveProgress = useWorkspaceProgressFor('deep-dive');

/** Whether a dive is a walk: every block is a walk step. */
export const isWalk = (data: Pick<DeepDiveData, 'blocks' | 'walk'>) => !!data.walk && data.blocks.length > 0 && data.blocks.every(b => b.blockType === 'walk-step');

const title = (id: string) => { const s = id.replace(/-/g, ' '); return s[0].toUpperCase() + s.slice(1); };

export const DeepDiveWalk: React.FC<{ data: DeepDiveData; className?: string; runtimePlanItemId?: string }> = ({ data, className, runtimePlanItemId }) => {
  const workspace = useRef<TeachingWorkspace | null>(null);
  const stableId = useRef(data.instanceId || `deep-dive-${Date.now()}`);
  const instanceId = data.instanceId || stableId.current;
  const items = useMemo(() => deepDiveItems(data), [data]);
  const reopen = useRef<() => void>(() => {});
  const finish = useRef<(result: TeachingEvaluationResult) => void>(() => {});
  const solvedAloud = useRef<(index: number) => void>(() => {});
  const progress = useDeepDiveProgress({
    challenges: items, getChallengeId: c => c.id,
    instanceId, objectiveId: data.objectiveId, planItemId: runtimePlanItemId,
    workspace, assignment: deepDiveBoss.assignment,
    onItemOpened: () => reopen.current(),
    onFinished: result => finish.current(result),
    onSolved: index => solvedAloud.current(index),
  });
  const { currentIndex, currentAttempts, results, isComplete } = progress;
  const open = progress.canAttempt !== false;
  const item = items[currentIndex] ?? null;
  const step = (item?.block ?? null) as WalkStepBlockData | null;
  const isSolved = (id: string) => results.some(r => r.challengeId === id && r.correct);
  const solved = !!item && isSolved(item.id);
  const [picked, setPicked] = useState<string | null>(null);

  // ── The lit part: on while Pip teaches it, off for the tap ──
  const ai = useLuminaAIContext();
  const speaking = useSpeechScope(item?.id ?? null, tutorSpeakingFor(ai, instanceId));
  const [lit, setLit] = useState<string | null>(null);
  const heard = useRef(false);
  reopen.current = () => setPicked(null);
  useEffect(() => {
    heard.current = false;
    setLit(step?.lit ?? null);
    if (!step?.lit) return;
    const words = `${step.teach} ${step.ask}`.split(/\s+/).length;
    // A lab, a muted tab or a voice that never starts: the part still goes dark once the line would have been said.
    const quiet = setTimeout(() => { if (!heard.current) setLit(null); }, NO_VOICE_MS + words * MS_PER_WORD);
    return () => clearTimeout(quiet);
  }, [item?.id, step?.lit, step?.teach, step?.ask]);
  useEffect(() => {
    if (speaking) heard.current = true;
    else if (heard.current) setLit(null);
  }, [speaking]);

  const tappedRight = useRef<string | null>(null);
  const pick = (name: string | null) => {
    if (!item || !step || !name || !open || solved || isComplete) return;
    setLit(null);
    setPicked(name);
    const correct = name === step.answer;
    if (correct) {
      tappedRight.current = item.id;
      SoundManager.playCorrect();
      progress.recordResult({ challengeId: item.id, correct: true, attempts: currentAttempts + 1 });
    } else SoundManager.playIncorrect();
    progress.commitCheck(describeWalkPick(name), correct, correct ? undefined : deepDiveMiss(item));
  };
  solvedAloud.current = index => {
    const c = items[index];
    if (!c || tappedRight.current === c.id) return;
    progress.mergeResult({ challengeId: c.id, correct: true, attempts: currentAttempts + 1 });
  };

  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<DeepDiveMetrics>({
    primitiveType: 'deep-dive', instanceId, skillId: data.skillId, subskillId: data.subskillId, objectiveId: data.objectiveId, exhibitId: data.exhibitId,
    onSubmit: data.onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });
  finish.current = result => {
    if (hasSubmitted) return;
    submitResult(result.passed, result.accuracy, {
      type: 'deep-dive', totalBlocks: data.blocks.length, evaluableBlocks: items.length,
      correctAnswers: results.filter(r => r.correct).length, totalAttempts: results.reduce((sum, r) => sum + r.attempts, 0),
      blockBreakdown: results.map(r => ({ blockId: r.challengeId, correct: r.correct, attempts: r.attempts })),
    }, { challengeResults: result.outcomes, learningResponses: result.learningResponses,
      teachingAttempts: result.teachingAttempts, assistanceProvenance: result.assistanceProvenance },
    undefined, result.diagnosisEvidence);
  };

  const thing = step?.step === 'which' ? null : (step?.things[0] ?? data.walk?.things[0] ?? null);
  /** The parts found on this drawing so far: their names stay on it. */
  const found = items.filter(i => { const w = i.block as WalkStepBlockData; return w.step !== 'which' && w.things[0] === thing && isSolved(i.id); })
    .map(i => (i.block as WalkStepBlockData).answer).filter((n, k, all) => all.indexOf(n) === k);

  useLayoutEffect(() => {
    if (step) workspace.current = { ...walkScene(data, step, { picked, found }) };
  });

  const parts = thing ? viewedThing(thing)?.views.parts?.labels.map(l => l.name) ?? [] : [];
  const teaching = !!lit;
  return (
    <LuminaCard className={className} data-deep-dive-walk={data.walk?.things.join('|')}>
      <LuminaCardHeader>
        <div className="flex items-center justify-between gap-3">
          <LuminaCardTitle>{data.title}</LuminaCardTitle>
          <LuminaChallengeCounter current={Math.min(currentIndex + 1, items.length)} total={items.length} variant="dots" />
        </div>
      </LuminaCardHeader>
      <LuminaCardContent className="space-y-4">
        {/* What Pip is saying, for a grown-up beside the child: the teaching while the part is lit, then the question. */}
        {step && !isComplete && <LuminaPrompt>{teaching && step.teach ? step.teach : step.ask}</LuminaPrompt>}
        <PipDock />
        <PipWorkspace>
          {step?.step === 'which' ? (
            <div className="flex flex-wrap justify-center gap-6" data-deep-dive-which>
              {step.things.map((t, n) => {
                const drawn = drawnThing(`:${t}`);
                const right = solved && t === step.answer;
                return (
                  <button key={t} type="button" data-pip-object={walkObject(t)} aria-label={`Picture ${n + 1}`} disabled={!open || solved} onClick={() => pick(t)}
                    className={`flex h-64 w-72 flex-col items-center justify-center gap-3 rounded-3xl border-2 p-5 transition-colors ${
                      right ? 'border-emerald-300/80 bg-emerald-400/10' : picked === t ? 'border-rose-300/60 bg-rose-400/10' : 'border-white/10 bg-slate-900/40 hover:border-cyan-300/50'}`}>
                    {drawn && <img src={drawn.src} alt="" data-board-thing={t} draggable={false} className="max-h-44 max-w-full select-none" />}
                    {solved && <span className="text-xl font-semibold text-slate-100">{title(t)}</span>}
                  </button>
                );
              })}
            </div>
          ) : thing ? (
            <div className="space-y-3">
              <TutorStage thing={thing} done={[]} cards={[]} onCard={() => {}} onPart={pick} named={found}
                pins={isComplete ? undefined : parts.map(name => ({ name, object: walkObject(name) }))}
                view={{ show: 'stage', focus: null, glow: lit ? [lit] : [], roadmap: false, cards: false, activity: null }} />
              {found.length > 0 && (
                <ul className="flex flex-wrap justify-center gap-x-6 gap-y-1">
                  {found.map(name => <li key={name} data-deep-dive-found={name} className="text-base text-cyan-100">{partLine(thing, name, 'parts')}</li>)}
                </ul>
              )}
            </div>
          ) : null}
        </PipWorkspace>
      </LuminaCardContent>
    </LuminaCard>
  );
};
