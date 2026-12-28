'use client';
/**
 * The concept cards, as the tutor teaches them (the shared workspace; DESIGN_PRINCIPLES.md: the tutor runs the session,
 * the app does the wiring). The child opens each card while the tutor teaches it; once every card is open, each item
 * is one clue answered by tapping the card it belongs to, judged in code (`conceptCardGridWorkspace.ts`). The tutor
 * decides what Pip says and when to move on: this surface sends no line and never advances by itself.
 */
import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ConceptCardData, ConceptCardGridData } from '../types';
import { ConceptCard } from './ConceptCard';
import { SoundManager } from '../utils/SoundManager';
import { isPreReaderGrade } from '../utils/kindergartenMode';
import { useActivityPictures, type PictureWord } from '../utils/pictures';
import { LuminaAnswerChoice, LuminaPanel, LuminaPicture } from '../ui';
import { usePrimitiveEvaluation, type ConceptCardGridMetrics, type PrimitiveEvaluationResult } from '../evaluation';
import type { TeachingWorkspace } from '../components/live-activity/runtime/useTeachingWorkspace';
import type { TeachingEvaluationResult } from '../components/live-activity/runtime/useWorkspaceRunner';
import { useWorkspaceProgressFor } from '../components/live-activity/runtime/useWorkspaceProgress';
import { withWorkspaceOnly } from '../components/live-activity/runtime/withTeachingWorkspace';
import { PipDock, PipWorkspace } from '../pip/WorkspacePip';
import { conceptCardGridBoss } from './conceptCardGrid.boss';
import { cardItems, cardMatches, cardMiss, cardTarget, describeCardTap, openTarget, workspaceScene } from './conceptCardGridWorkspace';

const useCardProgress = useWorkspaceProgressFor('concept-card-grid');
const quiet = () => {};

interface ConceptCardGridProps { data: ConceptCardGridData; index?: number; instanceId?: string; runtimePlanItemId?: string; runtimeEvalMode?: string; className?: string }

const ConceptCardSurface: React.FC<ConceptCardGridProps> = ({ data, instanceId, runtimePlanItemId }) => {
  const cards: ConceptCardData[] = useMemo(() => (Array.isArray(data.cards) ? data.cards : []), [data.cards]);
  const preReader = isPreReaderGrade(cards[0]?.gradeLevel);
  const resolvedInstanceId = data.instanceId || instanceId || 'concept-card-grid';
  const workspace = useRef<TeachingWorkspace | null>(null);
  const items = useMemo(() => cardItems(cards), [cards]);
  const [opened, setOpened] = useState<Set<number>>(() => new Set());
  const [chosen, setChosen] = useState<number | null>(null);
  const answers = useRef<ConceptCardGridMetrics['answers']>([]);
  const finish = useRef<(r: TeachingEvaluationResult) => void>(() => {});
  const progress = useCardProgress({
    challenges: items, getChallengeId: item => item.id,
    instanceId: resolvedInstanceId, objectiveId: data.objectiveId, planItemId: runtimePlanItemId,
    workspace, assignment: conceptCardGridBoss.assignment,
    onItemOpened: () => setChosen(null),
    onFinished: r => finish.current(r),
  });
  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<ConceptCardGridMetrics>({
    primitiveType: 'concept-card-grid', instanceId: resolvedInstanceId, skillId: data.skillId, subskillId: data.subskillId,
    objectiveId: data.objectiveId, exhibitId: data.exhibitId,
    onSubmit: data.onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });
  const pictureWord = (c: ConceptCardData | undefined): PictureWord[] =>
    (preReader && c?.cardEmoji ? [{ word: c.title.toLowerCase(), emoji: c.cardEmoji }] : []);
  const pictures = useActivityPictures(resolvedInstanceId, cards.flatMap(pictureWord), cards.flatMap(pictureWord));

  const item = items[progress.currentIndex] ?? null;
  const allOpened = cards.length > 0 && opened.size >= cards.length;
  const open = allOpened && !!item && progress.canAttempt !== false && chosen === null;

  const onFlip = useCallback((index: number, flipped: boolean) => {
    if (flipped) setOpened(prev => (prev.has(index) ? prev : new Set(Array.from(prev).concat(index))));
  }, []);

  const choose = (index: number) => {
    if (!open || !item) return;
    const correct = cardMatches(item, index);
    setChosen(index);
    answers.current.push({ cardIndex: item.cardIndex, title: item.title, chosenIndex: index, correct, clueFrom: item.source });
    if (correct) SoundManager.playCorrect(); else SoundManager.playIncorrect();
    progress.commitCheck(describeCardTap(cards, index), correct, cardMiss(item, index));
  };

  finish.current = result => {
    if (hasSubmitted || progress.recordsEvaluation === false) return;
    submitResult(result.passed, result.accuracy, {
      type: 'concept-card-grid', totalCards: cards.length, cardsOpened: opened.size, cluesAsked: items.length,
      correct: result.solvedCount, answers: answers.current,
    }, { challengeResults: result.outcomes, learningResponses: result.learningResponses,
      teachingAttempts: result.teachingAttempts, assistanceProvenance: result.assistanceProvenance },
    undefined, result.diagnosisEvidence);
  };

  useLayoutEffect(() => {
    workspace.current = { ...workspaceScene(cards, opened, chosen, preReader) };
  });

  if (cards.length === 0) return null;

  if (!allOpened) {
    return (
      <div className="flex w-full flex-col items-center gap-4">
      <PipDock />
      <PipWorkspace className="w-full">
      <div className="grid w-full max-w-7xl grid-cols-1 justify-items-center gap-8 lg:grid-cols-3" data-concept-surface="open">
        {cards.map((card, i) => (
          <div key={i} className="flex w-full justify-center" data-pip-object={openTarget(i)}>
            <ConceptCard data={card} index={i} totalCards={cards.length} sendText={quiet} onFlip={flipped => onFlip(i, flipped)} />
          </div>
        ))}
      </div>
      </PipWorkspace>
      </div>
    );
  }

  const stateOf = (i: number) => (chosen === null || !item ? 'idle' : i === item.cardIndex && chosen === i ? 'correct' : i === chosen ? 'incorrect' : 'idle');
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 px-6 py-8" data-concept-surface={item?.id ?? 'done'}>
      {!preReader && item && (
        <LuminaPanel className="flex w-full flex-col items-center gap-3 p-6 text-center">
          <span className="text-sm text-slate-400">Which card is this about?</span>
          <p className="text-xl leading-relaxed text-white" data-testid="card-clue">{item.clue}</p>
        </LuminaPanel>
      )}
      <PipDock />
      <PipWorkspace className="w-full">
      <div className={preReader ? 'grid w-full max-w-lg grid-cols-2 gap-4' : 'flex w-full max-w-md flex-col gap-3'} role="group" aria-label="Cards">
        {cards.map((card, i) => (
          <LuminaAnswerChoice key={i} data-pip-object={cardTarget(i)} state={stateOf(i)} disabled={!open} onClick={() => choose(i)}
            aria-label={card.title} className={preReader ? 'flex min-h-32 items-center justify-center p-3' : 'p-4 text-base text-slate-100'}>
            {preReader
              ? <LuminaPicture set={pictures} word={card.title.toLowerCase()} emoji={card.cardEmoji || '⭐'} emojiSize="text-6xl" className="h-24 w-24" />
              : card.title}
          </LuminaAnswerChoice>
        ))}
      </div>
      </PipWorkspace>
    </div>
  );
};

/** Taught only on the shared tutor/JEV workspace (its boss: `conceptCardGrid.boss.ts`). */
const ConceptCardGrid = withWorkspaceOnly<ConceptCardGridProps>('concept-card-grid', ConceptCardSurface, () => 'Concept cards');

export default ConceptCardGrid;
