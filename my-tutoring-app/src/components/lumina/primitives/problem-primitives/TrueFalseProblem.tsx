'use client';

import React, { useState } from 'react';
import { useCheckWhenDone } from '../../hooks/useCheckWhenDone';
import { TrueFalseProblemData, VisualObjectCollection, VisualComparisonData, LetterTracingData, LetterPictureData, AlphabetSequenceData, RhymingPairsData, SightWordCardData, SoundSortData } from '../../types';
import { ObjectCollection, ComparisonPanel, LetterPicture, AlphabetSequence, RhymingPairs, SightWordCard, SoundSort } from '../visual-primitives';
import { LetterTracing } from '../LetterTracing';
import { InsetRenderer } from './insets';
import { SoundManager } from '../../utils/SoundManager';
import {
  usePrimitiveEvaluation,
  type TrueFalseMetrics,
  type PrimitiveEvaluationResult,
} from '../../evaluation';
// Eval-loop chrome from the Lumina UI kit (see lumina/ui/index.ts for the full list).
import {
  LuminaAnswerChoice,
  LuminaFeedbackCard,
  LuminaActionButton,
  type AnswerChoiceState,
} from '../../ui';

/**
 * True/False Problem Component — the TAP surface (DI off).
 *
 * VOICE LIVES IN THE JUDGED LOOP NOW (qa/di/BACKLOG.md item 23 slice 2): when
 * the DI modality is on, KnowledgeCheck's judged surface asks this statement
 * aloud and the child SAYS "true"/"false" — this component never mounts. The
 * interim per-problem voice chrome that used to live here (a mic orb beside
 * the Verify button, with its own capture hook and viewport gating) is
 * deleted, not hidden: a mic orb beside a tap surface was the voice-mode fork
 * the judged family removes on every port.
 *
 * EVALUATION INTEGRATION:
 * - Tracks student responses and performance on true/false questions
 * - Submits evaluation metrics on answer submission
 * - Supports competency tracking via skillId/subskillId/objectiveId
 * - Enables retry mechanism with resetAttempt
 *
 * UI: answer FSM, feedback banner, and action buttons come from the Lumina UI
 * kit (LuminaAnswerChoice / LuminaFeedbackCard / LuminaActionButton). The
 * statement and embedded visual are the bespoke "painting" and stay custom.
 */

interface TrueFalseProblemProps {
  data: TrueFalseProblemData;
}

export const TrueFalseProblem: React.FC<TrueFalseProblemProps> = ({ data }) => {
  const [selectedAnswer, setSelectedAnswer] = useState<boolean | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Destructure evaluation props
  const {
    instanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    onEvaluationSubmit,
  } = data;

  // Initialize evaluation hook
  const {
    submitResult: submitEvaluation,
    hasSubmitted: hasSubmittedEvaluation,
    resetAttempt: resetEvaluationAttempt,
  } = usePrimitiveEvaluation<TrueFalseMetrics>({
    primitiveType: 'knowledge-check',
    localOnly: (data as { localOnly?: boolean }).localOnly === true,
    instanceId: instanceId || `true-false-${data.id}-${Date.now()}`,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    contentSubject: data.subject,
    onSubmit: onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  const handleSelect = (answer: boolean) => {
    if (isSubmitted) return;
    SoundManager.select();
    setSelectedAnswer(answer);
  };

  const handleSubmit = () => {
    if (selectedAnswer === null || hasSubmittedEvaluation) return;

    setIsSubmitted(true);

    const isCorrect = selectedAnswer === data.correct;

    const metrics: TrueFalseMetrics = {
      type: 'true-false',
      isCorrect,
      selectedAnswer,
      correctAnswer: data.correct,
    };

    submitEvaluation(
      isCorrect,
      isCorrect ? 100 : 0,
      metrics,
      {
        studentWork: {
          selectedAnswer,
          statement: data.statement,
        },
      }
    );
  };
  // A tapped choice is the answer: it checks itself, with no Check button to press (PRINCIPLES.md 2).
  useCheckWhenDone({ work: selectedAnswer, finished: selectedAnswer !== null, judgeWrong: true, closed: isSubmitted || hasSubmittedEvaluation, check: handleSubmit });

  const handleReset = () => {
    setSelectedAnswer(null);
    setIsSubmitted(false);
    resetEvaluationAttempt();
  };

  const isCorrect = selectedAnswer === data.correct;

  // Answer-option state machine: which visual state each button is in.
  const choiceState = (value: boolean): AnswerChoiceState => {
    if (!isSubmitted) {
      return selectedAnswer === value ? 'selected' : 'idle';
    }
    return value === data.correct
      ? 'correct'
      : selectedAnswer === value
        ? 'incorrect'
        : 'dimmed';
  };

  return (
    <div className="w-full">
      {/* Statement */}
      <h3 className="text-2xl md:text-3xl font-bold text-white mb-8 leading-tight">
        {data.statement}
      </h3>

      {/* Visual Primitive (if present) */}
      {data.visual && (
        <div className="mb-8">
          {data.visual.type === 'object-collection' && (
            <ObjectCollection data={data.visual.data as VisualObjectCollection} />
          )}
          {data.visual.type === 'comparison-panel' && (
            <ComparisonPanel data={data.visual.data as VisualComparisonData} />
          )}
          {data.visual.type === 'letter-tracing' && (
            <LetterTracing data={data.visual.data as LetterTracingData} />
          )}
          {data.visual.type === 'letter-picture' && (
            <LetterPicture data={data.visual.data as LetterPictureData} />
          )}
          {data.visual.type === 'alphabet-sequence' && (
            <AlphabetSequence data={data.visual.data as AlphabetSequenceData} />
          )}
          {data.visual.type === 'rhyming-pairs' && (
            <RhymingPairs data={data.visual.data as RhymingPairsData} />
          )}
          {data.visual.type === 'sight-word-card' && (
            <SightWordCard data={data.visual.data as SightWordCardData} />
          )}
          {data.visual.type === 'sound-sort' && (
            <SoundSort data={data.visual.data as SoundSortData} />
          )}
        </div>
      )}

      {/* Inset (rich inline content) */}
      {data.inset && <InsetRenderer inset={data.inset} />}

      {/* True/False Buttons — LuminaAnswerChoice FSM (renders its own ✓ on correct) */}
      <div className="grid grid-cols-2 gap-4 mb-8 max-w-md mx-auto">
        {[
          { value: true, label: 'True', icon: '✓' },
          { value: false, label: 'False', icon: '✗' },
        ].map(({ value, label, icon }) => (
          <LuminaAnswerChoice
            key={label}
            state={choiceState(value)}
            disabled={isSubmitted}
            onClick={() => handleSelect(value)}
          >
            <div className="flex flex-col items-center gap-3">
              <span className="text-4xl">{icon}</span>
              <span className="text-xl font-bold">{label}</span>
            </div>
          </LuminaAnswerChoice>
        ))}
      </div>

      {/* Action Area */}
      <div className="flex flex-col items-center">
        {isSubmitted && (
          <div className="w-full space-y-4">
            <LuminaFeedbackCard
              status={isCorrect ? 'correct' : 'insight'}
              label={isCorrect ? 'Correct Analysis' : undefined}
              teachingNote={data.teachingNote}
            >
              {data.rationale}
            </LuminaFeedbackCard>
            <LuminaActionButton action="retry" onClick={handleReset} />
          </div>
        )}
      </div>
    </div>
  );
};
