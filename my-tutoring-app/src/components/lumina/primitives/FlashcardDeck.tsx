'use client';
/**
 * Flashcards the child answers (PRINCIPLES.md principle 1), as the tutor teaches them (the shared workspace;
 * DESIGN_PRINCIPLES.md: the tutor runs the session, the app does the wiring). Each card is one item: a reader sees the
 * word and taps its meaning, a pre-reader hears the meaning (the word taken out) and taps its picture. The choices are
 * other cards of the deck, built by code (`flashcardRecall.ts`), and the tap is judged in code. A tap turns the card
 * over to its real meaning. The tutor decides what Pip says and when to move on: this surface sends no line and never
 * advances by itself.
 */
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { FlashcardDeckData, FlashcardItem } from '../types';
import { SoundManager } from '../utils/SoundManager';
import { useActivityPictures, type PictureWord } from '../utils/pictures';
import { isPreReaderGrade } from '../utils/kindergartenMode';
import { LuminaAnswerChoice, LuminaPicture } from '../ui';
import { usePrimitiveEvaluation, type FlashcardDeckMetrics } from '../evaluation';
import type { TeachingWorkspace } from '../components/live-activity/runtime/useTeachingWorkspace';
import type { TeachingEvaluationResult } from '../components/live-activity/runtime/useWorkspaceRunner';
import { useWorkspaceProgressFor } from '../components/live-activity/runtime/useWorkspaceProgress';
import { withWorkspaceOnly } from '../components/live-activity/runtime/withTeachingWorkspace';
import { PipDock, PipWorkspace } from '../pip/WorkspacePip';
import { flashcardDeckBoss, flashcardDeckItems } from './flashcardDeck.boss';
import { describeFlashcard, flashcardMiss, flashcardScene, flashcardTarget, type CardAnswer } from './flashcardRecall';

const useFlashcardProgress = useWorkspaceProgressFor('flashcard-deck');

interface FlashcardDeckProps { data: FlashcardDeckData; runtimePlanItemId?: string; runtimeEvalMode?: string; className?: string; instanceId?: string }

const FlashcardSurface: React.FC<FlashcardDeckProps> = ({ data, runtimePlanItemId, className = '', instanceId: propId }) => {
  const workspace = useRef<TeachingWorkspace | null>(null);
  const preReader = isPreReaderGrade(data.gradeLevel);
  const items = useMemo(() => flashcardDeckItems(data), [data]);
  const instanceId = useMemo(() => data.instanceId || propId || `flashcard-deck-${Date.now()}`, [data.instanceId, propId]);
  const [chosen, setChosen] = useState<FlashcardItem | null>(null);
  const answers = useRef<CardAnswer[]>([]);
  const finish = useRef<(r: TeachingEvaluationResult) => void>(() => {});
  const progress = useFlashcardProgress({
    challenges: items, getChallengeId: item => item.id,
    instanceId, objectiveId: data.objectiveId, planItemId: runtimePlanItemId,
    workspace, assignment: flashcardDeckBoss.assignment,
    onItemOpened: () => setChosen(null),
    onFinished: r => finish.current(r),
  });
  const { submitResult, hasSubmitted } = usePrimitiveEvaluation<FlashcardDeckMetrics>({
    primitiveType: 'flashcard-deck', instanceId, skillId: data.skillId, subskillId: data.subskillId,
    objectiveId: data.objectiveId, exhibitId: data.exhibitId, onSubmit: data.onEvaluationSubmit,
  });
  const item = items[progress.currentIndex] ?? null;
  const card = item?.card ?? null;
  const pictureWord = (c: FlashcardItem | null | undefined): PictureWord[] => (preReader && c?.cardEmoji ? [{ word: c.term.toLowerCase(), emoji: c.cardEmoji }] : []);
  const pictures = useActivityPictures(instanceId, (item?.choices ?? []).flatMap(pictureWord), data.cards.flatMap(pictureWord));
  const open = !!item && progress.canAttempt !== false && chosen === null;
  // Only a right tap turns the card over: a wrong one would show the answer before Try again.
  const turned = !!chosen && chosen.id === card?.id;

  const choose = (c: FlashcardItem) => {
    if (!open || !item) return;
    const correct = c.id === item.card.id;
    setChosen(c);
    answers.current.push({ cardId: item.card.id, term: item.card.term, chosenId: c.id, correct,
      attempt: answers.current.filter(a => a.cardId === item.card.id).length + 1 });
    if (correct) SoundManager.playCorrect(); else SoundManager.playIncorrect();
    progress.commitCheck(describeFlashcard(item, c), correct, flashcardMiss(item, c));
  };

  finish.current = result => {
    if (hasSubmitted || progress.recordsEvaluation === false) return;
    const all = answers.current, firsts = all.filter(a => a.attempt === 1);
    const firstTryCorrect = firsts.filter(a => a.correct).length;
    const missed = new Set(firsts.filter(a => !a.correct).map(a => a.cardId));
    const rightOnReturn = new Set(all.filter(a => a.attempt > 1 && a.correct && missed.has(a.cardId)).map(a => a.cardId)).size;
    submitResult(result.passed, result.accuracy, {
      type: 'flashcard-deck', totalCards: items.length, firstTryCorrect, missedCards: missed.size, rightOnReturn, answers: all,
    }, { challengeResults: result.outcomes, learningResponses: result.learningResponses,
      teachingAttempts: result.teachingAttempts, assistanceProvenance: result.assistanceProvenance },
    undefined, result.diagnosisEvidence);
  };

  useLayoutEffect(() => {
    if (!item) return;
    workspace.current = { ...flashcardScene(item, chosen) };
  });

  if (!item || !card) return null;
  const stateOf = (c: FlashcardItem) => (c.id !== chosen?.id ? (turned ? 'dimmed' : 'idle') : turned ? 'correct' : 'incorrect');

  return (
    <div className={`mx-auto flex w-full max-w-2xl flex-col items-center gap-6 px-6 py-8 ${className}`} data-flashcard-surface={item.id}>
      <div className="flex gap-2" aria-hidden="true">
        {items.map((it, i) => <span key={it.id} className={`h-1.5 w-8 rounded-full ${i < progress.currentIndex ? 'bg-emerald-400' : i === progress.currentIndex ? 'bg-indigo-300' : 'bg-slate-700'}`} />)}
      </div>
      <PipDock />
      <PipWorkspace className="flex w-full flex-col items-center gap-6">
        {/* The card: the question on the front, the real meaning on the back. It turns only when answered. */}
        <div className="relative h-64 w-full max-w-md" style={{ perspective: '1000px' }} data-testid="flashcard">
          <div className="relative h-full w-full transition-all duration-500"
            style={{ transformStyle: 'preserve-3d', transform: turned ? 'rotateY(180deg)' : 'rotateY(0deg)' }}>
            <div className="absolute flex h-full w-full flex-col items-center justify-center rounded-2xl border border-white/20 bg-white/10 p-8 text-white shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] backdrop-blur-xl"
              style={{ backfaceVisibility: 'hidden' }} aria-hidden={turned}>
              {preReader ? <span className="text-7xl text-indigo-200/60" aria-label="A card to guess">?</span> : (
                <>
                  {card.category && <span className="absolute right-4 top-4 rounded-full border border-indigo-200/20 px-2 py-1 text-xs font-bold uppercase tracking-wider text-indigo-200/70">{card.category}</span>}
                  <h2 className="select-none text-center text-3xl font-bold leading-tight drop-shadow-md">{card.term}</h2>
                  <p className="absolute bottom-6 text-sm font-medium text-indigo-200/70">What does it mean?</p>
                </>
              )}
            </div>
            <div className="absolute flex h-full w-full flex-col items-center justify-center gap-4 rounded-2xl border border-indigo-400/30 bg-indigo-950 p-8 text-center text-white shadow-[0_8px_32px_0_rgba(0,0,0,0.36)]"
              style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }} aria-hidden={!turned}>
              {preReader ? (
                <>
                  <LuminaPicture set={pictures} word={card.term.toLowerCase()} emoji={card.cardEmoji || '⭐'} emojiSize="text-5xl" className="h-24 w-32" moves={turned && 'by-itself'} />
                  <span className="text-2xl font-bold">{card.term}</span>
                </>
              ) : (
                <>
                  <span className="text-xl font-bold text-indigo-200">{card.term}</span>
                  <p className="select-none text-2xl font-medium leading-snug drop-shadow-sm">{card.definition}</p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* The choices: tappable until one is chosen, even while the tutor talks. */}
        <div className={preReader ? 'grid w-full max-w-lg grid-cols-3 gap-4' : 'flex w-full max-w-md flex-col gap-3'} role="group" aria-label="Choices">
          {item.choices.map((c, i) => (
            <LuminaAnswerChoice key={c.id} data-pip-object={flashcardTarget(i)} data-choice={c.id} state={stateOf(c)} disabled={!open}
              onClick={() => choose(c)} aria-label={preReader ? `Picture ${i + 1}` : c.definition}
              className={preReader ? 'flex min-h-32 items-center justify-center p-3' : 'p-4 text-base text-slate-100'}>
              {preReader
                ? <LuminaPicture set={pictures} word={c.term.toLowerCase()} emoji={c.cardEmoji || '⭐'} emojiSize="text-6xl" className="h-24 w-24" />
                : c.definition}
            </LuminaAnswerChoice>
          ))}
        </div>
      </PipWorkspace>
    </div>
  );
};

/** Taught only on the shared tutor/JEV workspace (its boss: `flashcardDeck.boss.ts`). */
const FlashcardDeck = withWorkspaceOnly<FlashcardDeckProps>('flashcard-deck', FlashcardSurface, props => props.data.title || 'Flashcards');
export default FlashcardDeck;
