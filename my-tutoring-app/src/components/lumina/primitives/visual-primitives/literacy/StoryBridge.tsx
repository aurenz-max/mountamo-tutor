'use client';

/**
 * Story Bridge — Kindergarten comparison across two illustrated read-alouds.
 * The same two stories stay on screen for every task in a session. Before a
 * verdict the stage shows only accessible picture references and names; after
 * the verdict it places one evidence excerpt from each story side by side.
 *
 * Taught on the shared teaching workspace only (the boss: `storyBridge.card.ts` +
 * `storyBridge.boss.ts`). Taps are checked by the activity; spoken comparisons are judged
 * by the tutor against a meaning key; the runtime owns progression. A mount with no tutor
 * shows the shared "needs the tutor" card (`withWorkspaceOnly`).
 */

import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  LuminaBadge, LuminaCard, LuminaCardContent, LuminaCardHeader, LuminaCardTitle,
  LuminaChallengeCounter, LuminaPanel, LuminaReadAloudGlyph, answerStateClass,
  LuminaDrawnSvg, LuminaStage, storyPlaceFor,
  type AnswerChoiceState,
  LuminaDrawn,
} from '../../../ui';
import { drawnSet } from '../../../things/things';
import { usePrimitiveEvaluation, type PrimitiveEvaluationResult } from '../../../evaluation';
import type { StoryBridgeMetrics } from '../../../evaluation/types';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { commitGesture, useWorkspaceRunner, type TeachingEvaluationResult }
  from '../../../components/live-activity/runtime/useWorkspaceRunner';
import { leverScene } from '../../../components/live-activity/bossLevers';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import { judgedAnswerMix } from '../../../hooks/judgedScriptContract';
import { phaseResultsFromSummary, type PhaseConfig, practiceScore } from '../../../hooks/usePhaseResults';
import PhaseSummaryPanel, { type PhaseResult } from '../../../components/PhaseSummaryPanel';
import {
  describeStoryBridgeTap, evidenceFor, hearStoriesRequest, storyBridgeMiss, storyBridgeScene, type StoryBridgeItem,
} from './storyBridgeDomain';
import { storyBridgeBoss, storyBridgeItems } from './storyBridge.boss';
import {
  ANCHOR_LEVER, ASK_SIGN_LEVER, FRIENDS_LEVER, SETTING_LEVER, STORY_BRIDGE_LEVERS, TIMELINE_LEVER, TWO_IDEAS_LEVER,
  TWO_QUESTIONS_LEVER, askSign,
} from './storyBridgeLevers';

export type StoryBridgeChallengeType =
  | 'match_character'
  | 'match_setting'
  | 'say_alike'
  | 'say_different'
  | 'venn_place'
  | 'sequence_two'
  | 'main_idea_compare';

export type StoryBridgeRelation = 'same' | 'different';
export type StoryBridgeVennRegion = 'story_a' | 'both' | 'story_b';

export interface StoryBridgeCharacter {
  id: string;
  name: string;
  emoji: string;
  /** Picture for this character's event; the evidence sentence stays hidden. */
  eventEmoji: string;
  sentence: string;
  /** Name-free clause true of this character but not their paired character. */
  uniqueDetail: string;
}

export interface StoryBridgeStory {
  id: string;
  title: string;
  sceneEmoji: string;
  setting: string;
  opening: string;
  closing: string;
  mainIdea: string;
  /** Three chronological main events, carried by the character records. */
  characters: StoryBridgeCharacter[];
}

export interface StoryBridgeChallenge {
  id: string;
  type: StoryBridgeChallengeType;
  pairId: string;
  storyAId: string;
  storyBId: string;
  anchorStoryId?: string;
  anchorCharacterId?: string;
  targetStoryId?: string;
  targetCharacterId?: string;
  sharedBehavior?: string;
  comparisonSummary?: string;
  relation?: StoryBridgeRelation;
  settingFocus?: 'place';
  vennDetail?: string;
  vennRegion?: StoryBridgeVennRegion;
  anchorEventIndex?: number;
  targetEventIndex?: number;
}

export interface StoryBridgeData {
  title: string;
  description: string;
  gradeLevel?: string;
  challengeType: StoryBridgeChallengeType | 'mixed';
  stories: StoryBridgeStory[];
  challenges: StoryBridgeChallenge[];
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<StoryBridgeMetrics>) => void;
}

interface StoryBridgeProps {
  data: StoryBridgeData;
  className?: string;
  runtimePlanItemId?: string;
  /** The RESOLVED plan mode, kept exactly as mounted. */
  runtimeEvalMode?: string;
}

const PHASE_CONFIG: Record<StoryBridgeChallengeType, PhaseConfig> = {
  match_character: { label: 'Match Characters', icon: '🌉', accentColor: 'cyan' },
  match_setting: { label: 'Compare Settings', icon: '🏞️', accentColor: 'amber' },
  say_alike: { label: 'Say How Alike', icon: '🟰', accentColor: 'emerald' },
  say_different: { label: 'Say How Different', icon: '↔️', accentColor: 'purple' },
  venn_place: { label: 'Venn Diagram', icon: '⭕', accentColor: 'pink' },
  sequence_two: { label: 'Compare Events', icon: '🧩', accentColor: 'blue' },
  main_idea_compare: { label: 'Compare Big Ideas', icon: '💡', accentColor: 'orange' },
};

const shuffle = <T,>(list: readonly T[]): T[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

function StoryBridgeSurface(props: StoryBridgeProps) {
  return (
    <StoryBridgeSession
      key={[props.data.instanceId ?? '', ...(props.data.challenges ?? []).map((challenge) => challenge.id)].join('|')}
      {...props}
    />
  );
}

function StoryBridgeSession({ data, className, runtimePlanItemId }: StoryBridgeProps) {
  const {
    title, stories = [], challenges = [], instanceId, skillId, subskillId,
    objectiveId, exhibitId, onEvaluationSubmit,
  } = data;
  const workspace = useRef<TeachingWorkspace | null>(null);
  const stableInstanceIdRef = useRef(instanceId || `story-bridge-${Date.now()}`);
  const resolvedInstanceId = instanceId || stableInstanceIdRef.current;
  const items = useMemo(() => storyBridgeItems({ challenges, stories }), [challenges, stories]);
  const [tappedChoice, setTappedChoice] = useState<string | null>(null);
  const [choiceOrder, setChoiceOrder] = useState<string[]>([]);
  const tapLogRef = useRef<Record<string, string[]>>({});
  // In-item levers (`storyBridgeLevers.ts`), keyed by the item they were pulled on.
  const [leverState, setLeverState] = useState<{ item: string; pulled: string[] }>({ item: '', pulled: [] });

  const evaluation = usePrimitiveEvaluation<StoryBridgeMetrics>({
    primitiveType: 'story-bridge', instanceId: resolvedInstanceId, skillId, subskillId,
    objectiveId, exhibitId,
    onSubmit: onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  const finish = (summary: TeachingEvaluationResult) => {
    const total = items.length;
    const modes = new Set(items.map((item) => item.mode));
    const challengeType = modes.size === 1 ? items[0]?.mode ?? 'mixed' : 'mixed';
    const modeResults = Array.from(modes).map((mode) => {
      const modeItems = items.filter((item) => item.mode === mode);
      const outcomes = summary.outcomes.filter((outcome) => modeItems.some((item) => item.id === outcome.id));
      const correct = outcomes.filter((outcome) => outcome.solved).length;
      return { mode, total: modeItems.length, correct, accuracy: modeItems.length ? (correct / modeItems.length) * 100 : 0 };
    });
    const metrics: StoryBridgeMetrics = {
      type: 'story-bridge', challengeType, modeResults, totalChallenges: total,
      correctCount: summary.solvedCount, attemptsCount: summary.attemptsCount,
      firstTryCount: summary.firstTryCount, hintsViewed: 0,
      overallAccuracy: summary.accuracy,
      averageAttemptsPerChallenge: total > 0 ? summary.attemptsCount / total : 0,
    };
    evaluation.submitResult(
      summary.passed, summary.accuracy, metrics,
      {
        challengeResults: summary.outcomes,
        learningResponses: summary.learningResponses,
        hearTaps: 0,
        ...(summary.teachingAttempts ? { teachingAttempts: summary.teachingAttempts, assistanceProvenance: summary.assistanceProvenance } : {}),
        comparisons: items.map((item) => ({
          id: item.id, mode: item.mode, storyA: item.storyA.id, storyB: item.storyB.id,
          evidence: evidenceFor(item), taps: tapLogRef.current[item.id] ?? [],
        })),
      },
      undefined, summary.diagnosisEvidence,
    );
  };

  const runner = useWorkspaceRunner<StoryBridgeItem>({
    primitiveId: 'story-bridge',
    assignment: storyBridgeBoss.assignment,
    items,
    workspace,
    objectiveId,
    planItemId: runtimePlanItemId,
    // The SESSION's mode, from the mount: a mount's identity must not change while the workspace owns it.
    instanceId: resolvedInstanceId,
    onFinished: finish,
    onItemOpened: (item) => {
      setTappedChoice(null);
      setChoiceOrder(shuffle(item.choiceIds));
    },
    onCorrectionRetry: (item) => {
      setTappedChoice(null);
      setChoiceOrder(shuffle(item.choiceIds));
    },
  });

  const currentItem = runner.currentItem;
  const revealed = runner.currentSolved;
  const showSummary = evaluation.hasSubmitted || !!runner.practiceSummary;
  const pulledLevers = leverState.item === currentItem?.id ? leverState.pulled : [];
  const pulled = (id: string) => !revealed && pulledLevers.includes(id);

  // What the tutor and the observer are shown, republished every render. The lever set writes the on-screen fact.
  useLayoutEffect(() => {
    if (!currentItem) return;
    const levers = STORY_BRIDGE_LEVERS.declare(currentItem, undefined, pulledLevers);
    workspace.current = {
      ...leverScene(storyBridgeScene(currentItem), {
        support: STORY_BRIDGE_LEVERS.support(currentItem, undefined),
        onScreen: STORY_BRIDGE_LEVERS.onScreen(currentItem, undefined, pulledLevers) }),
      levers,
      // A synchronous commit (the workspace runs it inside flushSync): the screen changes before this returns.
      pullLever: id => {
        const lever = levers.find(l => l.id === id);
        if (!lever) return `No lever ${id} on this item.`;
        if (lever.pulled) return `${id} is already pulled.`;
        setLeverState({ item: currentItem.id, pulled: [...pulledLevers, id] });
        return true;
      },
    };
  });

  /** Asks the tutor to read both stories again: a silent host request, never the answer. */
  const { requestHear } = runner;
  const hearStories = useCallback(() => {
    if (currentItem) requestHear(hearStoriesRequest(currentItem));
  }, [requestHear, currentItem]);

  const handleTap = useCallback((choiceId: string) => {
    const item = runner.currentItem;
    if (!item || item.answerKind !== 'gesture') return;
    if (!runner.canAttempt || showSummary || runner.isAwaitingGesture()) return;
    setTappedChoice(choiceId);
    (tapLogRef.current[item.id] ??= []).push(choiceId);
    commitGesture(runner, { response: describeStoryBridgeTap(item, choiceId), correct: choiceId === item.correctChoiceId,
      cue: () => describeStoryBridgeTap(item, choiceId), miss: storyBridgeMiss(item, choiceId) });
  }, [runner, showSummary]);

  const phaseResults = useMemo<PhaseResult[]>(() => {
    if (!runner.practiceSummary) return [];
    return phaseResultsFromSummary(items, runner.practiceSummary, (item) => PHASE_CONFIG[item.mode]);
  }, [runner.practiceSummary, items]);

  const choiceState = (id: string): AnswerChoiceState => {
    if (!currentItem) return 'idle';
    if (revealed) {
      if (id === currentItem.correctChoiceId) return 'correct';
      if (id === tappedChoice) return 'incorrect';
      return 'dimmed';
    }
    return id === tappedChoice ? 'incorrect' : 'idle';
  };

  const renderCharacterCard = (character: StoryBridgeCharacter, role: 'anchor' | 'choice' | 'context', showEvent = false) => {
    const tappable = role === 'choice' && currentItem?.answerKind === 'gesture' && !revealed;
    const state: AnswerChoiceState = role === 'anchor' ? 'selected' : role === 'context' ? 'dimmed' : choiceState(character.id);
    const pipId = role === 'choice' ? `choice-${character.id}` : role === 'anchor' && character.id === currentItem?.anchor.id ? 'anchor' : null;
    return (
      <button key={character.id} type="button" onClick={() => handleTap(character.id)}
        data-pip-object={pipId ?? undefined}
        disabled={!tappable || !runner.canAttempt || showSummary}
        aria-label={role === 'anchor' ? `${character.name}, the friend to compare` : character.name}
        className={`flex min-w-[6rem] flex-col items-center gap-1 rounded-2xl border-2 px-3 py-3 transition-all ${answerStateClass(state)} ${role === 'anchor' ? 'ring-2 ring-cyan-300/70 shadow-lg shadow-cyan-400/20 scale-105' : ''} ${tappable ? 'hover:scale-105 active:scale-95 cursor-pointer' : 'cursor-default'}`}>
        <span className="text-4xl sm:text-5xl" role="img" aria-hidden><LuminaDrawn set={friendArt} emoji={character.emoji} grow={1.25} /></span>
        <span className="text-sm font-semibold text-slate-100">{character.name}</span>
        {/* Help: what the first friend did, on that friend's card only; never on a candidate. */}
        {pulled(ANCHOR_LEVER) && character.id === currentItem?.anchor.id && (
          <span data-lever="anchor-action" className="text-3xl" role="img" aria-label={`what ${character.name} did`}><LuminaDrawn set={eventArt} emoji={character.eventEmoji} grow={1.25} /></span>
        )}
        {/* Help (say alike / different): each named friend's own event picture; the learner still says the comparison. */}
        {showEvent && (
          <span data-lever="friend-event" className="text-3xl" role="img" aria-label={`what ${character.name} did`}><LuminaDrawn set={eventArt} emoji={character.eventEmoji} grow={1.25} /></span>
        )}
      </button>
    );
  };

  // Both stories stand in painted places, or neither does. Two different pictures that would get one painted place (a
  // classroom and a library) keep their emoji, because "are the places the same?" is one of the questions.
  const painted = useMemo((): [string, string] | null => {
    if (!currentItem) return null;
    const a = currentItem.anchorStory.sceneEmoji, b = currentItem.targetStory.sceneEmoji;
    const placeA = storyPlaceFor(a), placeB = storyPlaceFor(b);
    return placeA && placeB && (placeA !== placeB || a === b) ? [placeA, placeB] : null;
  }, [currentItem]);

  // Everything of one kind on screen is drawn, or none of it is.
  const everyone = currentItem ? [...currentItem.storyA.characters, ...currentItem.storyB.characters] : [];
  const friendArt = drawnSet(everyone.map((c) => c.emoji)), eventArt = drawnSet(everyone.map((c) => c.eventEmoji));
  const pairArt = drawnSet(everyone.flatMap((c) => [c.emoji, c.eventEmoji]));

  const renderStoryPanel = (story: StoryBridgeStory) => {
    if (!currentItem) return null;
    const isAnchor = story.id === currentItem.anchorStory.id;
    const characterMode = ['match_character', 'say_alike', 'say_different', 'venn_place'].includes(currentItem.mode);
    const characters = isAnchor ? story.characters
      : choiceOrder.map((id) => story.characters.find((character) => character.id === id)).filter(Boolean) as StoryBridgeCharacter[];
    const ordered = characters.length ? characters : story.characters;
    return (
      <LuminaPanel key={story.id} accent={isAnchor ? 'cyan' : 'amber'} className="flex flex-col items-center gap-3">
        {painted && (
          <LuminaStage place={painted[isAnchor ? 0 : 1]} className="w-full rounded-xl">
            {drawnSet([story.sceneEmoji]) && <LuminaDrawnSvg set={drawnSet([story.sceneEmoji])} emoji={story.sceneEmoji} x={200} y={82} size={62} />}
          </LuminaStage>
        )}
        <div className="flex items-center gap-2">
          {!painted && <span className="text-4xl" role="img" aria-hidden><LuminaDrawn set={drawnSet([currentItem.anchorStory.sceneEmoji, currentItem.targetStory.sceneEmoji])} emoji={story.sceneEmoji} grow={1.25} /></span>}
          <span className="text-base font-semibold text-slate-100">{story.title}</span>
        </div>
        {pulled(SETTING_LEVER) && (
          <span data-lever="setting-label" className="rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-100">📍 {story.setting}</span>
        )}
        {characterMode && (
          <div className="flex flex-wrap justify-center gap-2">
            {ordered.map((character) => {
              const isComparedCharacter = character.id === currentItem.anchor.id
                || (currentItem.mode !== 'match_character' && character.id === currentItem.target.id);
              const namedFriend = (story.id === currentItem.anchorStory.id && character.id === currentItem.anchor.id)
                || (story.id === currentItem.targetStory.id && character.id === currentItem.target.id);
              return renderCharacterCard(
                character,
                isComparedCharacter ? 'anchor'
                  : currentItem.mode === 'match_character' && story.id === currentItem.targetStory.id ? 'choice' : 'context',
                pulled(FRIENDS_LEVER) && namedFriend,
              );
            })}
          </div>
        )}
        {/* Help (big ideas): an empty check under each story. Code never fills it. */}
        {currentItem.mode === 'main_idea_compare' && pulled(TWO_IDEAS_LEVER) && (
          <span data-lever="idea-check" className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-slate-100">
            💡 mostly about? <span aria-hidden className="inline-block h-5 w-5 rounded border-2 border-slate-400" />
          </span>
        )}
      </LuminaPanel>
    );
  };

  const renderSimpleChoices = () => {
    if (!currentItem || currentItem.answerKind !== 'gesture' || currentItem.mode === 'match_character') return null;
    if (currentItem.mode === 'sequence_two') {
      const byId = new Map(currentItem.targetStory.characters.map((character) => [character.id, character]));
      return (
        <div className="grid grid-cols-3 gap-2">
          {(choiceOrder.length ? choiceOrder : currentItem.choiceIds).map((id) => {
            const event = byId.get(id);
            if (!event) return null;
            return (
              <button key={id} type="button" onClick={() => handleTap(id)} disabled={!runner.canAttempt || revealed}
                data-pip-object={`choice-${id}`}
                className={`rounded-2xl border-2 p-4 text-center transition-all ${answerStateClass(choiceState(id))}`}>
                <span className="block text-4xl" role="img" aria-hidden><LuminaDrawn set={pairArt} emoji={event.emoji} grow={1.25} /><LuminaDrawn set={pairArt} emoji={event.eventEmoji} grow={1.25} /></span>
                <span className="mt-1 block text-xs text-slate-300">Story two event</span>
              </button>
            );
          })}
        </div>
      );
    }
    const labels: Record<string, { icon: string; label: string }> = currentItem.mode === 'match_setting'
      ? { same: { icon: '🟰', label: 'Same kind' }, different: { icon: '↔️', label: 'Different' } }
      : {
          story_a: { icon: currentItem.anchor.emoji, label: `${currentItem.anchor.name} only` },
          both: { icon: '⭕', label: 'Both friends' },
          story_b: { icon: currentItem.target.emoji, label: `${currentItem.target.name} only` },
        };
    return (
      <div className={`grid gap-2 ${currentItem.mode === 'match_setting' ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {(choiceOrder.length ? choiceOrder : currentItem.choiceIds).map((id) => (
          <button key={id} type="button" onClick={() => handleTap(id)} disabled={!runner.canAttempt || revealed}
            data-pip-object={`choice-${id}`}
            className={`rounded-2xl border-2 p-4 text-center transition-all ${answerStateClass(choiceState(id))}`}>
            <span className="block text-3xl" role="img" aria-hidden>{labels[id] && <LuminaDrawn set={friendArt} emoji={labels[id].icon} grow={1.4} />}</span>
            <span className="mt-1 block text-xs font-semibold text-slate-100">{labels[id]?.label}</span>
          </button>
        ))}
      </div>
    );
  };

  if (items.length === 0 || !currentItem) {
    return <LuminaCard className={className}><LuminaCardContent className="p-8 text-center text-slate-400">These two stories are still being written. Try generating them again.</LuminaCardContent></LuminaCard>;
  }

  const evidence = currentItem ? evidenceFor(currentItem) : null;
  const answerMix = judgedAnswerMix(items);
  const celebration = answerMix === 'voice' ? 'You used both stories to explain your comparisons!'
    : answerMix === 'gesture' ? 'You matched details across both stories!'
      : 'You matched, sorted, and explained ideas across both stories!';

  return (
    <LuminaCard className={className}>
      <LuminaCardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <LuminaCardTitle className="text-lg">{title}</LuminaCardTitle>
          {!showSummary && (
            <LuminaBadge accent="cyan" className="text-xs">{PHASE_CONFIG[currentItem.mode].icon} {PHASE_CONFIG[currentItem.mode].label}</LuminaBadge>
          )}
        </div>
      </LuminaCardHeader>
      <LuminaCardContent className="space-y-4">
        {!showSummary && (
          <>
            <div className="flex items-center justify-center gap-4">
              <LuminaChallengeCounter current={Math.min(runner.currentIndex + 1, items.length)} total={items.length} variant="dots" />
              <button type="button" onClick={hearStories}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/15 border-2 border-amber-500/30 hover:bg-amber-500/25 hover:scale-105 active:scale-95 transition-all"
                aria-label="Hear both stories again"><span className="text-xl">🔁</span></button>
              <LuminaReadAloudGlyph size={32} speaking={runner.tutorSpeaking} />
            </div>
            {/* Pip's dock sits above both stories; the stories and the choices are the workspace it watches. */}
            <PipDock />
            <PipWorkspace className="space-y-4">
            <div data-pip-object="stories" className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
              {renderStoryPanel(currentItem.storyA)}
              <div className={`flex items-center justify-center rounded-2xl px-3 py-2 md:min-w-[4.5rem] bg-gradient-to-b from-sky-500/10 via-sky-500/25 to-sky-500/10 border border-sky-400/20 transition-all duration-500 ${revealed ? 'shadow-lg shadow-cyan-400/20' : ''}`} aria-hidden>
                {/* Help (say alike / different): the two friends' faces with the ask's sign between them. */}
                {pulled(ASK_SIGN_LEVER) ? (
                  <span data-lever="ask-sign" className="flex flex-col items-center gap-1 text-3xl">
                    <span role="img" aria-hidden><LuminaDrawn set={friendArt} emoji={currentItem.anchor.emoji} grow={1.25} /></span>
                    <span role="img" aria-label={currentItem.mode === 'say_different' ? 'different' : 'alike'}>{askSign(currentItem)}</span>
                    <span role="img" aria-hidden><LuminaDrawn set={friendArt} emoji={currentItem.target.emoji} grow={1.25} /></span>
                  </span>
                ) : (
                  <span className={`text-3xl transition-transform duration-500 ${revealed ? 'scale-125' : 'opacity-60'}`}>{revealed ? '🌉' : '🌊'}</span>
                )}
              </div>
              {renderStoryPanel(currentItem.storyB)}
            </div>
            {currentItem.mode === 'venn_place' && !revealed && (
              <div data-pip-object="detail" className="mx-auto max-w-md rounded-full border-2 border-cyan-400/30 bg-cyan-500/10 px-5 py-3 text-center text-sm font-semibold text-slate-100">💬 {currentItem.vennDetail}</div>
            )}
            {/* Help: one question per friend, two empty checks. Code never fills them. */}
            {currentItem.mode === 'venn_place' && pulled(TWO_QUESTIONS_LEVER) && (
              <div data-lever="two-questions" className="flex justify-center gap-3">
                {[currentItem.anchor, currentItem.target].map(friend => (
                  <span key={friend.id} className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-slate-100">
                    <span role="img" aria-hidden><LuminaDrawn set={friendArt} emoji={friend.emoji} grow={1.6} /></span>{friend.name}? <span aria-hidden className="inline-block h-5 w-5 rounded border-2 border-slate-400" />
                  </span>
                ))}
              </div>
            )}
            {currentItem.mode === 'sequence_two' && !revealed && (
              <div data-pip-object="event" className="mx-auto flex max-w-sm items-center justify-center gap-3 rounded-2xl border border-cyan-400/30 bg-cyan-500/10 p-3">
                <span className="text-xs uppercase tracking-wide text-slate-400">Story one event</span>
                <span className="text-4xl" role="img" aria-hidden><LuminaDrawn set={pairArt} emoji={currentItem.anchor.emoji} grow={1.25} /><LuminaDrawn set={pairArt} emoji={currentItem.anchor.eventEmoji} grow={1.25} /></span>
              </div>
            )}
            {/* Help: story ONE's events in order, the asked one lit. Story two's order is never drawn. */}
            {currentItem.mode === 'sequence_two' && pulled(TIMELINE_LEVER) && (
              <div data-lever="anchor-timeline" className="mx-auto flex max-w-md items-center justify-center gap-2">
                {currentItem.storyA.characters.slice(0, 3).map((event, index) => (
                  <React.Fragment key={event.id}>
                    <span data-lit={index === currentItem.eventIndex || undefined}
                      className={`flex flex-col items-center rounded-xl border-2 px-2 py-1 ${index === currentItem.eventIndex ? 'border-cyan-300 bg-cyan-400/15' : 'border-white/10 bg-white/5'}`}>
                      <span className="text-2xl" role="img" aria-hidden><LuminaDrawn set={pairArt} emoji={event.emoji} grow={1.25} /><LuminaDrawn set={pairArt} emoji={event.eventEmoji} grow={1.25} /></span>
                      <span className="text-[10px] uppercase tracking-wide text-slate-400">{['beginning', 'middle', 'end'][index]}</span>
                    </span>
                    {index < 2 && <span aria-hidden className="text-slate-500">→</span>}
                  </React.Fragment>
                ))}
              </div>
            )}
            {renderSimpleChoices()}
            </PipWorkspace>
            {revealed && evidence && (
              <div className="rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/10 p-4 space-y-3">
                <p className="text-center text-base font-semibold text-emerald-200">{evidence.summary}</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <LuminaPanel className="text-sm text-slate-100"><span className="mb-1 block text-[11px] uppercase tracking-wide text-slate-400 font-mono">{currentItem.storyA.title}</span>{evidence.storyA}</LuminaPanel>
                  <LuminaPanel className="text-sm text-slate-100"><span className="mb-1 block text-[11px] uppercase tracking-wide text-slate-400 font-mono">{currentItem.storyB.title}</span>{evidence.storyB}</LuminaPanel>
                </div>
              </div>
            )}
          </>
        )}
        {showSummary && (
          <PhaseSummaryPanel phases={phaseResults} overallScore={practiceScore(runner.practiceSummary) ?? (evaluation.submittedResult?.score ?? runner.teachingResult?.accuracy)}
            durationMs={evaluation.elapsedMs} heading="Story Bridge Complete!" celebrationMessage={celebration} />
        )}
      </LuminaCardContent>
    </LuminaCard>
  );
}

// The teaching workspace is the only path: an unbound mount shows the "needs the tutor" card.
const StoryBridge = withWorkspaceOnly<StoryBridgeProps>('story-bridge', StoryBridgeSurface, props => props.data.title);

export default StoryBridge;
