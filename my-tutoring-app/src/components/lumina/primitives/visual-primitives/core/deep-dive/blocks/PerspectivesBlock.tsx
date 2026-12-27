'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { useCheckWhenDone } from '../../../../../hooks/useCheckWhenDone';
import type { PerspectivesBlockData } from '../types';
import BlockWrapper from './BlockWrapper';
import {
  LuminaAnswerChoice,
  LuminaFeedbackCard,
  type AnswerChoiceState, LuminaMathText } from '../../../../../ui';
import { SoundManager } from '../../../../../utils/SoundManager';
import BlockTutorHelp from './BlockTutorHelp';

interface PerspectivesBlockProps {
  data: PerspectivesBlockData;
  index: number;
  /** Called when the student submits an answer (only fires when comprehension is present) */
  onAnswer?: (blockId: string, correct: boolean, attempts: number) => void;
  /** On the tutor workspace: every check reports here, the block never shows the answer itself, and the host owns Try again. */
  onAttempt?: (correct: boolean, work: string) => void;
  /** Whether the block has already been answered (from parent state) */
  answered?: boolean;
  /** Bridge to the DeepDive live tutor for a contextual, answer-free hint */
  onAskTutor?: (message: string) => void;
}

const PerspectivesBlock: React.FC<PerspectivesBlockProps> = ({
  data,
  index,
  onAnswer,
  onAttempt,
  answered: answeredProp,
  onAskTutor,
}) => {
  const { perspectives, eventDescription, comprehension, label } = data;

  const [activeId, setActiveId] = useState<string>(perspectives[0]?.id ?? '');
  const [viewedIds, setViewedIds] = useState<Set<string>>(
    () => new Set(perspectives[0]?.id ? [perspectives[0].id] : []),
  );

  const [selectedIndex, setSelectedIndex] = useState<number | null>(answeredProp ? data.comprehension?.correctIndex ?? null : null);
  const [attempts, setAttempts] = useState(0);
  const [answered, setAnswered] = useState(answeredProp ?? false);
  const [showExplanation, setShowExplanation] = useState(answeredProp ?? false);

  const activePerspective = useMemo(
    () => perspectives.find((p) => p.id === activeId) ?? perspectives[0],
    [perspectives, activeId],
  );

  const selectPerspective = useCallback((id: string) => {
    setActiveId(id);
    setViewedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const minPerspectivesViewed = 2;
  const enoughViewed = viewedIds.size >= Math.min(minPerspectivesViewed, perspectives.length);
  const remainingToView = Math.max(0, Math.min(minPerspectivesViewed, perspectives.length) - viewedIds.size);

  const handleSelect = useCallback(
    (optionIndex: number) => {
      if (answered) return;
      SoundManager.select();
      setSelectedIndex(optionIndex);
    },
    [answered],
  );

  const handleSubmit = useCallback(() => {
    if (!comprehension || selectedIndex === null || answered) return;
    const newAttempts = attempts + 1;
    setAttempts(newAttempts);

    onAttempt?.(selectedIndex === comprehension.correctIndex, `Chose "${comprehension.options[selectedIndex]}"`);
    if (selectedIndex === comprehension.correctIndex) {
      SoundManager.playCorrect();
      setAnswered(true);
      setShowExplanation(true);
      onAnswer?.(data.id, true, newAttempts);
    } else if (!onAttempt && newAttempts >= 2) {
      SoundManager.playIncorrect();
      setAnswered(true);
      setShowExplanation(true);
      setSelectedIndex(comprehension.correctIndex);
      onAnswer?.(data.id, false, newAttempts);
    } else {
      SoundManager.playIncorrect();
      setSelectedIndex(null);
    }
  }, [comprehension, selectedIndex, answered, attempts, onAnswer, onAttempt, data.id]);
  // A tapped choice is the answer: it checks itself, with no Check button to press (PRINCIPLES.md 2).
  useCheckWhenDone({ work: selectedIndex, finished: selectedIndex !== null, judgeWrong: true, closed: answered || !enoughViewed, check: handleSubmit });

  if (perspectives.length === 0 || !activePerspective) {
    return (
      <BlockWrapper label={label} index={index} accent="rose" variant="default">
        <p className="text-sm text-slate-500 italic">No perspectives provided.</p>
      </BlockWrapper>
    );
  }

  const wasCorrect = comprehension !== undefined && selectedIndex === comprehension.correctIndex;

  return (
    <BlockWrapper label={label} index={index} accent="rose" variant="default">
      <div className="space-y-5">
        {/* Shared event framing */}
        <div className="rounded-xl bg-rose-500/5 border border-rose-500/15 px-4 py-3">
          <div className="text-[10px] font-mono uppercase tracking-widest text-rose-300/60 mb-1">
            The event
          </div>
          <p className="text-sm text-slate-200 leading-relaxed"><LuminaMathText text={eventDescription} /></p>
        </div>

        {/* Perspective tabs */}
        <div className="flex flex-wrap gap-2">
          {perspectives.map((p) => {
            const isActive = p.id === activeId;
            const isViewed = viewedIds.has(p.id);
            return (
              <button
                key={p.id}
                onClick={() => selectPerspective(p.id)}
                className={[
                  'group relative px-3 py-2 rounded-lg border text-left transition-all',
                  isActive
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-100'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-white/20',
                ].join(' ')}
              >
                <div className="text-sm font-medium leading-tight">{p.name}</div>
                <div className={`text-[11px] leading-tight ${isActive ? 'text-rose-200/80' : 'text-slate-500'}`}>
                  {p.role}
                </div>
                {isViewed && !isActive && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400/70" />
                )}
              </button>
            );
          })}
        </div>

        {/* Active perspective narrative */}
        <div className="rounded-xl bg-slate-950/40 border border-white/10 p-5">
          <div className="flex items-baseline justify-between gap-3 mb-3">
            <div>
              <h4 className="text-base font-medium text-slate-100 leading-tight">
                {activePerspective.name}
              </h4>
              <p className="text-xs text-rose-300/80 mt-0.5">{activePerspective.role}</p>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-600">
              In their words
            </span>
          </div>

          <div className="space-y-3 border-l-2 border-rose-400/30 pl-4">
            {activePerspective.narrative.map((para, i) => (
              <p key={i} className="text-sm text-slate-300 leading-relaxed italic">
                &ldquo;<LuminaMathText text={para} />&rdquo;
              </p>
            ))}
          </div>
        </div>

        {/* Comprehension question (gated on viewing >=2 perspectives) */}
        {comprehension && (
          <div className="space-y-3 pt-2">
            {!enoughViewed && !answered && (
              <div className="text-xs text-slate-500 italic px-1">
                Read at least {Math.min(minPerspectivesViewed, perspectives.length)} perspectives
                to unlock the question
                {remainingToView > 0 && ` — ${remainingToView} more to go`}.
              </div>
            )}

            <div
              className={[
                'rounded-xl border p-4 space-y-3 transition-opacity',
                enoughViewed || answered
                  ? 'bg-amber-500/5 border-amber-500/20 opacity-100'
                  : 'bg-white/5 border-white/10 opacity-50 pointer-events-none',
              ].join(' ')}
            >
              <p className="text-sm font-medium text-slate-100 leading-relaxed">
                <LuminaMathText text={comprehension.question} />
              </p>

              <div className="space-y-2">
                {comprehension.options.map((option, i) => {
                  let state: AnswerChoiceState;
                  if (!answered) {
                    state = i === selectedIndex ? 'selected' : 'idle';
                  } else if (i === comprehension.correctIndex) {
                    state = 'correct';
                  } else if (i === selectedIndex) {
                    state = 'incorrect';
                  } else {
                    state = 'dimmed';
                  }

                  return (
                    <LuminaAnswerChoice
                      key={i}
                      aria-label={comprehension.options[i]}
                      state={state}
                      disabled={answered || !enoughViewed}
                      onClick={() => handleSelect(i)}
                      className="p-2.5 text-sm"
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex-shrink-0 w-5 h-5 rounded-full border border-current flex items-center justify-center text-[10px] font-mono">
                          {String.fromCharCode(65 + i)}
                        </span>
                        <LuminaMathText text={option} />
                      </span>
                    </LuminaAnswerChoice>
                  );
                })}
              </div>

              {!answered && (
                <div className="flex flex-wrap items-center gap-3">
                  {enoughViewed && (
                    <BlockTutorHelp
                      onAskTutor={onAskTutor}
                      message={`[STUDENT_HELP_REQUEST] The student is answering a comprehension question after reading multiple perspectives on: "${eventDescription}". Question: "${comprehension.question}". Options: ${comprehension.options.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join('; ')}. The correct answer is "${comprehension.options[comprehension.correctIndex]}". Guide them to weigh the perspectives — do NOT reveal or name the correct option.`}
                    />
                  )}
                </div>
              )}

              {showExplanation && (
                <div className="space-y-1">
                  <LuminaFeedbackCard
                    status={wasCorrect ? 'correct' : 'incorrect'}
                    label={
                      wasCorrect
                        ? attempts === 1 ? 'Correct!' : 'Correct (2nd try)'
                        : 'Answer revealed'
                    }
                  >
                    <LuminaMathText text={comprehension.explanation} />
                  </LuminaFeedbackCard>
                  <p className="text-xs text-slate-500 px-1">
                    {attempts} {attempts === 1 ? 'attempt' : 'attempts'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </BlockWrapper>
  );
};

export default PerspectivesBlock;
