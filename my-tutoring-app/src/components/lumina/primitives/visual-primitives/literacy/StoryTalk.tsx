'use client';

/**
 * StoryTalk, taught on the shared teaching workspace only (the boss: `storyTalk.card.ts` + `storyTalk.boss.ts`). A
 * mount with no tutor shows the shared "needs the tutor" card (`withWorkspaceOnly`).
 *
 * WHAT THE CHILD DOES. The tutor reads a short story aloud and asks one question; the child says the answer (who or
 * what, how someone felt, or why) and the tutor judges it against the key. Moving on is the tutor's.
 *
 * ANSWER-LEAK RULE. The story is audio only while the child answers: for two of three modes it states the answer. It
 * prints with the answer picture after credit (`revealHeld`). The question, gated answer-free, is the only text shown.
 * Cue-era lines and the content gates live in `storyTalkScript.ts`; nothing in this file writes a spoken line.
 */

import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  LuminaBadge, LuminaCard, LuminaCardContent, LuminaCardHeader, LuminaCardTitle, LuminaChallengeCounter, LuminaReadAloudGlyph, LuminaDrawn,
} from '../../../ui';
import { drawnSet } from '../../../things/things';
import { usePrimitiveEvaluation, type PrimitiveEvaluationResult } from '../../../evaluation';
import type { StoryTalkMetrics } from '../../../evaluation/types';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { useWorkspaceRunner, type TeachingEvaluationResult } from '../../../components/live-activity/runtime/useWorkspaceRunner';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import { SoundManager } from '../../../utils/SoundManager';
import PhaseSummaryPanel, { type PhaseResult } from '../../../components/PhaseSummaryPanel';
import { phaseResultsFromSummary, practiceScore } from '../../../hooks/usePhaseResults';
import { hearStoryRequest, itemsFromChallenges, type StoryTalkItem } from './storyTalkScript';
import { storyTalkBoss } from './storyTalk.boss';

// ============================================================================
// Data Types (Single Source of Truth)
// ============================================================================

// Comprehension task identities, all now sharing the "listen → SAY the answer"
// surface. who_what_where = literal recall (answer stated in the story);
// feeling_check = emotion inference (feeling never stated); why_because = causal
// inference. (first_next_last needs a sequencing render; retell needs a
// connected-text judge — both remain deferred.)
export type StoryTalkChallengeType = 'who_what_where' | 'feeling_check' | 'why_because';

export interface StoryTalkOption {
  /** The single picturable word (e.g. "squirrel"). */
  word: string;
  /** Emoji picture of the word (🐿️). */
  emoji: string;
}

export interface StoryTalkChallenge {
  id: string;
  type: StoryTalkChallengeType;
  /** Kid-friendly title for the mini-story ("Milo's Acorn"). Suppressed by the
   *  build gate when it names the answer. */
  storyTitle: string;
  /**
   * 3-5 short sentences the TUTOR READS ALOUD. This is a listening task: the
   * story text is NEVER shown while the student is answering (for two of three
   * modes it contains the answer verbatim). It surfaces on the tutor's affirm.
   */
  story: string;
  /** The comprehension question ("Who hid the acorn?"). MUST NOT contain the answer. */
  question: string;
  /** The correct single-word answer ("squirrel") — SPOKEN by the child. */
  answer: string;
  /** Emoji picture of the answer. Reveal-on-affirm only. */
  answerEmoji: string;
  /**
   * The answer once + 3 same-category distractors.
   *
   * NOT AN ANSWER MENU — the DI port deleted the picture grid, and nothing on
   * screen or in a cue can reach this array. It survives for two jobs: it makes
   * the generator commit to what a fair near miss WOULD be (which measurably
   * improves the answer it picks), and the judged-loop harness drives one of
   * those distractors as the signature wrong answer.
   */
  options: StoryTalkOption[];
}

export interface StoryTalkData {
  title: string;
  description: string;
  /** Session-level mode. */
  challengeType: StoryTalkChallengeType;
  /** 3-6 challenges. REQUIRED — built by the generator's story orchestrator. */
  challenges: StoryTalkChallenge[];
  gradeLevel?: string;

  // Evaluation props (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<StoryTalkMetrics>) => void;
}

interface StoryTalkProps {
  data: StoryTalkData;
  className?: string;
  runtimePlanItemId?: string;
  runtimeEvalMode?: string;
}

// ============================================================================
// Constants
// ============================================================================

/** Narrowed to what the summary panel accepts, because the same accent drives
 *  both the badge and the phase rows and `LuminaAccent` is the wider set. */
type StoryTalkAccent = NonNullable<PhaseResult['accentColor']>;

const MODE_META: Record<
  StoryTalkChallengeType,
  { label: string; icon: string; accent: StoryTalkAccent }
> = {
  who_what_where: { label: 'Listen & Tell', icon: '👂', accent: 'emerald' },
  feeling_check: { label: 'How Did They Feel?', icon: '💗', accent: 'pink' },
  why_because: { label: 'Why Did It Happen?', icon: '🤔', accent: 'amber' },
};

// ============================================================================
// Component
// ============================================================================

const StoryTalkSurface: React.FC<StoryTalkProps> = ({ data, className, runtimePlanItemId }) => {
  const { title, challenges = [], instanceId, skillId, subskillId, objectiveId, exhibitId, onEvaluationSubmit } = data;
  const workspace = useRef<TeachingWorkspace | null>(null);
  const stableInstanceIdRef = useRef(instanceId || `story-talk-${Date.now()}`);
  const resolvedInstanceId = instanceId || stableInstanceIdRef.current;
  /** Build gates drop what cannot be asked. */
  const items = useMemo<StoryTalkItem[]>(() => itemsFromChallenges(challenges), [challenges]);
  const [revealed, setRevealed] = useState<StoryTalkItem | null>(null);

  const evaluation = usePrimitiveEvaluation<StoryTalkMetrics>({
    primitiveType: 'story-talk', instanceId: resolvedInstanceId, skillId, subskillId, objectiveId, exhibitId,
    onSubmit: onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  const finish = (summary: TeachingEvaluationResult) => {
    const total = items.length;
    const metrics: StoryTalkMetrics = {
      type: 'story-talk', challengeType: data.challengeType, totalChallenges: total, correctCount: summary.solvedCount,
      attemptsCount: summary.attemptsCount, firstTryCount: summary.firstTryCount, hintsViewed: 0,
      overallAccuracy: summary.accuracy, averageAttemptsPerChallenge: total > 0 ? summary.attemptsCount / total : 0,
      // Every solved story here was solved out loud; there is no other path.
      voiceAnswerCount: summary.solvedCount,
    };
    evaluation.submitResult(summary.passed, summary.accuracy, metrics,
      { challengeResults: summary.outcomes, learningResponses: summary.learningResponses,
        ...(summary.teachingAttempts ? { teachingAttempts: summary.teachingAttempts, assistanceProvenance: summary.assistanceProvenance } : {}) },
      undefined, summary.diagnosisEvidence);
  };

  const runner = useWorkspaceRunner<StoryTalkItem>({
    primitiveId: 'story-talk', assignment: storyTalkBoss.assignment, items, workspace, objectiveId,
    planItemId: runtimePlanItemId, instanceId: resolvedInstanceId, onFinished: finish, onAffirmed: setRevealed,
  });
  const currentItem = runner.currentItem;
  /** The credited story whose reveal is still on screen. `revealHeld`, never `currentSolved`. */
  const revealItem = runner.revealHeld && revealed?.id === currentItem?.id ? revealed : null;
  const showSummary = evaluation.hasSubmitted || !!runner.practiceSummary;
  const modeMeta = MODE_META[currentItem?.mode ?? 'who_what_where'];

  // What the tutor and the observer are shown. Never the story text: it holds the answer.
  useLayoutEffect(() => {
    if (!currentItem) return;
    workspace.current = {
      objects: [],
      facts: {
        kind: modeMeta.label,
        onScreen: revealItem ? 'the story printed, with a picture of the answer' : 'a listening card (the story is not printed) and the question',
        question: currentItem.question,
        constraints: 'answered out loud with one word; the learner may tap the speaker to hear the story again',
        reader: 'the learner may not read',
      },
    };
  });

  const { requestHear } = runner;
  const hearStory = useCallback(() => {
    if (!currentItem) return;
    SoundManager.tap();
    requestHear(hearStoryRequest(currentItem));
  }, [requestHear, currentItem]);

  const phaseResults = useMemo<PhaseResult[]>(() => {
    if (!runner.practiceSummary) return [];
    return phaseResultsFromSummary(items, runner.practiceSummary, item => ({
      label: MODE_META[item.mode].label, icon: MODE_META[item.mode].icon, accentColor: MODE_META[item.mode].accent,
    }));
  }, [runner.practiceSummary, items]);

  if (items.length === 0) {
    return (
      <LuminaCard className={className}>
        <LuminaCardContent className="p-8 text-center text-slate-400">These stories are still being written. Try generating them again.</LuminaCardContent>
      </LuminaCard>
    );
  }

  return (
    <LuminaCard className={className}>
      <LuminaCardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <LuminaCardTitle className="text-lg">{title}</LuminaCardTitle>
          {!showSummary && <LuminaBadge accent={modeMeta.accent} className="text-xs">{modeMeta.icon} {modeMeta.label}</LuminaBadge>}
        </div>
      </LuminaCardHeader>
      <LuminaCardContent className="space-y-4">
        {!showSummary && currentItem && (
          <>
            <div className="flex items-center justify-center gap-4">
              <LuminaChallengeCounter current={Math.min(runner.currentIndex + 1, items.length)} total={items.length} variant="dots" />
            </div>
            <PipDock />
            <PipWorkspace className="space-y-4">
              <div className="flex flex-col items-center gap-3">
                {/* The listening card: tap it to hear the story again. The story prints only after credit. */}
                <button type="button" onClick={hearStory} disabled={!runner.running} data-testid="hear-story" data-pip-object="card"
                  aria-label="Hear the story again"
                  className={`w-full max-w-md rounded-2xl border-2 px-8 py-6 text-center transition-colors disabled:cursor-default ${revealItem
                    ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-white/10 bg-slate-900/40 hover:bg-slate-800/50'}`}>
                  {currentItem.displayTitle && (
                    <div className="mb-1 font-mono text-xs uppercase tracking-wide text-slate-400">{currentItem.displayTitle}</div>
                  )}
                  {revealItem ? (
                    <div data-testid="story-reveal">
                      <p className="mt-2 text-base leading-relaxed text-slate-100">{revealItem.story}</p>
                      <div className="mt-4 flex items-center justify-center gap-2">
                        <span className="text-4xl"><LuminaDrawn set={drawnSet([revealItem.answerEmoji])} emoji={revealItem.answerEmoji} grow={1.4} moves /></span>
                        <span className="text-lg font-semibold text-emerald-200">{revealItem.answer}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-1 flex flex-col items-center gap-2" aria-hidden>
                      <LuminaReadAloudGlyph size={48} speaking={runner.tutorSpeaking} />
                      <span className="text-xs text-slate-500">Tap to hear the story again</span>
                    </div>
                  )}
                </button>
                {/* The question is gated answer-free, so it is the only text safe to print. */}
                <p className="text-center text-lg font-semibold text-slate-200">{currentItem.question}</p>
              </div>
            </PipWorkspace>
          </>
        )}
        {showSummary && (
          <PhaseSummaryPanel phases={phaseResults}
            overallScore={practiceScore(runner.practiceSummary) ?? (evaluation.submittedResult?.score ?? runner.teachingResult?.accuracy)}
            durationMs={evaluation.elapsedMs} heading="Story Time Complete!" celebrationMessage="Great listening: you told me every answer out loud!" />
        )}
      </LuminaCardContent>
    </LuminaCard>
  );
};

// The teaching workspace is the only path: an unbound mount shows the "needs the tutor" card.
const StoryTalk = withWorkspaceOnly<StoryTalkProps>('story-talk', StoryTalkSurface, props => props.data.title);

export default StoryTalk;
