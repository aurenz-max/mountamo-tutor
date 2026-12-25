'use client';

/**
 * CvcSpeller, taught on the shared teaching workspace only (the boss: `cvcSpeller.card.ts` + `cvcSpeller.boss.ts`). A
 * mount with no tutor shows the shared "needs the tutor" card (`withWorkspaceOnly`).
 *
 * WHAT THE CHILD DOES, PER MODE.
 *  - `fill-vowel` / `word-sort`: they hear the word and SAY THE MIDDLE SOUND aloud; the tutor judges it against the key.
 *  - `spell-word`: they hear the word and PUT A LETTER IN EACH BOX. The third letter landing is the commit, and the
 *    boxes are checked in code, never by the tutor.
 *  - `make_word`: the shared letter build (`LetterBuildSurface.tsx`), wired from this boss.
 *
 * WHY THE SPOKEN MODES HAVE NO BUTTONS (qa/di/BACKLOG.md item 16). Two vowel buttons or two sort buckets each printed
 * one of two options including the answer: recognition, and a leak for anyone who can read. `spell-word` stays in the
 * hands: three ordered slots out of a distractor bank is not guessable, and it is ENCODING.
 *
 * ANSWER-LEAK RULE. The word, its picture and the empty boxes are the stimulus. The middle sound and the spelling are
 * the answer: nothing prints or offers them until credited. `word-sort`'s columns are built out of answers already
 * credited. Hear It says the WORD and stops; isolating the middle sound on demand would be the answer. The domain is
 * `cvcSpellerDomain.ts`, the levers `cvcSpellerLevers.ts`; nothing in this file writes a spoken line.
 */

import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  LuminaCard,
  LuminaCardContent,
  LuminaCardHeader,
  LuminaCardTitle,
  LuminaBadge,
  LuminaPanel,
  LuminaChallengeCounter,
  dropZoneStateClass,
  motion,
  type DropZoneState,
  LuminaPicture,
  LuminaDrawn,
} from '../../../ui';
import { drawnSet } from '../../../things/things';
import {
  usePrimitiveEvaluation,
  type PrimitiveEvaluationResult,
} from '../../../evaluation';
import type { CvcSpellerMetrics } from '../../../evaluation/types';
import { SoundManager } from '../../../utils/SoundManager';
import { useActivityPictures, type PictureWord } from '../../../utils/pictures';
import { isPreReaderGrade } from '../../../utils/kindergartenMode';
import PhaseSummaryPanel from '../../../components/PhaseSummaryPanel';
import { phaseResultsFromSummary, practiceScore } from '../../../hooks/usePhaseResults';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { useWorkspaceRunner, type TeachingEvaluationResult }
  from '../../../components/live-activity/runtime/useWorkspaceRunner';
import { leverScene } from '../../../components/live-activity/bossLevers';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import LetterBuildSurface, { type LetterBuildSummary } from './LetterBuildSurface';
import type { LetterBuildItem } from './letterBuild';
import {
  cvcItem, cvcMiss, cvcScene, cvcWords, describeSpelling, hearWordRequest, spellingMatches, spellingTally, vowelKeyword,
  type CvcTask, type CvcWord,
} from './cvcSpellerDomain';
import {
  CVC_LEVERS, KEYWORD_LEVER, MIDDLE_MODEL_LEVER, TOKENS_LEVER, VOWEL_LEVER, cvcBuildLevers, isPracticeWord, keywordFor,
  middleModelFor, sessionStimuli, vowelStrip,
} from './cvcSpellerLevers';
import { cvcSpellerBoss } from './cvcSpeller.boss';
import type { WordSpaceStamp } from '../../../service/wordSpace/pick';

// ============================================================================
// Data Types (Single Source of Truth)
// ============================================================================

export interface CvcSpellerChallenge {
  id: string;
  taskType: CvcTask;
  targetWord: string;
  /** Private generator trace; never rendered as student-visible copy. */
  remediationMove?: 'contrast_vowel' | 'phoneme_slots' | 'minimal_pair_sort';
  targetLetters: string[];     // e.g. ['c', 'a', 't']
  targetPhonemes: string[];    // e.g. ['/k/', '/æ/', '/t/']
  emoji: string;
  imageDescription: string;
  distractorLetters: string[];
  /** Support-tier lever (spell-word + word-sort): show the emoji self-check cue.
   *  Withdrawn at the hard tier so the student works purely from the heard
   *  word. Undefined (no tier) = treated as shown. */
  showPictureCue?: boolean;
  /** Word-space calibration stamp (service/wordSpace); never rendered, never sent to the tutor. */
  wordSpace?: WordSpaceStamp;
  /** A simplify lever's practice word (`cvcSpellerLevers.ts`): its bank is its own letters plus one, never topped up. */
  practiceBank?: boolean;
}

export interface CvcSpellerData {
  title: string;
  /**
   * OPTIONAL narrowing, present only when the objective actually names a vowel.
   * Absent means the session spans whatever vowels the cumulative letter group
   * carries — which is the normal case, because the K curriculum's own CVC
   * spelling objective carries no vowel scoping and its letter-sound objective
   * names all five. It used to be required and defaulted to `short-a`, which
   * made every unscoped lesson a short-a lesson and gave a spoken "which sound
   * is in the middle?" task the same answer every item. See `letterGroups.ts`.
   */
  vowelFocus?: 'short-a' | 'short-e' | 'short-i' | 'short-o' | 'short-u';
  /** Cumulative letter group (1-4) — the scope CEILING, and it carries vowels. */
  letterGroup: 1 | 2 | 3 | 4;
  availableLetters: string[];
  challenges: CvcSpellerChallenge[];
  gradeLevel?: string;

  /** Within-mode support tier ('easy'|'medium'|'hard') from config.difficulty: presentation, the starting vowel strip
   *  on spell-word at easy, and when the model lever comes (the lever set's `support` fact). Absent ⇒ medium. */
  supportTier?: 'easy' | 'medium' | 'hard';
  /** `make_word` (open build): the shared letter build surface runs the session from `buildItems`; `challenges` is empty. */
  task?: 'letter_build';
  buildItems?: LetterBuildItem[];

  // Evaluation props (optional, auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<CvcSpellerMetrics>) => void;
}

interface CvcSpellerProps {
  data: CvcSpellerData;
  className?: string;
  runtimePlanItemId?: string;
  /** The RESOLVED plan mode, kept exactly as mounted. */
  runtimeEvalMode?: string;
}

// ============================================================================
// Constants
// ============================================================================

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

// Child-facing labels: no phoneme slash-notation in the child's field
// (reader-fit PRE contract); the tutor SPEAKS the sounds instead.
const VOWEL_LABELS: Record<string, string> = {
  'short-a': 'Short A',
  'short-e': 'Short E',
  'short-i': 'Short I',
  'short-o': 'Short O',
  'short-u': 'Short U',
};

const TASK_BADGE: Record<CvcTask, string> = {
  'fill-vowel': '🔤 Middle Sound',
  'spell-word': '📝 Spell It',
  'word-sort': '📥 Sound Groups',
};

// ============================================================================
// Speaker Icon SVG
// ============================================================================

const SpeakerIcon: React.FC<{ className?: string; size?: string }> = ({ className = '', size = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`${size} ${className}`}
    aria-hidden
  >
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" opacity={0.3} />
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
  </svg>
);

/** The word's picture, on the tasks that show one. The sounds of this very word are the lesson, so `exact`. */
const cvcPictureWords = (c: { taskType?: string; targetWord: string; emoji: string; showPictureCue?: boolean }): PictureWord[] =>
  (c.taskType !== 'fill-vowel' && c.showPictureCue !== false && c.emoji ? [{ word: c.targetWord, emoji: c.emoji, exact: true }] : []);

// ============================================================================
// Component
// ============================================================================

const EMPTY: (string | null)[] = [null, null, null];

function CvcSpellerSurface({ data, className, runtimePlanItemId }: CvcSpellerProps) {
  const {
    title,
    vowelFocus,
    availableLetters = [],
    challenges = [],
    instanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    onEvaluationSubmit,
  } = data;

  const gradeLevel = data.gradeLevel ?? 'K';
  const workspace = useRef<TeachingWorkspace | null>(null);
  const items = useMemo(() => cvcWords({ challenges, supportTier: data.supportTier }), [challenges, data.supportTier]);

  const [wordTapped, setWordTapped] = useState(false);
  // spell-word board
  const [slots, setSlots] = useState<(string | null)[]>(EMPTY);
  const slotsRef = useRef<(string | null)[]>(EMPTY);
  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(0);
  /** word-sort: the columns, built ONLY out of credited answers. */
  const [sorted, setSorted] = useState<Array<{ id: string; word: string; emoji: string; vowel: string }>>([]);
  /** Visual only: clears the Hear It highlight. Nothing here advances. */
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Sound-level accuracy, accumulated from checked builds. */
  const soundStatsRef = useRef({ vowelOk: 0, vowelTried: 0, consonantOk: 0, consonantTried: 0 });
  const errorPatternsRef = useRef<string[]>([]);
  /** Each session item's first build, for the spelling tallies (`spellingTally`). */
  const firstBuildsRef = useRef(new Map<string, string>());
  const hearTapsRef = useRef(0);

  // In-item levers (`cvcSpellerLevers.ts`), keyed by the session item they were pulled on, and the
  // easier practice word a simplify lever put on screen in its place.
  const [leverState, setLeverState] = useState<{ item: string; pulled: string[] }>({ item: '', pulled: [] });
  const [practice, setPractice] = useState<CvcWord | null>(null);
  const practiceRef = useRef<CvcWord | null>(null);
  const [practiceSolved, setPracticeSolved] = useState(false);
  /** sound_tokens: how many blank tokens the learner has pushed into the boxes. Only their taps move it. */
  const [tokensPushed, setTokensPushed] = useState(0);
  const stimuli = useMemo(() => sessionStimuli(challenges), [challenges]);
  const showPractice = (next: CvcWord | null) => {
    practiceRef.current = next;
    setPractice(next);
    setPracticeSolved(false);
  };

  const stableInstanceIdRef = useRef(instanceId || `cvc-speller-${Math.round(performance.now())}`);
  const resolvedInstanceId = instanceId || stableInstanceIdRef.current;
  const isPreReader = isPreReaderGrade(gradeLevel);

  const evaluation = usePrimitiveEvaluation<CvcSpellerMetrics>({
    primitiveType: 'cvc-speller',
    instanceId: resolvedInstanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    onSubmit: onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  const finish = (summary: TeachingEvaluationResult) => {
    const outcomes = summary.outcomes.map(o => ({ ...o, task: challenges.find(c => c.id === o.id)?.taskType }));
    const stats = soundStatsRef.current;
    const metrics: CvcSpellerMetrics = {
      type: 'cvc-speller',
      vowelFocus,
      taskType: challenges[0]?.taskType ?? 'spell-word',
      wordsSpelledCorrectly: outcomes.filter(o => o.solved).length,
      wordsTotal: challenges.length,
      vowelAccuracy: stats.vowelTried > 0 ? Math.round((stats.vowelOk / stats.vowelTried) * 100) : 100,
      consonantAccuracy: stats.consonantTried > 0 ? Math.round((stats.consonantOk / stats.consonantTried) * 100) : 100,
      commonErrors: Array.from(new Set(errorPatternsRef.current)),
      // The stretch ladder is deleted (it isolated the middle sound on demand); Hear It rides in details.
      stretchUsed: 0,
      attemptsCount: outcomes.reduce((s, o) => s + 1 + o.corrections, 0),
      componentTallies: spellingTally(challenges, firstBuildsRef.current),
    };
    const diagnosisEvidence = summary.accuracy < 60 ? summary.diagnosisEvidence : undefined;
    evaluation.submitResult(summary.accuracy >= 60, summary.accuracy, metrics,
      { outcomes, hearTaps: hearTapsRef.current, learningResponses: summary.learningResponses,
        ...(summary.teachingAttempts ? { teachingAttempts: summary.teachingAttempts, assistanceProvenance: summary.assistanceProvenance } : {}) },
      undefined, diagnosisEvidence);
  };

  const setBoard = (next: (string | null)[]) => {
    slotsRef.current = next;
    setSlots(next);
    const firstEmpty = next.findIndex(s => s === null);
    setActiveSlotIndex(firstEmpty === -1 ? null : firstEmpty);
  };

  const runner = useWorkspaceRunner<CvcWord>({
    primitiveId: 'cvc-speller',
    assignment: cvcSpellerBoss.assignment,
    items,
    workspace,
    objectiveId,
    planItemId: runtimePlanItemId,
    // The SESSION's mode, from the mount: a mount's identity must not change while the workspace owns it.
    instanceId: resolvedInstanceId,
    onFinished: finish,
    onItemOpened: (_item, index) => {
      if (index === 0) setSorted([]);
      showPractice(null);
      setTokensPushed(0);
      setWordTapped(false);
      setBoard(EMPTY);
    },
    // Try again keeps what was right and clears only what was wrong (the Elkonin discipline). On the
    // practice word it keeps the practice word; only the workspace's endPractice removes it.
    onCorrectionRetry: (item) => {
      const letters = cvcItem(practiceRef.current ?? item).letters;
      setTokensPushed(0);
      setBoard(slotsRef.current.map((letter, i) => ((letter ?? '').toLowerCase() === letters[i] ? letter : null)));
    },
    onAffirmed: (item) => {
      if (item.taskType === 'word-sort') {
        const it = cvcItem(item);
        setSorted(prev => prev.some(s => s.id === it.id) ? prev
          : prev.concat({ id: it.id, word: it.word, emoji: it.emoji, vowel: it.vowelLetter }));
      }
    },
  });
  const sessionChallenge = runner.currentItem;
  const currentChallenge = practice ?? sessionChallenge;
  const currentIndex = runner.currentIndex;
  // easy starts with the vowel strip up (a starting position, not a pull); a pull adds to it.
  const startPulled = data.supportTier === 'easy' && sessionChallenge?.taskType === 'spell-word' ? [VOWEL_LEVER] : [];
  const pulledLevers = leverState.item === sessionChallenge?.id ? leverState.pulled : startPulled;
  const leverOn = (id: string) => !practice && pulledLevers.includes(id);
  const item = currentChallenge ? cvcItem(currentChallenge) : null;
  const pictures = useActivityPictures(resolvedInstanceId, currentChallenge ? cvcPictureWords(currentChallenge) : [], items.flatMap(cvcPictureWords));
  // The workspace shows its finish without an evaluation provider (the live host has none).
  const showSummary = evaluation.hasSubmitted || !!runner.practiceSummary;
  /** The boxes take letters only while the learner may answer and nothing is being checked. */
  const boardOpen = !!item && item.task === 'spell-word' && runner.canAttempt && !runner.isAwaitingGesture()
    && !runner.revealHeld;

  // Letter bank for spell-word: targets + tiered distractors, topped up to 5 from the letter group.
  const letterBank = useMemo(() => {
    if (!currentChallenge || currentChallenge.taskType !== 'spell-word') return [];
    const all = new Set<string>();
    (currentChallenge.targetLetters ?? currentChallenge.targetWord.split('')).forEach(l => all.add(l.toLowerCase()));
    (currentChallenge.distractorLetters ?? []).forEach(l => all.add(l.toLowerCase()));
    // The practice word's bank is its own letters and one far distractor (contract R5).
    for (const l of isPracticeWord(currentChallenge) ? [] : availableLetters) {
      if (all.size >= 5) break;
      all.add(l.toLowerCase());
    }
    const letters = Array.from(all);
    for (let i = letters.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    return letters;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentChallenge?.id]);
  const leverCtx = { letterGroup: data.letterGroup, stimuli, bank: letterBank, vowelFocus };

  // ── The BUILD commit (spell-word): the third letter IS the commit ────
  const commitBuild = useCallback((placed: (string | null)[]) => {
    if (!currentChallenge || !item) return;
    const correct = spellingMatches(currentChallenge, placed);
    // The practice word is ungraded: it stays out of the metrics and the diagnosis (contract R8, R11).
    if (practiceRef.current) {
      if (correct) setPracticeSolved(true);
      runner.commitGesture({ response: describeSpelling(placed), correct, cue: () => '',
        miss: correct ? undefined : cvcMiss(currentChallenge, placed) });
      return;
    }
    if (!firstBuildsRef.current.has(currentChallenge.id)) {
      firstBuildsRef.current.set(currentChallenge.id, placed.map(l => (l ?? '_').toLowerCase()).join(''));
    }
    const stats = soundStatsRef.current;
    placed.forEach((letter, i) => {
      const ok = (letter ?? '').toLowerCase() === item.letters[i];
      if (i === 1) { stats.vowelTried += 1; if (ok) stats.vowelOk += 1; }
      else { stats.consonantTried += 1; if (ok) stats.consonantOk += 1; }
    });
    if (!correct) errorPatternsRef.current.push(placed.map(l => l ?? '_').join(''));
    runner.commitGesture({ response: describeSpelling(placed), correct, cue: () => '',
      miss: correct ? undefined : cvcMiss(currentChallenge, placed) });
  }, [currentChallenge, item, runner]);

  const handleSelectLetter = useCallback((letter: string) => {
    if (!boardOpen) return;
    const target = activeSlotIndex ?? slotsRef.current.findIndex(s => s === null);
    if (target < 0) return;
    SoundManager.tap();
    const next = [...slotsRef.current];
    next[target] = letter;
    setBoard(next);
    if (next.every(s => s !== null)) commitBuild(next);
  }, [activeSlotIndex, boardOpen, commitBuild]);

  const handleSlotTap = useCallback((index: number) => {
    if (!boardOpen) return;
    const next = [...slotsRef.current];
    next[index] = null;
    setBoard(next);
    setActiveSlotIndex(index);
  }, [boardOpen]);

  // ── Hear It — never withdrawn by band or tier ─────────────────────
  // Asks for the WORD and stops: isolating the middle sound is the answer on two modes.
  // Silent and host-authored, so it is not a learner turn.
  const handleHearWord = () => {
    if (!item) return;
    SoundManager.tap();
    hearTapsRef.current += 1;
    setWordTapped(true);
    runner.requestHear(hearWordRequest(item.word));
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    tapTimerRef.current = setTimeout(() => setWordTapped(false), 1200);
  };

  // What the tutor and the observer are shown, republished every render. The lever set writes the support and
  // on-screen facts; a practice word carries no levers.
  useLayoutEffect(() => {
    if (!currentChallenge || !sessionChallenge) return;
    const levers = practice ? [] : CVC_LEVERS.declare(sessionChallenge, leverCtx, pulledLevers);
    workspace.current = {
      ...leverScene(cvcScene(currentChallenge, { boxes: slotsRef.current,
        tokens: leverOn(TOKENS_LEVER) ? tokensPushed : undefined, practice: !!practice }), {
        support: practice ? '' : CVC_LEVERS.support(sessionChallenge, leverCtx),
        onScreen: practice ? '' : CVC_LEVERS.onScreen(sessionChallenge, leverCtx, pulledLevers) }),
      levers,
      // A synchronous commit (the workspace runs it inside flushSync): the screen changes before this returns.
      pullLever: id => {
        const lever = levers.find(l => l.id === id);
        if (!lever) return `No lever ${id} on this item.`;
        if (lever.pulled) return `${id} is already pulled.`;
        if (lever.kind === 'simplify') {
          const simpler = CVC_LEVERS.simpler(sessionChallenge, leverCtx, id);
          if (!simpler || simpler.mode === 'make_word') return 'There is no easier word for this item.';
          setLeverState({ item: sessionChallenge.id, pulled: [...pulledLevers, id] });
          showPractice(simpler);
          setTokensPushed(0);
          setBoard(EMPTY);
          return { practice: cvcSpellerBoss.assignment(simpler) };
        }
        setLeverState({ item: sessionChallenge.id, pulled: [...pulledLevers, id] });
        return true;
      },
      endPractice: () => { showPractice(null); setTokensPushed(0); setBoard(EMPTY); },
    };
  });

  const judging = !!item && item.task === 'spell-word' && runner.isAwaitingGesture();

  const phaseResults = useMemo(() => phaseResultsFromSummary(challenges, runner.practiceSummary, (challenge) => ({
    label: challenge.targetWord,
    icon: challenge.emoji || '🔤',
  })), [runner.practiceSummary, challenges]);

  // ============================================================================
  // Render
  // ============================================================================

  if (!currentChallenge || !item) {
    return (
      <LuminaCard className={className}>
        <LuminaCardContent className="p-6">
          <p className="text-slate-400 text-center">No spelling challenges available.</p>
        </LuminaCardContent>
      </LuminaCard>
    );
  }

  const credited = runner.revealHeld || practiceSolved;
  const strip = leverOn(VOWEL_LEVER) ? vowelStrip(currentChallenge, data.letterGroup, stimuli) : [];
  const tokensOn = leverOn(TOKENS_LEVER);
  const middleModel = leverOn(MIDDLE_MODEL_LEVER) ? middleModelFor(currentChallenge, stimuli) : null;
  /** middle_model: another word in three boxes, the middle lit. Never a session word, picture or asked vowel. */
  const renderMiddleModel = () => middleModel && (
    <div data-lever="middle-model" aria-label="Middle sound model"
      className="flex items-center justify-center gap-3 rounded-2xl border border-cyan-300/20 bg-cyan-950/10 p-3">
      <span className="text-4xl" role="img" aria-label={middleModel.word}><LuminaDrawn set={drawnSet([middleModel.emoji])} emoji={middleModel.emoji} word={middleModel.word} grow={1.25} /></span>
      <div className="flex gap-1.5">
        {middleModel.sounds.map((sound, i) => (
          <span key={i} data-box={i} data-lit={i === 1 ? 'true' : undefined}
            className={`flex h-10 w-10 items-center justify-center rounded-lg border-2 text-lg font-bold ${i === 1
              ? 'border-cyan-300 bg-cyan-400/25 text-cyan-100' : 'border-white/15 bg-white/5 text-slate-400'}`}>
            {isPreReader ? '●' : sound}
          </span>
        ))}
      </div>
    </div>
  );
  const showPicture = currentChallenge.showPictureCue !== false && !!currentChallenge.emoji;
  const boardFlash: 'correct' | 'incorrect' | null = item.task !== 'spell-word' ? null
    : credited ? 'correct'
      // A checked miss stays on the board until Try again reopens it.
      : slots.every(s => s !== null) && !runner.canAttempt ? 'incorrect' : null;
  const stageWord = credited ? 'yes!' : judging ? 'let’s see…'
    : item.task === 'spell-word' ? 'fill the boxes' : 'middle sound?';

  // ── fill-vowel: the consonant frame. The blank stays a blank until credited.
  const renderFillVowel = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-2">
        <div className="w-20 h-20 rounded-xl bg-blue-500/15 border-2 border-blue-500/30 flex items-center justify-center text-3xl font-bold uppercase text-blue-300">
          {item.letters[0]}
        </div>
        <div
          data-pip-object="gap"
          data-cvc-reward={credited ? 'true' : undefined}
          className={`w-20 h-20 rounded-xl border-2 border-dashed flex items-center justify-center text-3xl font-bold uppercase transition-all ${
            credited
              ? 'bg-emerald-500/30 border-emerald-400/60 text-emerald-200 animate-bounce'
              : 'bg-slate-800/40 border-slate-500/40 text-slate-500 animate-pulse'
          }`}
        >
          {credited ? item.vowelLetter : '?'}
        </div>
        <div className="w-20 h-20 rounded-xl bg-blue-500/15 border-2 border-blue-500/30 flex items-center justify-center text-3xl font-bold uppercase text-blue-300">
          {item.letters[2]}
        </div>
      </div>
      {credited && vowelKeyword(item.vowelLetter) && (
        <p className="text-center text-emerald-300 text-sm">like {vowelKeyword(item.vowelLetter)}</p>
      )}
    </div>
  );

  // ── spell-word: Elkonin boxes + letter bank. The third letter landing is the commit.
  const renderSpellWord = () => (
    <div className="space-y-5">
      {showPicture && (
        <LuminaPanel className="flex items-center justify-center px-5 py-3">
          <span
            data-pip-object="picture"
            className="text-4xl"
            role="img"
            aria-label={currentChallenge.imageDescription || currentChallenge.targetWord}
          >
            <LuminaPicture set={pictures} word={currentChallenge.targetWord} emoji={currentChallenge.emoji} emojiSize="text-4xl" moves={credited} />
          </span>
        </LuminaPanel>
      )}

      {/* sound_tokens: three blank tokens. The learner says each sound and taps the next token into its box,
          left to right. A token carries no letter. */}
      {tokensOn && (
        <div data-lever="sound-tokens" className="flex items-center justify-center gap-3">
          {[0, 1, 2].map(i => (
            <button key={i} aria-label={`sound token ${i + 1}`} data-lever-token={i < tokensPushed ? 'pushed' : 'waiting'}
              disabled={i !== tokensPushed || !boardOpen}
              onClick={() => { SoundManager.tap(); setTokensPushed(n => (n === i ? n + 1 : n)); }}
              className={`w-20 flex justify-center ${i === tokensPushed && boardOpen ? 'cursor-pointer' : 'cursor-default'}`}>
              <span className={`h-8 w-8 rounded-full border-2 transition-all ${i < tokensPushed
                ? 'border-amber-300/20 bg-transparent'
                : i === tokensPushed ? 'border-amber-300 bg-amber-300/70 animate-pulse' : 'border-amber-300/50 bg-amber-300/40'}`} />
            </button>
          ))}
        </div>
      )}

      <div data-pip-object="boxes" className="flex items-center justify-center gap-3">
        {slots.map((letter, index) => {
          const isActive = activeSlotIndex === index && boardOpen;
          const slotState: DropZoneState = boardFlash
            ?? (letter !== null ? 'filled' : isActive ? 'dragOver' : 'idle');
          return (
            <button
              key={index}
              data-pip-object={`box-${index}`}
              onClick={() => handleSlotTap(index)}
              disabled={!boardOpen}
              aria-label={`box ${index + 1}`}
              className={`
                relative w-20 h-20 rounded-xl border-2 flex items-center justify-center
                text-3xl font-bold uppercase transition-all duration-200 cursor-pointer select-none
                ${dropZoneStateClass(slotState)}
                ${slotState === 'correct' ? motion.pop : ''}
                ${slotState === 'incorrect' ? motion.shake : ''}
              `}
            >
              {letter ? <span>{letter}</span> : <span className="text-lg">?</span>}
              {tokensOn && index < tokensPushed && (
                <span data-lever="token-in-box" aria-hidden
                  className="absolute top-1 right-1 h-3 w-3 rounded-full bg-amber-300/80" />
              )}
            </button>
          );
        })}
      </div>

      {/* vowel_keywords: every vowel of the group with its keyword picture, all alike. */}
      {strip.length > 0 && (
        <div data-lever="vowel-strip" className="flex items-end justify-center gap-3">
          {strip.map(v => (
            <div key={v.letter} className="flex flex-col items-center rounded-lg border border-red-500/20 bg-red-500/10 px-2 py-1">
              <span className="text-2xl" role="img" aria-label={v.word}><LuminaDrawn set={drawnSet(strip.map(s => s.emoji))} emoji={v.emoji} word={v.word} grow={1.5} /></span>
              <span className="text-lg font-bold text-red-300">{v.letter}</span>
            </div>
          ))}
        </div>
      )}

      <LuminaPanel className="p-4">
        <div className="flex flex-wrap gap-3 justify-center">
          {letterBank.map((letter, index) => {
            // consonant_keywords: a keyword picture under every consonant, distractors included.
            const keyword = leverOn(KEYWORD_LEVER) && !VOWELS.has(letter) ? keywordFor(letter, stimuli) : null;
            return (
            <div key={`${letter}-${index}`} className="flex flex-col items-center gap-1">
            <button
              aria-label={`letter ${letter}`}
              onClick={() => handleSelectLetter(letter)}
              disabled={!boardOpen || activeSlotIndex === null}
              className={`
                w-12 h-12 rounded-lg border-2 flex items-center justify-center
                text-xl font-bold uppercase transition-all duration-150
                cursor-pointer select-none hover:scale-110
                ${VOWELS.has(letter)
                  ? 'bg-red-500/15 border-red-500/30 text-red-300 hover:bg-red-500/25'
                  : 'bg-blue-500/15 border-blue-500/30 text-blue-300 hover:bg-blue-500/25'
                }
                ${(!boardOpen || activeSlotIndex === null) ? 'opacity-40 cursor-not-allowed hover:scale-100' : ''}
              `}
            >
              {letter}
            </button>
            {keyword && <span data-lever="bank-keyword" className="text-xl" role="img" aria-label={keyword.word}>{keyword.emoji}</span>}
            </div>
            );
          })}
        </div>
      </LuminaPanel>
    </div>
  );

  // ── word-sort: the current word's picture, plus the columns built out of answers ALREADY
  //    credited. A column is labelled the moment its first word is credited, never before.
  const renderWordSort = () => {
    const columns = Array.from(new Set(sorted.map((s) => s.vowel)));
    return (
      <div className="space-y-5">
        {showPicture && (
          <div className="flex justify-center">
            <span data-pip-object="picture"
              className="text-5xl" role="img" aria-label={currentChallenge.imageDescription || currentChallenge.targetWord}>
              <LuminaPicture set={pictures} word={currentChallenge.targetWord} emoji={currentChallenge.emoji} emojiSize="text-5xl" moves={credited} />
            </span>
          </div>
        )}
        {credited && (
          <p className="text-center text-emerald-300 text-lg font-black" data-cvc-reward="true">
            {item.vowelLetter.toUpperCase()}
            {vowelKeyword(item.vowelLetter) ? <span className="text-sm font-normal text-emerald-300/80"> — like {vowelKeyword(item.vowelLetter)}</span> : null}
          </p>
        )}
        {columns.length > 0 && (
          <div className="flex items-start justify-center gap-4">
            {columns.map((vowel) => (
              <div key={vowel} className="rounded-2xl bg-white/5 border-2 border-white/10 px-4 py-3 min-w-[110px]">
                <div className="text-center text-2xl font-black text-emerald-300 uppercase">{vowel}</div>
                <div className="text-center text-[10px] text-slate-500 mb-2">like {vowelKeyword(vowel)}</div>
                <div className="flex flex-col items-center gap-1">
                  {sorted.filter((s) => s.vowel === vowel).map((s) => (
                    <span key={s.id} className="text-2xl" role="img" aria-label={s.word}><LuminaDrawn set={drawnSet(sorted.map(x => x.emoji || '•'))} emoji={s.emoji || '•'} word={s.word} grow={1.5} /></span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <LuminaCard className={className}>
      <LuminaCardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <LuminaCardTitle className="text-lg">{title}</LuminaCardTitle>
            {/* Grade / mode badges are adult chrome — hidden for pre-readers. */}
            {!isPreReader && (
              <div className="flex items-center gap-2">
                {/* The vowel badge appears only when the objective NAMED a vowel: labelling an
                    unscoped session "Short A" would be both wrong and a hint. */}
                {vowelFocus && (
                  <LuminaBadge className="text-xs">{VOWEL_LABELS[vowelFocus] || vowelFocus}</LuminaBadge>
                )}
                <LuminaBadge accent="emerald" className="text-xs">{TASK_BADGE[item.task]}</LuminaBadge>
              </div>
            )}
          </div>
          <LuminaBadge accent="cyan" className="text-xs">
            {item.task === 'spell-word' ? 'Build it' : 'Say it out loud'}
          </LuminaBadge>
        </div>
      </LuminaCardHeader>

      <LuminaCardContent className="space-y-4">
        {!showSummary && (
          <>
            {!isPreReader && challenges.length > 0 && (
              <div className="mb-2 flex justify-center">
                <LuminaChallengeCounter current={currentIndex + 1} total={challenges.length} variant="dots" />
              </div>
            )}

            {/* One audio affordance, all modes: hear the word again. It never stretches and
                never isolates a sound — that is the answer. */}
            <div className="flex items-center justify-center">
              <button
                onClick={handleHearWord}
                aria-label="hear the word"
                className={`
                  flex items-center rounded-full px-5 py-2.5 text-sm font-medium border-2 transition-all cursor-pointer
                  ${wordTapped
                    ? 'bg-amber-500/25 border-amber-400/60 text-amber-200 scale-105'
                    : 'bg-amber-500/15 border-amber-500/30 hover:bg-amber-500/25 hover:scale-105 text-amber-300'}
                `}
              >
                <SpeakerIcon className="text-amber-300 mr-1.5" size="w-5 h-5" /> Hear It
              </button>
            </div>

            {/* Pip's dock sits above the stage: a pointer to the gap, picture or boxes never
                crosses the letter bank below them. */}
            <PipDock />

            <PipWorkspace className="space-y-4">
              {item.task !== 'spell-word' && renderMiddleModel()}
              {item.task === 'fill-vowel' && renderFillVowel()}
              {item.task === 'spell-word' && renderSpellWord()}
              {item.task === 'word-sort' && renderWordSort()}
            </PipWorkspace>

            <div className="text-center text-xs uppercase tracking-[0.25em] text-cyan-300">{stageWord}</div>

            {!isPreReader && (
              <p className="text-center text-xs text-slate-500">
                {item.task === 'spell-word'
                  ? 'Tap “Hear It” for the word, then put a letter in each box.'
                  : 'Tap “Hear It” for the word, then say the middle sound.'}
              </p>
            )}
          </>
        )}

        {showSummary && (
          <PhaseSummaryPanel
            phases={phaseResults}
            overallScore={practiceScore(runner.practiceSummary) ?? (evaluation.submittedResult?.score ?? runner.teachingResult?.accuracy)}
            durationMs={evaluation.elapsedMs}
            heading="Sounds and Letters Complete!"
            celebrationMessage={`You got ${runner.practiceSummary?.solvedCount ?? 0} word${runner.practiceSummary?.solvedCount === 1 ? '' : 's'}!`}
          />
        )}
      </LuminaCardContent>
    </LuminaCard>
  );
}

/** make_word's metrics in this primitive's shape. */
const makeWordMetrics = (s: LetterBuildSummary): CvcSpellerMetrics => ({ type: 'cvc-speller', taskType: 'make-word',
  wordsSpelledCorrectly: s.solved, wordsTotal: s.total, vowelAccuracy: s.accuracy, consonantAccuracy: s.accuracy,
  commonErrors: [], stretchUsed: 0, attemptsCount: s.attemptsCount });

/** The open build (`make_word`) on the shared letter build surface, wired from this boss. */
function MakeWordSurface({ data, className, runtimePlanItemId }: CvcSpellerProps) {
  const boss = useMemo(() => {
    const tier = data.supportTier ?? 'medium';
    const levers = cvcBuildLevers({ letterGroup: data.letterGroup, stimuli: sessionStimuli([]), bank: [] }, tier);
    return { assignment: (item: LetterBuildItem) => cvcSpellerBoss.assignment({ ...item, mode: 'make_word', supportTier: tier }), levers };
  }, [data.supportTier, data.letterGroup]);
  return <LetterBuildSurface primitiveId="cvc-speller" className={className} runtimePlanItemId={runtimePlanItemId}
    data={{ ...data, task: 'letter_build', buildItems: data.buildItems ?? [] } as never} metrics={makeWordMetrics} boss={boss} />;
}

/** One mount, one shape: the open build (`make_word`) runs on the shared letter build surface. */
function CvcSpellerHost(props: CvcSpellerProps) {
  return props.data.task === 'letter_build' ? <MakeWordSurface {...props} /> : <CvcSpellerSurface {...props} />;
}

// The teaching workspace is the only path: an unbound mount shows the "needs the tutor" card.
const CvcSpeller = withWorkspaceOnly<CvcSpellerProps>('cvc-speller', CvcSpellerHost, props => props.data.title);

export default CvcSpeller;
