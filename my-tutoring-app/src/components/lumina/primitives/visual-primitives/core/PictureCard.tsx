'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePrimitiveEvaluation, type PrimitiveEvaluationResult } from '../../../evaluation';
import type { PictureCardMetrics } from '../../../evaluation/types';
import { LuminaCard, LuminaCardContent, LuminaCardHeader, LuminaCardTitle, LuminaChallengeCounter, LuminaPrompt } from '../../../ui';
import { TutorStage } from '../../../components/director/TutorStage';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import { useWorkspaceProgressFor } from '../../../components/live-activity/runtime/useWorkspaceProgress';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import { drawnThing } from '../../../things/things';
import { partLine, viewedThing } from '../../../things/views';
import { SoundManager } from '../../../utils/SoundManager';
import { describePictureCardPick, partObject, pictureCardMatches, pictureCardMiss, pictureCardScene, thingOf } from './pictureCardWorkspace';
import { pictureCardBoss } from './pictureCard.boss';

/**
 * Picture card: one of the library's drawings (or a few), a short line about it, and a quick "label it" by tap or voice.
 * Between a canvas and a full activity (Chris, 2026-12-28: "pull up one of our image library items and then a quick
 * description card next to it? a quick label the item"). Everything on it is the drawing library's own words and shapes,
 * so it needs no model and is ready at once. Taught only on the shared tutor workspace.
 */

export type PictureCardType = 'find_thing' | 'find_part' | 'part_job' | 'name_part';

export interface PictureCardThing {
  /** The drawing's id in the library. */
  id: string;
  name: string;
  /** One short line about it, from the library. Pip says it; it is there to read for a child who can. */
  says: string;
}

export interface PictureCardChallenge {
  id: string;
  type: PictureCardType;
  ask: string;
  /** The drawing the question is on. */
  thing: string;
  /** The part's name, or on `find_thing` the thing's id. */
  answer: string;
  /** Other parts (or things) of the drawing, which are wrong. */
  others: string[];
}

export interface PictureCardData {
  title: string;
  description: string;
  things: PictureCardThing[];
  challenges: PictureCardChallenge[];
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<PictureCardMetrics>) => void;
}

interface PictureCardProps { data: PictureCardData; className?: string; runtimePlanItemId?: string; runtimeEvalMode?: string }

const scoreFor = (attempts: number) => (attempts <= 1 ? 100 : attempts === 2 ? 50 : 25);
const usePictureCardProgress = useWorkspaceProgressFor('picture-card');

function PictureCardSurface({ data, className, runtimePlanItemId }: PictureCardProps) {
  const instanceId = useMemo(() => data.instanceId || `picture-card-${Math.random().toString(36).slice(2)}`, [data.instanceId]);
  const workspace = useRef<TeachingWorkspace | null>(null);
  const reopen = useRef<() => void>(() => {});
  const solvedAloud = useRef<(index: number) => void>(() => {});
  const progress = usePictureCardProgress({
    challenges: data.challenges, getChallengeId: c => c.id,
    instanceId, objectiveId: data.objectiveId, planItemId: runtimePlanItemId,
    workspace, assignment: pictureCardBoss.assignment,
    onItemOpened: () => reopen.current(),
    onSolved: index => solvedAloud.current(index),
  });
  const { currentIndex, currentAttempts, results, isComplete } = progress;
  const open = progress.canAttempt !== false;
  const item = data.challenges[currentIndex] ?? null;
  const [picked, setPicked] = useState<string | null>(null);
  reopen.current = () => setPicked(null);

  const isSolved = (c: PictureCardChallenge) => results.some(r => r.challengeId === c.id && r.correct);
  const solved = !!item && isSolved(item);
  const thing = item ? thingOf(data, item) : data.things[0];
  /** The parts found on this drawing so far: their names stay on it. */
  const found = data.challenges.filter(c => c.thing === thing.id && c.type !== 'find_thing' && isSolved(c)).map(c => c.answer);

  const tappedRight = useRef<string | null>(null);
  const pick = (name: string | null) => {
    if (!item || !name || !open || solved || isComplete || item.type === 'name_part') return;
    setPicked(name);
    const correct = pictureCardMatches(item, name);
    if (correct) {
      tappedRight.current = item.id;
      SoundManager.playCorrect();
      const attempts = currentAttempts + 1;
      progress.recordResult({ challengeId: item.id, correct: true, attempts, score: scoreFor(attempts) });
    } else SoundManager.playIncorrect();
    progress.commitCheck(describePictureCardPick(name), correct, pictureCardMiss(item, name));
  };
  // A name said and credited by the tutor: the same result a right tap records, so the name goes on the drawing.
  solvedAloud.current = index => {
    const c = data.challenges[index];
    if (!c || tappedRight.current === c.id) return;
    const attempts = currentAttempts + 1;
    progress.mergeResult({ challengeId: c.id, correct: true, attempts, score: scoreFor(attempts) });
  };

  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<PictureCardMetrics>({
    primitiveType: 'picture-card', instanceId, skillId: data.skillId, subskillId: data.subskillId,
    objectiveId: data.objectiveId, exhibitId: data.exhibitId,
    onSubmit: data.onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });
  const submitted = useRef(false);
  useEffect(() => {
    if (!isComplete || hasSubmitted || submitted.current || progress.recordsEvaluation === false) return;
    submitted.current = true;
    const total = data.challenges.length;
    const correctCount = results.filter(r => r.correct).length;
    const accuracy = Math.round(results.reduce((sum, r) => sum + (r.score ?? 0), 0) / total);
    const attemptsCount = results.reduce((sum, r) => sum + r.attempts, 0);
    submitResult(correctCount === total, accuracy, {
      type: 'picture-card', challengeType: data.challenges[0].type, things: data.things.map(t => t.id),
      totalChallenges: total, correctCount, attemptsCount,
      firstTryCount: results.filter(r => r.correct && r.attempts === 1).length,
      overallAccuracy: accuracy, averageAttemptsPerChallenge: attemptsCount / total,
    });
  }, [isComplete, hasSubmitted, results, data, submitResult, progress.recordsEvaluation]);

  useLayoutEffect(() => {
    if (item) workspace.current = { ...pictureCardScene(data, item, { picked, found }) };
  });

  const choosing = item?.type === 'find_thing';
  const naming = item?.type === 'name_part' && !solved;
  const parts = viewedThing(thing.id)?.views.parts?.labels.map(l => l.name) ?? [];
  return (
    <LuminaCard className={className} data-picture-card={thing.id}>
      <LuminaCardHeader>
        <div className="flex items-center justify-between gap-3">
          <LuminaCardTitle>{data.title}</LuminaCardTitle>
          <LuminaChallengeCounter current={Math.min(currentIndex + 1, data.challenges.length)} total={data.challenges.length} variant="dots" />
        </div>
      </LuminaCardHeader>
      <LuminaCardContent className="space-y-4">
        {item && !isComplete && <LuminaPrompt>{item.ask}</LuminaPrompt>}
        <PipDock />
        <PipWorkspace>
          {choosing ? (
            <div className="flex flex-wrap justify-center gap-6">
              {data.things.map((t, n) => {
                const drawn = drawnThing(`:${t.id}`);
                const right = solved && t.id === item.answer;
                return (
                  <button key={t.id} type="button" data-pip-object={partObject(t.id)} aria-label={`Picture ${n + 1}`} disabled={!open || solved} onClick={() => pick(t.id)}
                    className={`flex h-64 w-64 flex-col items-center justify-center gap-3 rounded-3xl border-2 p-5 transition-colors ${
                      right ? 'border-emerald-300/80 bg-emerald-400/10' : picked === t.id ? 'border-rose-300/60 bg-rose-400/10' : 'border-white/10 bg-slate-900/40 hover:border-cyan-300/50'}`}>
                    {drawn && <img src={drawn.src} alt="" data-board-thing={t.id} draggable={false} className="max-h-44 max-w-full select-none" />}
                    {right && <span className="text-xl font-semibold text-emerald-100">{t.name}</span>}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <TutorStage thing={thing.id} done={[]} cards={[]} onCard={() => {}} onPart={pick} silent={naming}
                named={found} pins={isComplete ? undefined : parts.map(name => ({ name, object: partObject(name) }))}
                view={{ show: 'stage', focus: null, glow: item && (naming || solved) ? [item.answer] : [], roadmap: false, cards: false, activity: null }} />
              {/* The description: Pip says it. A part's line joins it once the part is found, never before. */}
              <div className="rounded-3xl border border-white/10 bg-slate-900/40 p-6" data-picture-card-about>
                <h3 className="text-3xl font-bold text-slate-50">{thing.name}</h3>
                <p className="mt-2 text-lg leading-snug text-slate-300">{thing.says}</p>
                {found.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {found.map(name => <li key={name} data-picture-card-found={name} className="text-lg text-cyan-100">{partLine(thing.id, name, 'parts')}</li>)}
                  </ul>
                )}
              </div>
            </div>
          )}
        </PipWorkspace>
      </LuminaCardContent>
    </LuminaCard>
  );
}

const PictureCard = withWorkspaceOnly<PictureCardProps>('picture-card', PictureCardSurface, props => props.data.title);
export default PictureCard;
