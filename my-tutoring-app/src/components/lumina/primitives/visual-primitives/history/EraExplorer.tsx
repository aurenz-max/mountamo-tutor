'use client';

/**
 * EraExplorer — wired to the live tutor by its boss (`eraExplorer.card.ts` +
 * `eraExplorer.boss.ts`, the spoken preset); it runs only on the shared tutor/JEV
 * teaching workspace. The observer judges each spoken pick and the runtime owns progression. On
 * era_sort and era_compare the three choices are also buttons, checked in code (USER 2026-12-27,
 * Never block a tap). There is no Next or Check button, no mic panel, and no answer on screen before credit. An
 * unbound mount shows the shared "needs the tutor" card; the adapter refuses a
 * lesson with no askable challenge.
 *
 * ⭐ ALL FOUR EVAL MODES ARE SPOKEN. lens_id says which lens, era_sort says
 * when, era_compare says which of two past times, cause_of_change says why. The
 * click era answered every one by tapping one of three bins and pressing Check,
 * and the costume test cleared the board in one pass: a child who cannot reason
 * about continuity and change can still tap a box.
 *
 * WHAT THE JUDGED SURFACE DELETES, and why each was the answer rather than
 * chrome:
 *  - the CHECK button and the two-strikes REVEAL ladder — the tutor's verdict
 *    is the check, and its correction is the second try.
 *  - the NEXT button and the "Start the Questions" explore gate — the runtime
 *    owns progression, so neither has anything to advance.
 *  - tap-to-hear the question: with the tutor present, the learner asks it to repeat.
 *  - the HINT DISCLOSURE — a hint the child dispenses to themselves is not a
 *    scaffold the tier can withdraw; the levers (`eraExplorerLevers.ts`) help instead.
 *  - the EXPLANATION under the choices — it names the answer, so it is a
 *    reveal, and reveals ride `runner.revealHeld` (18b).
 *
 * WHAT IT KEEPS, deliberately: the ERA CARD. This primitive is open-book by
 * design — the lens bodies are the evidence and consulting them IS the
 * historian's method, so the card is the PAGE in the teacher-at-a-table
 * picture, not apparatus. Its read-aloud (a silent host request) is the
 * pre-reader's only channel to that evidence and asks for a lens body, never a
 * statement or an option. `lensAccess: 'collapsible'` still folds it away between items at the
 * hard tier — the one L3 lever that survives as a render lever.
 *
 * Asks, build gates, the key and the scene live in `eraExplorerDomain.ts`.
 */

import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  LuminaCard,
  LuminaCardHeader,
  LuminaCardTitle,
  LuminaCardContent,
  LuminaBadge,
  LuminaButton,
  LuminaPanel,
  LuminaPrompt,
  LuminaSectionLabel,
  LuminaChallengeCounter,
  LuminaChip,
  LuminaReadAloud,
  type LuminaAccent,
  LuminaDrawn,
} from '../../../ui';
import { drawnSet } from '../../../things/things';
import {
  usePrimitiveEvaluation,
  type PrimitiveEvaluationResult,
} from '../../../evaluation';
import type { EraExplorerMetrics } from '../../../evaluation/types';
import { SoundManager } from '../../../utils/SoundManager';
import PhaseSummaryPanel, { type PhaseResult } from '../../../components/PhaseSummaryPanel';
import { phaseResultsFromSummary, practiceScore } from '../../../hooks/usePhaseResults';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { useWorkspaceRunner, type TeachingEvaluationResult }
  from '../../../components/live-activity/runtime/useWorkspaceRunner';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import { leverScene } from '../../../components/live-activity/bossLevers';
import {
  correctChoiceOf,
  eraItems,
  eraScene,
  eraTouchable,
  hearCardRequest,
  touchedEra,
  type EraExplorerItem,
  type EraKind,
  type EraTier,
} from './eraExplorerDomain';
import {
  ERA_LEVERS, MODEL_CHANGE_LEVER, MODEL_TAGS, SIDE_BY_SIDE_LEVER, TWO_CHECKS_LEVER,
  changeModelFor, eraLeverSession, startingLevers, twoChecksFor,
} from './eraExplorerLevers';
import { eraExplorerBoss } from './eraExplorer.boss';

// ============================================================================
// Data Types (Single Source of Truth)
// ============================================================================

/**
 * The four historian's moves this primitive evaluates — the eval-mode ladder.
 * Each is a DIFFERENT SKILL over the same era card, not a difficulty level:
 *
 *   lens_id          locate the detail in its lens        (β 2.0)
 *   era_sort         only then / only now / both          (β 3.5)
 *   era_compare      this era / the era before / both     (β 5.0)
 *   cause_of_change  why life changed                     (β 6.5)
 */
export type EraChallengeType = EraKind;

/**
 * Within-mode support tier. Second field of the two-field contract: the eval
 * mode says WHICH historian move, this says HOW MUCH help inside it: where the
 * levers start (`startingLevers`, eraExplorerLevers.ts), when the model comes
 * (the lever set's `support`), and `lensAccess`. Set by the generator from
 * `config.difficulty`.
 */
export type EraSupportTier = EraTier;

/** Retained for the generator's structural axis, which still emits it.
 *  The judged loop no longer renders a hint disclosure. */
export type EraHintLevel = 'named_lens' | 'generic' | 'none';

/** One lens on the era: daily life, technology, school & work, etc. */
export interface EraLens {
  title: string;
  body: string;
  /** Single depicting emoji for the lens tab. */
  icon: string;
}

/** The period immediately before the main era — the era_compare study material. */
export interface EraPriorEra {
  name: string;
  body: string;
}

export interface EraExplorerChallenge {
  id: string;
  /** Which historian's move this challenge asks for. Drives the ask and the menu. */
  type: EraChallengeType;
  /**
   * The stimulus to judge — now READ ALOUD, which raises the stakes on every
   * leak audit: the click era printed it beside three buttons, so a statement
   * carrying its own answer cost a guess; spoken it costs the whole item.
   */
  statement: string;
  /**
   * The three choices, ALWAYS built by the generator — from session data for the
   * fixed-bin modes, from the emitted causes for cause_of_change. They are the
   * spoken MENU now, and nothing prints them before the affirmation.
   */
  options: string[];
  /** Index into `options`. Derived in code from the generator's answer text. */
  correctIndex: number;
  /** Why that answer is right — rendered behind `revealHeld`, never spoken. */
  explanation: string;
  /** Which lens to re-read. Retained on the payload; nothing names a lens before credit. */
  lensHint?: string;

  // ---- Support tier (generator-side; see EraSupportTier) ----
  showStrategy?: boolean;
  hintLevel?: EraHintLevel;
  showBinCaptions?: boolean;
}

export interface EraExplorerData {
  title: string;
  description: string;
  /** The era under exploration — doubles as an answer-choice label. */
  eraName: string;
  /** Kid-readable period tag, e.g. "about 150 years ago" or "1850–1900". */
  eraPeriod: string;
  /** The period just before. Rendered only when the session sorts across eras. */
  priorEra: EraPriorEra;
  /** Exactly 3 lenses. The open-book source the student consults. */
  lenses: EraLens[];
  /** 4-6 challenges. REQUIRED for the judged loop. */
  challenges: EraExplorerChallenge[];

  /**
   * Session-level task identity: the one type when single-mode, 'mixed' when the
   * session spans several. REPRESENTATIVE METADATA ONLY — every ask is built
   * from the per-challenge `type`.
   */
  challengeType: EraChallengeType | 'mixed';
  /** Canonical grade key ('K'|'1'…) stamped by the generator for band-gating. */
  gradeLevel?: string;

  // ---- Support tier, session scope ----
  supportTier?: EraSupportTier;
  /** Retained on the payload; the explore gate died with the Start button. */
  requireAllLenses?: boolean;
  /**
   * Whether the era cards sit open beside the question or fold away between
   * items. Never 'hidden' — era analysis is open-book by design, so the hard
   * tier withdraws the source from the eye, not from the student.
   */
  lensAccess?: 'open' | 'collapsible';

  // Evaluation props (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<EraExplorerMetrics>) => void;
}

export interface EraExplorerProps {
  data: EraExplorerData;
  className?: string;
  runtimePlanItemId?: string;
  /** The RESOLVED plan mode, kept exactly as mounted. */
  runtimeEvalMode?: string;
}

// ============================================================================
// Presentation constants
// ============================================================================

const MODE_META: Record<EraKind, { badge: string; icon: string; accent: LuminaAccent }> = {
  lens_id: { badge: 'Find the Lens', icon: '🔍', accent: 'amber' },
  era_sort: { badge: 'Then, Now, or Both', icon: '🏛️', accent: 'cyan' },
  era_compare: { badge: 'Compare Two Eras', icon: '🕰️', accent: 'purple' },
  cause_of_change: { badge: 'Why Life Changed', icon: '🔗', accent: 'emerald' },
};

interface RevealPayload {
  item: EraExplorerItem;
  line: string;
  note?: string;
}

// ============================================================================
// The era card — the SOURCE, and the one thing the port deliberately keeps
// ============================================================================

/**
 * Answer-leak walk, in PIXELS rather than strings: does anything here equal
 * what the child is about to be asked to say?
 *  - the lens TITLES are the `lens_id` menu, which the ask states aloud every
 *    round by construction (the mats rule) — printing them discloses nothing
 *    the question does not.
 *  - the lens BODIES are the evidence, and reading evidence is the skill.
 *  - the ERA NAME is an `era_sort` / `era_compare` option label, and again the
 *    ask names all three every round.
 * Nothing here names WHICH option is right, which is the only thing that would
 * make it a leak.
 */
const EraSourceCard: React.FC<{
  lenses: EraLens[];
  eraName: string;
  eraPeriod: string;
  priorEra?: EraPriorEra;
  showPriorEra: boolean;
  activeLens: number;
  /** Which lenses this session has already opened — the `pop` / `tap` fork.
   *  Not a gate on anything: the explore GATE died with the Start button. */
  visitedLenses: Set<number>;
  onSelectLens: (index: number) => void;
  onReadLens: (lens: EraLens) => void;
  isPreReader: boolean;
  speaking: boolean;
  /** The lens_id help lever `side_by_side`: every card open at once, each under its lens name, nothing marked. */
  sideBySide?: boolean;
}> = ({
  lenses, eraName, eraPeriod, priorEra, showPriorEra,
  activeLens, visitedLenses, onSelectLens, onReadLens, isPreReader, speaking, sideBySide,
}) => (
  <div className="space-y-3">
    <div className="flex items-baseline justify-between gap-2">
      <LuminaSectionLabel accent="amber" size="sm">{eraName}</LuminaSectionLabel>
      <span className="text-[11px] text-slate-500">{eraPeriod}</span>
    </div>

    {sideBySide ? (
      <div data-lever="side-by-side" className="grid gap-2 sm:grid-cols-3">
        {lenses.map((lens) => (
          <LuminaPanel key={lens.title} accent="amber" className="py-3 space-y-2">
            <p className="text-xs font-semibold text-amber-200"><span className="mr-1">{lens.icon}</span>{lens.title}</p>
            <p className="text-slate-200 text-sm leading-relaxed">{lens.body}</p>
            <LuminaReadAloud size={isPreReader ? 'lg' : 'sm'} speaking={speaking} label="Read this to me"
              onClick={() => onReadLens(lens)} />
          </LuminaPanel>
        ))}
      </div>
    ) : (<>
    <div className="flex gap-1 overflow-x-auto pb-1">
      {lenses.map((lens, i) => (
        <LuminaButton
          key={lens.title}
          tone={activeLens === i ? 'ghost' : 'subtle'}
          className={`shrink-0 text-xs px-3 py-2 h-auto ${
            activeLens === i ? 'text-slate-100' : 'text-slate-400'
          }`}
          onClick={() => {
            // A lens opening for the FIRST time reveals a card the learner has
            // not seen (`pop`); a revisit is a tab switch (`tap`). The bin
            // sounds went out WITH the bins — `select()` has nothing left to
            // confirm now that no answer is tapped.
            if (visitedLenses.has(i)) SoundManager.tap();
            else SoundManager.pop();
            onSelectLens(i);
          }}
        >
          <span className="mr-1">{lens.icon}</span>
          {lens.title}
        </LuminaButton>
      ))}
    </div>

    {lenses[activeLens] && (
      <LuminaPanel accent="amber" className="py-3">
        <p className="text-slate-200 text-sm leading-relaxed">{lenses[activeLens].body}</p>
        <div className="mt-3">
          {/* The pre-reader's channel to the evidence. Question-side by
              construction: it speaks a lens BODY, never a statement, never an
              option, never a verdict. */}
          <LuminaReadAloud
            size={isPreReader ? 'lg' : 'sm'}
            speaking={speaking}
            label="Read this to me"
            onClick={() => onReadLens(lenses[activeLens])}
          />
        </div>
      </LuminaPanel>
    )}
    </>)}

    {showPriorEra && priorEra && (
      <div className="space-y-2">
        <LuminaSectionLabel accent="purple" size="sm">Before that: {priorEra.name}</LuminaSectionLabel>
        <LuminaPanel accent="purple" className="py-3">
          <p className="text-slate-300 text-sm leading-relaxed">{priorEra.body}</p>
        </LuminaPanel>
      </div>
    )}
  </div>
);

// ============================================================================
// Component
// ============================================================================

const EraExplorerSurface: React.FC<EraExplorerProps> = ({ data, className, runtimePlanItemId }) => {
  const {
    title,
    eraName,
    eraPeriod,
    priorEra,
    lenses = [],
    challenges = [],
    gradeLevel,
    supportTier,
    lensAccess = 'open',
    instanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    onEvaluationSubmit,
  } = data;

  const resolvedInstanceId = instanceId ?? 'era-explorer';
  const workspace = useRef<TeachingWorkspace | null>(null);

  /** K-1 cannot read the lens bodies or the statement — the tutor's voice is
   *  their only channel, so the source read-aloud is sized to the tap tier. */
  const isPreReader = gradeLevel === 'K' || gradeLevel === '1';

  const items = useMemo(
    () => eraItems({ eraName, priorEra, lenses, challenges, supportTier }),
    [eraName, priorEra, lenses, challenges, supportTier],
  );
  const needsPriorEra = useMemo(() => items.some((i) => i.kind === 'era_compare'), [items]);

  // ── Source state (the page, not the answer) ───────────────────────────────
  const [activeLens, setActiveLens] = useState(0);
  const [visitedLenses, setVisitedLenses] = useState<Set<number>>(() => new Set([0]));
  const openLens = useCallback((index: number) => {
    setActiveLens(index);
    setVisitedLenses((prev) => (prev.has(index) ? prev : new Set(prev).add(index)));
  }, []);
  /**
   * Hard tier only: the student has re-opened the era cards for THIS item.
   * Re-folded on every advance — otherwise one tap would downgrade the rest of
   * the session to the open-source tier.
   */
  const [sourceRevealed, setSourceRevealed] = useState(false);

  // In-item levers (`eraExplorerLevers.ts`), keyed by the session item they were pulled on, and the easier practice
  // item a simplify lever puts in place of the session item until the observer returns to it.
  const [leverState, setLeverState] = useState<{ item: string; pulled: string[] }>({ item: '', pulled: [] });
  const [practice, setPractice] = useState<EraExplorerItem | null>(null);
  const session = useMemo(() => eraLeverSession(items, { eraName, priorEra, lenses }), [items, eraName, priorEra, lenses]);

  /** The reveal payload (18b): set in `onAffirmed`, rendered behind
   *  `runner.revealHeld`, deliberately NOT cleared in `onItemOpened` — the
   *  runner fires both in ONE dispatch on the advance path, so clearing there
   *  paints the reveal on the last item and nowhere else. */
  const [reveal, setReveal] = useState<RevealPayload | null>(null);
  /** The choice button the learner touched on the open item. */
  const [picked, setPicked] = useState<number | null>(null);

  const evaluation = usePrimitiveEvaluation<EraExplorerMetrics>({
    primitiveType: 'era-explorer',
    instanceId: resolvedInstanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    onSubmit: onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  const sessionChallengeType: EraExplorerMetrics['challengeType'] = useMemo(() => {
    const kinds = Array.from(new Set(items.map((i) => i.kind)));
    return kinds.length === 1 ? kinds[0] : 'mixed';
  }, [items]);

  const finish = (summary: TeachingEvaluationResult) => {
    const metrics: EraExplorerMetrics = {
      type: 'era-explorer',
      challengeType: items.length > 0 ? sessionChallengeType : (data.challengeType ?? 'mixed'),
      totalChallenges: items.length,
      correctCount: summary.solvedCount,
      attemptsCount: summary.attemptsCount,
      firstTryCount: summary.firstTryCount,
      // The source read-aloud is BASELINE ACCESS to an open-book primitive, not
      // a hint, and there is no hint disclosure left to count. Reported honestly
      // rather than repurposed to keep a field non-zero.
      hintsViewed: 0,
      overallAccuracy: summary.accuracy,
      averageAttemptsPerChallenge: items.length
        ? Math.round((summary.attemptsCount / items.length) * 10) / 10
        : 0,
    };

    evaluation.submitResult(
      summary.passed,
      summary.accuracy,
      metrics,
      { eraName, challengeResults: summary.outcomes, learningResponses: summary.learningResponses,
        teachingAttempts: summary.teachingAttempts, assistanceProvenance: summary.assistanceProvenance },
      undefined,
      summary.diagnosisEvidence,
    );
  };

  const runner = useWorkspaceRunner<EraExplorerItem>({
    primitiveId: 'era-explorer',
    assignment: eraExplorerBoss.assignment,
    items,
    workspace,
    objectiveId,
    planItemId: runtimePlanItemId,
    // The SESSION's mode, from the mount: a mount's identity must not change while the workspace owns it.
    instanceId: resolvedInstanceId,
    onFinished: finish,
    onItemOpened: () => {
      // The page lever, re-applied per item: at the hard tier the source folds
      // away again, so one tap cannot downgrade the rest of the session.
      setPractice(null);
      setSourceRevealed(false);
      setPicked(null);
    },
    // A retry keeps a practice item on screen; only the return to the full item removes it.
    onCorrectionRetry: () => { setSourceRevealed(false); setPicked(null); },
    onPracticeClosed: () => { setPractice(null); setSourceRevealed(false); setPicked(null); },
    onAffirmed: (item) => {
      const c = correctChoiceOf(item);
      setReveal({ item, line: c.label, note: item.explanation });
    },
  });
  const showSummary = evaluation.hasSubmitted || !!runner.practiceSummary;

  /** What is on screen: the practice item while a simplify lever holds it, else the session item. */
  const sessionItem = runner.currentItem;
  const shownItem = practice ?? sessionItem;
  const starting = practice || !sessionItem ? [] : startingLevers(sessionItem.tier, sessionItem);
  const pulledLevers = practice || !sessionItem || leverState.item !== sessionItem.id ? [] : leverState.pulled;
  const leverOn = (id: string) => !practice && (starting.includes(id) || pulledLevers.includes(id));
  const sideBySide = leverOn(SIDE_BY_SIDE_LEVER);
  const sourceVisible = lensAccess === 'open' || sourceRevealed || sideBySide;
  const checks = sessionItem && leverOn(TWO_CHECKS_LEVER) ? twoChecksFor(sessionItem, session) : null;
  const changeModel = sessionItem && leverOn(MODEL_CHANGE_LEVER) ? changeModelFor(sessionItem, session) : null;

  // What the tutor and the observer are shown, republished every render. No demonstration targets and no
  // presentation; every item is answerable once it opens.
  useLayoutEffect(() => {
    if (!sessionItem || !shownItem) return;
    const scene = eraScene(shownItem, data, { cardsOpen: sourceVisible, readsAloud: isPreReader, practice: !!practice });
    // No lever on a practice item: it is practice, and the full item's levers come back with it.
    const levers = practice ? [] : ERA_LEVERS.declare(sessionItem, session, pulledLevers);
    workspace.current = {
      ...leverScene(scene, {
        support: practice ? '' : ERA_LEVERS.support(sessionItem, session),
        onScreen: practice ? '' : ERA_LEVERS.onScreen(sessionItem, session, [...starting, ...pulledLevers]) }),
      levers,
      pullLever: (id: string) => {
        const lever = levers.find((l) => l.id === id);
        if (practice || !lever) return `No lever ${id} on this item.`;
        if (lever.pulled) return `${id} is already on screen.`;
        const next = { item: sessionItem.id, pulled: [...pulledLevers, id] };
        if (lever.kind === 'simplify') {
          const easier = ERA_LEVERS.simpler(sessionItem, session, id);
          if (!easier) return 'This item is already the plainest of its kind.';
          setLeverState(next); setPractice(easier);
          return { practice: eraExplorerBoss.assignment(easier) };
        }
        setLeverState(next);
        return true as const;
      },
      endPractice: () => setPractice(null),
    };
  });

  const showReveal = runner.revealHeld && reveal !== null;

  // ── A touched choice (era_sort, era_compare) ──────────────────────────────
  /** Open while the tutor speaks or listens, and after a wrong answer before it is reopened. */
  const pickOpen = runner.running && !runner.currentSolved && !runner.practiceSolved;
  const pickChoice = (index: number) => {
    const answered = shownItem && pickOpen ? touchedEra(shownItem, index) : null;
    if (!answered) return;
    SoundManager.select();
    runner.commitGesture({ ...answered, cue: () => '' });
    // After the commit: a touch that reopens a wrong-answered item clears the old pick first.
    setPicked(index);
  };

  // ── The source read-aloud: a silent host request, never a choice ──────────
  const readLens = (lens: EraLens) => {
    if (lens?.body) runner.requestHear(hearCardRequest(lens.title, lens.body));
  };

  // ── Phase summary ─────────────────────────────────────────────────────────
  const phaseResults = useMemo<PhaseResult[]>(() => {
    if (!runner.practiceSummary) return [];
    return phaseResultsFromSummary(items, runner.practiceSummary, (item) => {
      const meta = MODE_META[item.kind];
      return { label: meta.badge, icon: meta.icon };
    });
  }, [runner.practiceSummary, items]);

  /** WHICH item is on the bench right now: the reveal renders its OWN item while it is held. */
  const staged = showReveal && reveal ? reveal.item : shownItem;
  const modeMeta = MODE_META[staged?.kind ?? 'era_sort'];

  const sourceCardEl = lenses.length > 0 ? (
    <EraSourceCard
      lenses={lenses}
      eraName={eraName}
      eraPeriod={eraPeriod}
      priorEra={priorEra}
      showPriorEra={needsPriorEra}
      activeLens={Math.min(activeLens, Math.max(lenses.length - 1, 0))}
      visitedLenses={visitedLenses}
      onSelectLens={openLens}
      onReadLens={readLens}
      isPreReader={isPreReader}
      speaking={runner.tutorSpeaking}
      sideBySide={sideBySide}
    />
  ) : null;

  if (items.length === 0) {
    return (
      <LuminaCard className={className}>
        <LuminaCardHeader className="pb-3">
          <LuminaCardTitle className="text-lg">{title}</LuminaCardTitle>
        </LuminaCardHeader>
        <LuminaCardContent className="space-y-4">
          {sourceCardEl ?? (
            <p className="text-slate-400 text-center">No era cards available.</p>
          )}
        </LuminaCardContent>
      </LuminaCard>
    );
  }

  return (
    <LuminaCard className={className}>
      <LuminaCardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <LuminaCardTitle className="text-lg">{title}</LuminaCardTitle>
          {!showSummary && staged && (
            <LuminaBadge accent={modeMeta.accent} className="text-xs">
              {modeMeta.icon} {modeMeta.badge}
            </LuminaBadge>
          )}
        </div>
      </LuminaCardHeader>

      <LuminaCardContent className="space-y-4">
        {!showSummary && (
          <>
            <div className="flex items-center justify-center gap-4">
              <LuminaChallengeCounter
                current={Math.min(runner.currentIndex + 1, items.length)}
                total={items.length}
                variant="dots"
              />
            </div>

            {/* THE STATEMENT. The question side, printed for a reader and read
                aloud for everyone — no captions, no hint, no explanation until
                the answer is credited. */}
            {/* Pip outlines the statement as a whole and never a choice. */}
            <PipDock />
            {practice && !showReveal && (
              <div className="text-center text-xs text-amber-300" data-practice>Practice — an easier one first</div>
            )}
            {staged && (
              <PipWorkspace>
                <LuminaPrompt data-pip-object="stimulus" accent="amber" center>
                  {staged.statement}
                </LuminaPrompt>
              </PipWorkspace>
            )}

            {/* The menu the ask says aloud, the same three in the same order on every item: say one or touch it. */}
            {staged && eraTouchable(staged) && (
              <div className="flex flex-wrap justify-center gap-2" data-era-menu>
                {staged.choices.map((choice, i) => (
                  <LuminaChip key={choice.label} data-era-choice={i} aria-pressed={picked === i}
                    disabled={!pickOpen && picked !== i}
                    state={picked === i ? (runner.currentSolved || runner.practiceSolved ? 'correct' : 'selected') : 'idle'}
                    onClick={() => pickChoice(i)} className={`px-4 py-2 ${isPreReader ? 'text-lg' : 'text-sm'}`}>
                    {choice.label}
                  </LuminaChip>
                ))}
              </div>
            )}

            {/* The help lever `two_checks`: two EMPTY checks under the detail. Nothing ever ticks them. */}
            {checks && !showReveal && (
              <div data-lever="two-checks" className="flex flex-col items-center gap-1 text-sm text-slate-300">
                <span>{'☐'} {checks[0]}</span>
                <span>{'☐'} {checks[1]}</span>
              </div>
            )}

            {/* The help lever `model_change`: a change from everyday life beside the item, never the item. */}
            {changeModel && !showReveal && (
              <LuminaPanel accent="emerald" className="py-3 space-y-1 text-sm" data-lever="model-change">
                <p className="text-xs text-slate-400"><LuminaDrawn set={drawnSet([changeModel.icon])} emoji={changeModel.icon} grow={1.8} /> A change from everyday life (not this one)</p>
                <p className="text-slate-200">{changeModel.change} <span className="text-slate-400">({MODEL_TAGS.change})</span></p>
                <p className="text-slate-200">{changeModel.cause} <span className="text-emerald-300">({MODEL_TAGS.cause})</span></p>
                <p className="text-slate-200">{changeModel.notWhy} <span className="text-slate-400">({MODEL_TAGS.notWhy})</span></p>
              </LuminaPanel>
            )}

            {/* Reveal-on-credit: the answer, in words, while the credit is held
                (runner.revealHeld). */}
            {showReveal && reveal && (
              <div className="flex flex-col items-center gap-2">
                <div className="rounded-2xl border-2 border-emerald-400/30 bg-emerald-500/10 px-5 py-2.5 animate-in fade-in duration-300">
                  <span className="text-emerald-200 text-sm font-medium">{reveal.line}</span>
                </div>
                {reveal.note && (
                  <p className="text-slate-400 text-xs text-center max-w-md px-2">{reveal.note}</p>
                )}
              </div>
            )}

            {/* THE SOURCE. Open by default; folded between items at the hard
                tier, where deciding what to consult is part of the task. */}
            {sourceVisible ? (
              sourceCardEl
            ) : (
              <div className="flex justify-center">
                <LuminaButton
                  tone="subtle"
                  className="text-xs h-8"
                  onClick={() => { SoundManager.toggle(true); setSourceRevealed(true); }}
                >
                  📜 Open the era cards
                </LuminaButton>
              </div>
            )}
          </>
        )}

        {showSummary && (
          <PhaseSummaryPanel
            phases={phaseResults}
            overallScore={practiceScore(runner.practiceSummary) ?? (evaluation.submittedResult?.score ?? runner.teachingResult?.accuracy)}
            durationMs={evaluation.elapsedMs}
            heading="Good History!"
            celebrationMessage={`You judged ${items.length} things about the past!`}
            className="mt-4"
          />
        )}
      </LuminaCardContent>
    </LuminaCard>
  );
};

/** Runs only on the teaching workspace; an unbound mount shows the "needs the tutor" card. */
const EraExplorer = withWorkspaceOnly<EraExplorerProps>('era-explorer', EraExplorerSurface, (props) => props.data.title);

export default EraExplorer;
