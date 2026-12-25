'use client';

/**
 * PhonicsBlender, taught on the shared teaching workspace only (the boss: `phonicsBlender.card.ts` +
 * `phonicsBlender.boss.ts`). A mount with no tutor shows the shared "needs the tutor" card (`withWorkspaceOnly`).
 *
 * WHAT THE CHILD DOES. The child sees a word's letters, may tap any letter to hear its sound, and SAYS THE WORD
 * ALOUD; the tutor judges it against the key. build_blend is the shared letter build (`LetterBuildSurface.tsx`): a
 * start tile and an ending tile make a real word with a blend, and the build checks it.
 *
 * WHY THE TASK IS PURELY VERBAL (2026-08-09). An earlier port kept a tile-arranging step, so a word took two answers;
 * driven live, the child answered "put the sounds in order" by SAYING the word, which is the right response to a
 * blending task. The letters are a stimulus to read, not pieces to assemble.
 *
 * ANSWER-LEAK RULE. The letters are the stimulus and are always shown. What must not appear before the word is
 * credited: the whole word printed as a word, and the picture (🐱 hands a five-year-old "cat" without a sound being
 * blended). The emoji is a reward, shown while the credited word is held on screen.
 *
 * DOCTRINE HELD: tap-to-hear is never withdrawn (contract R2); the K band-gate presentation is kept (R3); nothing on
 * screen commits or advances (R4). The domain is `phonicsBlenderDomain.ts`, the levers `phonicsBlenderLevers.ts`;
 * nothing in this file writes a spoken line.
 */

import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  LuminaCard,
  LuminaCardContent,
  LuminaCardHeader,
  LuminaCardTitle,
  LuminaBadge,
  LuminaChallengeCounter,
  LuminaDrawn,
} from '../../../ui';
import { drawnSet } from '../../../things/things';
import {
  usePrimitiveEvaluation,
  type PrimitiveEvaluationResult,
} from '../../../evaluation';
import type { PhonicsBlenderMetrics } from '../../../evaluation/types';
import { SoundManager } from '../../../utils/SoundManager';
import { isPreReaderGrade } from '../../../utils/kindergartenMode';
import PhaseSummaryPanel from '../../../components/PhaseSummaryPanel';
import { phaseResultsFromSummary, practiceScore } from '../../../hooks/usePhaseResults';
import type { TeachingWorkspace, WorkspaceScene } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { useWorkspaceRunner, type TeachingEvaluationResult }
  from '../../../components/live-activity/runtime/useWorkspaceRunner';
import { leverScene } from '../../../components/live-activity/bossLevers';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import LetterBuildSurface, { type LetterBuildSummary } from './LetterBuildSurface';
import type { LetterBuildItem } from './letterBuild';
import type { WordSpaceStamp } from '../../../service/wordSpace/pick';
import { blendScene, blendWords, soundRequest, type BlendWord, type Segmentation } from './phonicsBlenderDomain';
import { ARROW_LEVER, BLEND_LEVERS, DOTS_LEVER, NAME_MODEL_LEVER, SLIDE_LEVER, buildLevers, nameModelFor } from './phonicsBlenderLevers';
import { phonicsBlenderBoss } from './phonicsBlender.boss';
import { wordReadTally } from './readingRecord';
import { LOOK_AGAIN_LEVER, lookAgainAt } from './lookAgainLever';

// ============================================================================
// Data Types (Single Source of Truth)
// ============================================================================

export interface PhonicsBlenderData {
  title: string;
  gradeLevel: string;
  patternType: 'cvc' | 'cvce' | 'blend' | 'digraph' | 'r-controlled' | 'diphthong';

  words: Array<{
    id: string;
    targetWord: string;
    phonemes: Array<{
      id: string;
      sound: string;                  // The phoneme, e.g. "/k/" — spoken on tap
      letters: string;                // The letters it maps to, e.g. "c" — SHOWN
    }>;
    /** Reward picture only. Never shown before the word is credited. */
    emoji?: string;
    imageDescription?: string;
    /** Word-space calibration stamp (service/wordSpace); never rendered, never sent to the tutor. */
    wordSpace?: WordSpaceStamp;
  }>;

  // ── Within-mode support tier (stamped in code by the generator from
  //    ctx.supportTier). Presentation, and when the model lever comes (the lever set's `support` fact). Never the
  //    words, the sounds, or the answer. ALL OPTIONAL: absent ⇒ full help, medium for the model. ──
  supportTier?: 'easy' | 'medium' | 'hard';
  /** `build_blend` (open build): the shared letter build surface runs the session from `buildItems`; `words` is empty. */
  task?: 'letter_build';
  buildItems?: LetterBuildItem[];
  /**
   * How much SEGMENTATION help the letter row gives:
   *   'full'  — separated letter cards with dots between (c · a · t)
   *   'word'  — separated letter cards, no dots
   *   'none'  — the letters joined as one solid word; the child segments it
   * The stimulus itself is never withdrawn, only the help reading it.
   */
  showBlendPreview?: 'full' | 'word' | 'none';
  /** @deprecated The scripted model line read it; the workspace tells the tutor from `showBlendPreview`. */
  nameTargetPhonemes?: boolean;
  /** @deprecated No surface since the verbal port — there are no build slots. */
  showSlotCount?: boolean;
  /** @deprecated No surface since the verbal port — the letters ARE the tile. */
  showTileLetters?: boolean;

  // Evaluation props (optional, auto-injected)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  componentIntent?: string;
  objectiveText?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<PhonicsBlenderMetrics>) => void;
}

interface PhonicsBlenderProps {
  data: PhonicsBlenderData;
  className?: string;
  runtimePlanItemId?: string;
  /** The RESOLVED plan mode, kept exactly as mounted. */
  runtimeEvalMode?: string;
}

const PATTERN_LABELS: Record<string, string> = {
  'cvc': 'CVC Words',
  'cvce': 'Silent-E Words',
  'blend': 'Consonant Blends',
  'digraph': 'Digraphs',
  'r-controlled': 'R-Controlled Vowels',
  'diphthong': 'Diphthongs',
};

// ============================================================================
// Component
// ============================================================================

function PhonicsBlenderSurface({ data, className, runtimePlanItemId }: PhonicsBlenderProps) {
  const {
    title,
    gradeLevel,
    patternType,
    words = [],
    showBlendPreview,
    instanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    componentIntent,
    objectiveText,
    onEvaluationSubmit,
  } = data;

  const workspace = useRef<TeachingWorkspace | null>(null);
  const items = useMemo(() => blendWords({ words, patternType, supportTier: data.supportTier }), [words, patternType, data.supportTier]);

  const [activeSoundId, setActiveSoundId] = useState<string | null>(null);
  // In-item levers, keyed by the session word they were pulled on, and the easier practice word a simplify lever
  // put on screen in its place (ungraded; the full word comes back after it).
  const [leverState, setLeverState] = useState<{ item: string; pulled: string[]; on: Record<string, string | undefined> }>({ item: '', pulled: [], on: {} });
  const [practice, setPractice] = useState<BlendWord | null>(null);
  /** Visual only: clears the tapped-letter highlight. Nothing here advances. */
  const soundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** When each word opened, for the blending-speed metric. */
  const openedAt = useRef(new Map<string, number>());
  const seconds = useRef(new Map<string, number>());
  /** Session words on which the learner tapped a letter to hear its sound. */
  const heardSound = useRef(new Set<string>());

  const stableInstanceIdRef = useRef(instanceId || `phonics-blender-${Math.round(performance.now())}`);
  const resolvedInstanceId = instanceId || stableInstanceIdRef.current;

  const isPreReader = isPreReaderGrade(gradeLevel);
  const segmentation: Segmentation =
    showBlendPreview === 'none' ? 'none' : showBlendPreview === 'word' ? 'word' : 'full';
  const leverCtx = useMemo(() => ({ words: items, segmentation }), [items, segmentation]);

  const evaluation = usePrimitiveEvaluation<PhonicsBlenderMetrics>({
    primitiveType: 'phonics-blender',
    instanceId: resolvedInstanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    componentIntent,
    objectiveText,
    onSubmit: onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  const finish = (summary: TeachingEvaluationResult) => {
    const outcomes = summary.outcomes.map(o => ({ ...o, seconds: seconds.current.get(o.id) ?? null }));
    const timed = outcomes.map(o => o.seconds).filter((s): s is number => s != null);
    const avgSeconds = timed.length ? timed.reduce((s, v) => s + v, 0) / timed.length : 0;
    const metrics: PhonicsBlenderMetrics = {
      type: 'phonics-blender',
      patternType,
      gradeLevel,
      wordsBlended: outcomes.filter(o => o.solved).length,
      wordsTotal: words.length,
      phonemeAccuracy: summary.accuracy,
      averageBlendingSpeed: Math.round(avgSeconds * 10) / 10,
      soundsCorrectOnFirstTry: outcomes.filter(o => o.solved && o.corrections === 0).length,
      soundsTotal: words.reduce((sum, w) => sum + w.phonemes.length, 0),
      attemptsCount: outcomes.reduce((s, o) => s + 1 + o.corrections, 0),
      // A word read without tapping a letter to hear its sound counts toward its letter-sound pairs
      // (`service/componentMastery`). After a tap the sound was given, so the read shows blending only.
      componentTallies: wordReadTally(items.filter(w => !heardSound.current.has(w.id)).map(w => ({ id: w.id, text: w.targetWord })),
        summary.teachingAttempts),
    };
    // The observer's corrected attempts are the misconception evidence; kept only on a diagnosable session.
    const diagnosisEvidence = summary.accuracy < 60 ? summary.diagnosisEvidence : undefined;
    evaluation.submitResult(summary.accuracy >= 60, summary.accuracy, metrics,
      { outcomes, learningResponses: summary.learningResponses,
        ...(summary.teachingAttempts ? { teachingAttempts: summary.teachingAttempts, assistanceProvenance: summary.assistanceProvenance } : {}) },
      undefined, diagnosisEvidence);
  };

  const runner = useWorkspaceRunner<BlendWord>({
    primitiveId: 'phonics-blender',
    assignment: phonicsBlenderBoss.assignment,
    items,
    workspace,
    objectiveId,
    planItemId: runtimePlanItemId,
    // The SESSION's mode, from the mount: a mount's identity must not change while the workspace owns it.
    instanceId: resolvedInstanceId,
    onFinished: finish,
    onItemOpened: (item) => {
      if (!openedAt.current.has(item.id)) openedAt.current.set(item.id, performance.now());
      setActiveSoundId(null);
    },
    // The shared lifecycle plays the success sound; this only times the word.
    onAffirmed: (item) => {
      const start = openedAt.current.get(item.id);
      if (start != null) seconds.current.set(item.id, Math.round(((performance.now() - start) / 1000) * 10) / 10);
    },
  });
  const sessionWord = runner.currentItem;
  /** What is on screen: the practice word while a simplify lever holds it, else the session word. */
  const currentWord = practice ?? sessionWord;
  const currentIndex = runner.currentIndex;
  const pulledLevers = practice || leverState.item !== sessionWord?.id ? [] : leverState.pulled;
  const leverOn = (id: string) => pulledLevers.includes(id);
  /** The miss each lever was pulled after: `look_again` rings the letter that miss named, and keeps it. */
  const pulledOn = practice || leverState.item !== sessionWord?.id ? {} : leverState.on;
  const ring = leverOn(LOOK_AGAIN_LEVER) && sessionWord ? lookAgainAt(sessionWord.phonemes.length, pulledOn[LOOK_AGAIN_LEVER]) : null;
  const nameModel = leverOn(NAME_MODEL_LEVER) ? nameModelFor(items) : null;
  // The workspace shows its finish without an evaluation provider (the live host has none).
  const showSummary = evaluation.hasSubmitted || !!runner.practiceSummary;

  // ── Tap-to-hear (R2) — never withdrawn by band or tier ───────────
  // Asks for the SOUND, never the whole word: the word is the answer. Silent and host-authored, so the request is
  // not a learner turn and never reaches the observer.
  const handlePlaySound = (phonemeId: string) => {
    const phoneme = currentWord?.phonemes.find(p => p.id === phonemeId);
    if (!phoneme) return;
    SoundManager.tap();
    if (!practice && sessionWord) heardSound.current.add(sessionWord.id);
    setActiveSoundId(phonemeId);
    runner.requestHear(soundRequest(phoneme.sound));
    if (soundTimerRef.current) clearTimeout(soundTimerRef.current);
    soundTimerRef.current = setTimeout(() => setActiveSoundId(null), 1200);
  };

  // What the tutor and the observer are shown, republished every render. The lever set writes the support and
  // on-screen facts; a practice word carries no levers.
  useLayoutEffect(() => {
    if (!currentWord || !sessionWord) return;
    const levers = practice ? [] : BLEND_LEVERS.declare(sessionWord, leverCtx, pulledLevers, runner.lastMiss);
    const scene: WorkspaceScene = blendScene(currentWord, practice ? 'full' : segmentation);
    workspace.current = {
      ...leverScene(practice
        ? { ...scene, facts: { ...scene.facts, practice: 'An easier practice word, ungraded. The full word comes back after it.' } }
        : scene, {
        support: practice ? '' : BLEND_LEVERS.support(sessionWord, leverCtx),
        onScreen: practice ? '' : BLEND_LEVERS.onScreen(sessionWord, leverCtx, pulledLevers, pulledOn) }),
      levers,
      // A synchronous commit (the workspace runs it inside flushSync): the screen changes before this returns.
      pullLever: id => {
        const lever = levers.find(l => l.id === id);
        if (!lever) return `No lever ${id} on this word.`;
        if (lever.pulled) return `${id} is already pulled.`;
        if (lever.kind === 'simplify') {
          const simpler = BLEND_LEVERS.simpler(sessionWord, leverCtx, id);
          if (!simpler || simpler.mode === 'build_blend') return 'There is no easier word for this item.';
          setLeverState({ item: sessionWord.id, pulled: [...pulledLevers, id], on: pulledOn });
          setPractice(simpler);
          return { practice: phonicsBlenderBoss.assignment(simpler) };
        }
        setLeverState({ item: sessionWord.id, pulled: [...pulledLevers, id], on: { ...pulledOn, [id]: runner.lastMiss } });
        return true;
      },
      endPractice: () => setPractice(null),
    };
  });

  const wordResults = useMemo(() => {
    const summary = runner.practiceSummary;
    if (!summary) return [];
    return phaseResultsFromSummary(words, summary, (word) => ({ label: word.targetWord, icon: word.emoji || '🔤' }));
  }, [runner.practiceSummary, words]);

  // ============================================================================
  // Render
  // ============================================================================

  if (!currentWord) {
    return (
      <LuminaCard className={className}>
        <LuminaCardContent className="p-6">
          <p className="text-slate-400 text-center">No words available.</p>
        </LuminaCardContent>
      </LuminaCard>
    );
  }

  const stageWord = runner.revealHeld ? 'yes!' : 'what word?';

  /** The stimulus: the word's letters. Tap any one to hear its sound. At `none` the
   *  letters are joined into a solid word, so the child does the segmenting. */
  const shownSegmentation = practice ? 'full' : segmentation;
  const slid = leverOn(SLIDE_LEVER), dotted = leverOn(DOTS_LEVER);
  const renderLetters = () => (
    <div className="flex flex-col items-center gap-2">
    <div data-blend-stage={shownSegmentation} data-lever={slid ? 'blend-slide' : undefined}
      className={`flex items-start justify-center transition-all duration-500 ${shownSegmentation === 'none' || slid ? 'gap-0' : 'gap-3'}`}>
      {currentWord.phonemes.map((phoneme, i) => (
        <React.Fragment key={phoneme.id}>
          {shownSegmentation === 'full' && !slid && i > 0 && (
            <span className="text-slate-600 text-2xl" aria-hidden="true">·</span>
          )}
          <div data-lever={ring?.at === i ? 'look-again' : undefined}
            className={`flex flex-col items-center rounded-2xl ${ring?.at === i ? 'ring-4 ring-cyan-300 ring-offset-4 ring-offset-slate-900' : ''}`}>
          <button
            type="button"
            onClick={() => handlePlaySound(phoneme.id)}
            aria-label={`sound ${phoneme.sound}`}
            className={`
              rounded-xl border-2 font-bold uppercase transition-all duration-200 cursor-pointer select-none
              ${shownSegmentation === 'none' ? 'px-1 py-3 border-transparent' : 'px-5 py-4'}
              ${activeSoundId === phoneme.id
                ? 'bg-amber-500/30 border-amber-400/60 text-amber-200 scale-110 shadow-lg shadow-amber-500/20'
                : shownSegmentation === 'none'
                  ? 'text-white hover:text-amber-200'
                  : 'bg-slate-700/40 border-slate-500/30 text-white hover:scale-105 hover:bg-slate-600/40'
              }
            `}
          >
            <span className="text-5xl">{phoneme.letters}</span>
          </button>
          {/* sound_dots: one dot per sound, under its letters. The hard tier's joined row, re-segmented (ruling 09-28). */}
          {dotted && <span data-lever="sound-dot" aria-hidden="true" className="mt-1 h-2 w-2 rounded-full bg-cyan-300" />}
          </div>
        </React.Fragment>
      ))}
    </div>
    {(slid || leverOn(ARROW_LEVER)) && (
      <span data-lever={leverOn(ARROW_LEVER) ? 'tracking-arrow' : 'slide-arrow'} aria-hidden="true"
        className="text-3xl leading-none text-cyan-300">⟶</span>
    )}
    </div>
  );

  return (
    <LuminaCard className={className}>
      <LuminaCardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <LuminaCardTitle className="text-lg">{title}</LuminaCardTitle>
            {/* Grade/pattern badges are adult chrome — hidden for pre-readers (R3). */}
            {!isPreReader && (
              <div className="flex items-center gap-2">
                <LuminaBadge className="text-xs">Grade {gradeLevel}</LuminaBadge>
                <LuminaBadge className="text-xs">{PATTERN_LABELS[patternType] || patternType}</LuminaBadge>
              </div>
            )}
          </div>
          <LuminaBadge accent="cyan" className="text-xs">Say it out loud</LuminaBadge>
        </div>
      </LuminaCardHeader>

      <LuminaCardContent className="space-y-4">
        {!showSummary && (
          <>
            {!isPreReader && words.length > 0 && (
              <div className="mb-2 flex justify-center">
                <LuminaChallengeCounter current={currentIndex + 1} total={words.length} variant="dots" />
              </div>
            )}

            {!isPreReader && (
              <p className="text-center text-xs text-slate-500">
                Tap a letter to hear its sound, then say the whole word.
              </p>
            )}

            <PipDock />

            {/* The stage: the letters, and nothing that names the word. The reward picture
                appears only while the credited word is held on screen. */}
            <PipWorkspace className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-cyan-500/10 to-slate-900/50 p-8 text-center">
              {renderLetters()}
              {/* name_sound_model: a letter no session word uses, its name beside its sound. The tutor says both. */}
              {nameModel && (
                <div data-lever="name-sound-model" aria-label="Letter name and sound"
                  className="mt-4 flex items-center gap-3 rounded-2xl border border-cyan-300/20 bg-cyan-950/10 px-4 py-2">
                  <span className="text-4xl font-bold text-white">{nameModel.letter}</span>
                  <span className="text-sm text-slate-400">name: {nameModel.name}</span>
                  <span aria-hidden="true" className="text-lg">🔊</span>
                  <span className="text-sm text-cyan-200">sound: {nameModel.sound}</span>
                </div>
              )}
              {runner.revealHeld && currentWord.emoji && (
                <div className="mt-4 text-5xl leading-none animate-bounce" aria-hidden="true" data-blend-reward="true">
                  <LuminaDrawn set={drawnSet([currentWord.emoji])} emoji={currentWord.emoji} word={currentWord.targetWord} grow={1.4} moves />
                </div>
              )}
              <div className="mt-4 text-xs uppercase tracking-[0.25em] text-cyan-300">{stageWord}</div>
            </PipWorkspace>
          </>
        )}

        {showSummary && (
          <PhaseSummaryPanel
            phases={wordResults}
            overallScore={practiceScore(runner.practiceSummary) ?? (evaluation.submittedResult?.score ?? runner.teachingResult?.accuracy)}
            durationMs={evaluation.elapsedMs}
            heading="Session Complete!"
            celebrationMessage={`You blended ${runner.practiceSummary?.solvedCount ?? 0} out of ${words.length} words!`}
          />
        )}
      </LuminaCardContent>
    </LuminaCard>
  );
}

/** build_blend's metrics in this primitive's shape. */
const buildBlendMetrics = (s: LetterBuildSummary): PhonicsBlenderMetrics => ({ type: 'phonics-blender', patternType: 'blend',
  gradeLevel: '', wordsBlended: s.solved, wordsTotal: s.total, phonemeAccuracy: s.accuracy, averageBlendingSpeed: 0,
  soundsCorrectOnFirstTry: s.firstTryCorrect, soundsTotal: s.total, attemptsCount: s.attemptsCount });

/** The open build (`build_blend`) on the shared letter build surface, wired from this boss. */
function BlendBuildSurface({ data, className, runtimePlanItemId }: PhonicsBlenderProps) {
  const boss = useMemo(() => {
    const tier = data.supportTier ?? 'medium';
    const levers = buildLevers({ words: [], segmentation: 'full' }, tier);
    return { assignment: (item: LetterBuildItem) => phonicsBlenderBoss.assignment({ ...item, mode: 'build_blend', supportTier: tier }), levers };
  }, [data.supportTier]);
  return <LetterBuildSurface primitiveId="phonics-blender" className={className} runtimePlanItemId={runtimePlanItemId}
    data={{ ...data, task: 'letter_build', buildItems: data.buildItems ?? [] } as never} metrics={buildBlendMetrics} boss={boss} />;
}

/** One mount, one shape: the open build (`build_blend`) runs on the shared letter build surface. */
function PhonicsBlenderHost(props: PhonicsBlenderProps) {
  return props.data.task === 'letter_build' ? <BlendBuildSurface {...props} /> : <PhonicsBlenderSurface {...props} />;
}

// The teaching workspace is the only path: an unbound mount shows the "needs the tutor" card.
const PhonicsBlender = withWorkspaceOnly<PhonicsBlenderProps>('phonics-blender', PhonicsBlenderHost,
  props => props.data.title);

export default PhonicsBlender;
