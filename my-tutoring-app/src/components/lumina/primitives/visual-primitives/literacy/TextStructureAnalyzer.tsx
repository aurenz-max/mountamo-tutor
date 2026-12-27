'use client';

/**
 * TextStructureAnalyzer — wired to the live tutor by its boss (`textStructureAnalyzer.card.ts` +
 * `textStructureAnalyzer.boss.ts`, the spoken preset); it runs only on the shared tutor/JEV
 * teaching workspace. The observer judges each spoken answer and the runtime owns
 * progression. There is no Next button, no mic panel, and no answer on screen
 * before credit. The printed structure menu and the labelled parts are also buttons,
 * checked in code and pressable until credit (USER 2026-12-27, Never block a tap). An unbound mount shows the shared "needs the tutor" card.
 *
 * THE MODALITY, in one sitting:
 *
 *   "Read sentence two. Which word links the ideas?"          → "because"
 *   "Think about the whole passage. How is it put together?
 *    Cause and Effect, Time Order, or Description?"           → "Cause and Effect"
 *   "Listen: the river rose over its banks.
 *    Does that go with Cause, or Effect?"                     → "Cause"
 *
 * WHAT WENT, AND WHY (the menu and the parts take a press again, above):
 *  - **All four phases' taps.** Clicking a highlighted span, tapping one of two
 *    cards at a 1-in-2 floor, and re-tapping a misplaced idea until it landed
 *    are three actions a child who cannot analyse structure performs perfectly.
 *    All three answers can be spoken now (`textStructureAnalyzerDomain.ts`).
 *  - **⚠️ THE HEADER BADGE THAT PRINTED THE ANSWER.** The card rendered
 *    `<LuminaBadge>{structureType.replace('-', ' ')}</LuminaBadge>` beside the
 *    grade chip, so "cause effect" was on screen from the first paint, above a
 *    menu asking the child to work it out. No string gate in this family would
 *    ever have caught it — it is a pixel, not an utterance.
 *  - **The `easy` pre-highlight.** `prehighlightSignalWords` seeded phase 1's
 *    answers as a perception cue. The lever is not deleted, it MOVES to the same
 *    axis without the answer in it: easy/medium highlight the focus SENTENCE
 *    (which one to read), hard highlights nothing. Signal words light up only
 *    once the tutor has affirmed them.
 *  - **The Next/Back/Submit rail, the phase chips, the attempts counter and the
 *    feedback card.** Corrections cap in the runner; `PhaseSummaryPanel` reports.
 *  - **Six improvised tutor sends** (`[ACTIVITY_START]`, `[PHASE_TO_IDENTIFY]`,
 *    `[PHASE_TO_MAP]`, `[PHASE_TO_REVIEW]`, `[ANALYSIS_CORRECT]`,
 *    `[ANALYSIS_INSIGHT]`). The tutor speaks each item's ask from the workspace.
 *  - **The printed instruction sentences.** The tutor's ask IS the instruction
 *    now. Two instruction channels is what the click era had.
 *
 * WHAT STAYED — the PAGE, never the voice:
 *  - The passage. It is the reading material, and the tutor never reads it
 *    aloud: decoding it is the skill.
 *  - The printed structure menu with its kid-friendly glosses, and the labelled
 *    mats. A structure question whose candidates are unknowable is a broken task,
 *    not a harder one.
 *  - The `easy` worked anchor, shown pre-placed on its mat and excluded from the
 *    asked items — an exemplar is page material, not a question.
 *  - (Tap-to-hear is gone: with the tutor present, the learner asks it to repeat.)
 *
 * Asks, build gates, the key and the scene live in `textStructureAnalyzerDomain.ts`.
 */

import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  LuminaBadge,
  LuminaCard,
  LuminaCardContent,
  LuminaCardHeader,
  LuminaCardTitle,
  LuminaChallengeCounter,
  LuminaDropZone,
  LuminaPanel,
  LuminaReadAloudGlyph,
  type DropZoneState,
} from '../../../ui';
import { PipDock, PipWorkspace } from '../../../pip/WorkspacePip';
import {
  usePrimitiveEvaluation,
  type PrimitiveEvaluationResult,
} from '../../../evaluation';
import type { TextStructureAnalyzerMetrics } from '../../../evaluation/types';
import type { TeachingWorkspace } from '../../../components/live-activity/runtime/useTeachingWorkspace';
import { withWorkspaceOnly } from '../../../components/live-activity/runtime/withTeachingWorkspace';
import { commitGesture, useWorkspaceRunner, type TeachingEvaluationResult }
  from '../../../components/live-activity/runtime/useWorkspaceRunner';
import { phaseResultsFromSummary, practiceScore } from '../../../hooks/usePhaseResults';
import PhaseSummaryPanel, { type PhaseResult } from '../../../components/PhaseSummaryPanel';
import { leverScene } from '../../../components/live-activity/bossLevers';
import {
  STRUCTURE_LABEL as LABEL_OF,
  isStructureType as isStructureId,
  textStructureItems,
  textStructureScene,
  textStructureStep,
  textStructureTapMiss,
  wordBoundedIndexOf,
  type StructureTypeId,
  type TextStructureAction,
  type TextStructureItem,
  type TextStructureTier,
} from './textStructureAnalyzerDomain';
import { ANCHOR_LEVER, FOCUS_LEVER, LINK_MODEL_LEVER, SAY_CHOICES_LEVER, SOURCE_LEVER, STRUCTURE_MODEL_LEVER, TSA_LEVERS,
  anchorFor, linkModelFor, linkParts, sourceFor, startingLevers, structureModelFor, type TsaSession } from './textStructureAnalyzerLevers';
import { textStructureAnalyzerBoss } from './textStructureAnalyzer.boss';

// ============================================================================
// Data Types (Single Source of Truth)
// ============================================================================

export type StructureType = StructureTypeId;

export interface TextStructureAnalyzerData {
  title: string;
  gradeLevel: string;
  passage: string;
  structureType: StructureType;

  /** Signal words embedded in the passage. Offsets are recomputed from the
   *  passage text by `locateSignalWords`; the model is told not to count. */
  signalWords: Array<{
    word: string;
    startIndex: number;
    endIndex: number;
  }>;

  /** The printed structure menu. `label` is CANONICAL (owned by the domain
   *  module, derived from `type`) so a spoken closed set cannot have its option
   *  strings authored per generation; `description` is the generated gloss. */
  structureOptions: Array<{
    type: StructureType;
    label: string;
    description: string;
  }>;

  /** The mats — "Cause" / "Effect", "Problem" / "Solution". */
  templateRegions: Array<{
    regionId: string;
    label: string;
  }>;

  keyIdeas: Array<{
    ideaId: string;
    text: string;
    correctRegionId: string;
  }>;

  authorPurposeExplanation?: string;

  // ──────────────────────────────────────────────────────────────────────
  // Within-mode support tier (config.difficulty) — on-screen scaffolding only.
  // These NEVER change the passage, the correct structure, the signal-word set,
  // or any correctRegionId.
  // ──────────────────────────────────────────────────────────────────────

  /** easy/medium: the ASK names the structures and mats aloud; hard prints them
   *  only (band floor at grade 2 forces it on at every tier). Consumed by the
   *  domain module from `supportTier`. */
  nameStrategy?: boolean;
  /** easy: fewer structures in the spoken menu. FLOORED AT THREE by the domain
   *  module — a 2-option menu is a 1-in-2 guess on the run's single Identify
   *  ask, and the guess floor is what a judged loop exists to delete. Saturates
   *  at 2 in grade 2, where the curriculum has only two structures in band. */
  maxStructureOptions?: number;
  /** easy: one key idea is shown already placed as a worked example. It is
   *  EXCLUDED from the asked items and never spoken. */
  anchorIdeaId?: string;
  supportTier?: TextStructureTier;

  // Evaluation props
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<TextStructureAnalyzerMetrics>) => void;
}

interface TextStructureAnalyzerProps {
  data: TextStructureAnalyzerData;
  className?: string;
  runtimePlanItemId?: string;
  /** The RESOLVED plan mode, kept exactly as mounted. */
  runtimeEvalMode?: string;
}

// ============================================================================
// Constants
// ============================================================================

type TextStructureAccent = NonNullable<PhaseResult['accentColor']>;

const ACTION_META: Record<
  TextStructureAction,
  { label: string; icon: string; accent: TextStructureAccent }
> = {
  'find-signal': { label: 'Linking Words', icon: '🔗', accent: 'amber' },
  'name-structure': { label: 'How It Is Built', icon: '🧭', accent: 'blue' },
  'place-idea': { label: 'Where Ideas Go', icon: '🗂️', accent: 'emerald' },
};

const MAT_COLORS = ['text-violet-300', 'text-sky-300', 'text-emerald-300', 'text-amber-300'];

// ============================================================================
// Component
// ============================================================================

const TextStructureAnalyzerSurface: React.FC<TextStructureAnalyzerProps> = ({ data, className, runtimePlanItemId }) => {
  const {
    title,
    gradeLevel = '4',
    passage,
    structureType,
    templateRegions = [],
    keyIdeas = [],
    anchorIdeaId,
    instanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    onEvaluationSubmit,
  } = data;

  const stableInstanceIdRef = useRef(instanceId || `text-structure-analyzer-${Date.now()}`);
  const resolvedInstanceId = instanceId || stableInstanceIdRef.current;
  const workspace = useRef<TeachingWorkspace | null>(null);

  /** Build gates drop what cannot be asked; the structure menu takes its per-instance order. */
  const { items, sentences, spares } = useMemo(() => textStructureItems(data, resolvedInstanceId), [data, resolvedInstanceId]);
  // In-item levers, keyed by the session item they were pulled on, and the practice item a simplify lever put on
  // screen in its place (ungraded; the full item comes back after it).
  const [leverState, setLeverState] = useState<{ item: string; pulled: string[] }>({ item: '', pulled: [] });
  const [practice, setPractice] = useState<TextStructureItem | null>(null);

  /** The credited item's reveal payload, rendered behind `runner.revealHeld`. */
  const [reveal, setReveal] = useState<{ action: TextStructureAction; answer: string } | null>(null);
  /** Items credited so far: the only route by which a linking word or a filed idea reaches the screen. */
  const [solvedIds, setSolvedIds] = useState<ReadonlySet<string>>(() => new Set());

  /** The card the learner last pressed, on the item it was pressed on. */
  const [tapped, setTapped] = useState<{ item: string; choice: string } | null>(null);

  // ── Evaluation ─────────────────────────────────────────────────────────────
  const evaluation = usePrimitiveEvaluation<TextStructureAnalyzerMetrics>({
    primitiveType: 'text-structure-analyzer',
    instanceId: resolvedInstanceId,
    skillId,
    subskillId,
    objectiveId,
    exhibitId,
    onSubmit: onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
  });

  const finish = (summary: TeachingEvaluationResult) => {
    const solvedOf = (action: TextStructureAction) => {
      const ids = new Set(items.filter((i) => i.action === action).map((i) => i.id));
      return summary.outcomes.filter((o) => ids.has(o.id) && o.solved).length;
    };
    const totalOf = (action: TextStructureAction) =>
      items.filter((i) => i.action === action).length;

    const mapTotal = totalOf('place-idea');
    const metrics: TextStructureAnalyzerMetrics = {
      type: 'text-structure-analyzer',
      structureIdentifiedCorrectly: solvedOf('name-structure') > 0,
      signalWordsFound: solvedOf('find-signal'),
      signalWordsTotal: totalOf('find-signal'),
      templateMappingAccuracy: mapTotal === 0
        ? 0
        : Math.round((solvedOf('place-idea') / mapTotal) * 100),
      structureType,
      attemptsCount: summary.attemptsCount,
    };
    evaluation.submitResult(
      summary.passed,
      summary.accuracy,
      metrics,
      { itemResults: summary.outcomes, learningResponses: summary.learningResponses,
        teachingAttempts: summary.teachingAttempts, assistanceProvenance: summary.assistanceProvenance },
      undefined,
      summary.diagnosisEvidence,
    );
  };

  const runner = useWorkspaceRunner<TextStructureItem>({
    primitiveId: 'text-structure-analyzer',
    assignment: textStructureAnalyzerBoss.assignment,
    items,
    workspace,
    objectiveId,
    planItemId: runtimePlanItemId,
    // The SESSION's mode, from the mount: a mount's identity must not change while the workspace owns it.
    instanceId: resolvedInstanceId,
    onFinished: finish,
    onItemOpened: () => setTapped(null),
    onAffirmed: (item) => {
      setReveal({ action: item.action, answer: item.answer });
      setSolvedIds((prev) => new Set(prev).add(item.id));
    },
  });
  const showSummary = evaluation.hasSubmitted || !!runner.practiceSummary;

  const sessionItem = runner.currentItem;
  /** What is on screen: the practice item while a simplify lever holds it, else the session item. */
  const currentItem = practice ?? sessionItem;
  const actionMeta = ACTION_META[currentItem?.action ?? 'find-signal'];
  const session: TsaSession = { passage, sentences, items, spares, grade: Number(String(gradeLevel).replace(/[^0-9]/g, '')) || 4,
    structure: isStructureId(structureType) ? structureType : null, hasAnchor: !!anchorIdeaId };
  const starting = practice || !sessionItem ? [] : startingLevers(sessionItem.tier);
  const pulledLevers = practice || leverState.item !== sessionItem?.id ? [] : leverState.pulled;
  const leverOn = (id: string) => starting.includes(id) || pulledLevers.includes(id);
  const linkModel = sessionItem && !practice && leverOn(LINK_MODEL_LEVER) ? linkModelFor(sessionItem, session) : null;
  const structureModel = sessionItem && !practice && leverOn(STRUCTURE_MODEL_LEVER) ? structureModelFor(sessionItem, session) : null;
  const leverAnchor = sessionItem && !practice && pulledLevers.includes(ANCHOR_LEVER) ? anchorFor(sessionItem, session) : null;
  const source = sessionItem && !practice && leverOn(SOURCE_LEVER) && sessionItem.action === 'place-idea' ? sourceFor(sessionItem, session) : null;
  const sayChoices = !practice && pulledLevers.includes(SAY_CHOICES_LEVER);

  // What the tutor and the observer are shown, republished every render. No demonstration targets and no
  // presentation; every item is answerable once it opens.
  useLayoutEffect(() => {
    if (!currentItem || !sessionItem) return;
    // No lever on a practice item: it is practice, and the full item's levers come back with it.
    const levers = practice ? [] : TSA_LEVERS.declare(sessionItem, session, pulledLevers);
    workspace.current = {
      ...leverScene(textStructureScene(currentItem, passage), {
        support: practice ? '' : TSA_LEVERS.support(sessionItem, session),
        onScreen: practice ? '' : TSA_LEVERS.onScreen(sessionItem, session, pulledLevers) }),
      levers,
      // A synchronous commit (the workspace runs it inside flushSync): the screen changes before this returns.
      pullLever: id => {
        const lever = levers.find(l => l.id === id);
        if (!lever) return `No lever ${id} on this item.`;
        if (lever.pulled) return `${id} is already pulled.`;
        const next = { item: sessionItem.id, pulled: [...pulledLevers, id] };
        if (lever.kind === 'simplify') {
          const simpler = TSA_LEVERS.simpler(sessionItem, session, id);
          if (!simpler) return 'There is no easier item for this one.';
          setLeverState(next);
          setPractice(simpler);
          return { practice: textStructureAnalyzerBoss.assignment(simpler) };
        }
        setLeverState(next);
        return true;
      },
      endPractice: () => setPractice(null),
    };
  });

  /** The linking words this run has already earned, by sentence: only a credit lights one up. */
  const affirmedWordBySentence = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of items) {
      if (item.action !== 'find-signal' || !solvedIds.has(item.id)) continue;
      map.set(item.sentenceIndex, item.answer);
    }
    return map;
  }, [items, solvedIds]);

  /** Ideas already filed on their mats — same rule — plus a pulled anchor_idea's example. */
  const filedByRegion = useMemo(() => {
    const map = new Map<string, string[]>();
    if (leverAnchor) map.set(leverAnchor.region, [leverAnchor.text]);
    if (anchorIdeaId) {
      const anchor = keyIdeas.find((k) => k.ideaId === anchorIdeaId);
      const label = templateRegions.find((r) => r.regionId === anchor?.correctRegionId)?.label;
      if (anchor && label) map.set(label, [anchor.text]);
    }
    for (const item of items) {
      if (item.action !== 'place-idea' || !solvedIds.has(item.id)) continue;
      map.set(item.answer, [...(map.get(item.answer) ?? []), item.stimulusText]);
    }
    return map;
  }, [items, solvedIds, anchorIdeaId, keyIdeas, templateRegions, leverAnchor]);

  /** The choice just credited, for the reveal ring. Guarded on the ACTION. */
  const revealedChoice =
    runner.revealHeld && reveal && reveal.action === currentItem?.action ? reveal.answer : null;

  const focusSentence =
    !practice && currentItem?.action === 'find-signal' && (currentItem.showFocusSentence || leverOn(FOCUS_LEVER))
      ? currentItem.sentenceIndex
      : source ? source.index : -1;

  /** A menu or part card takes a press until its item is credited: while the tutor speaks or listens, and after a
   *  wrong answer. The match is code-computed. */
  const tapOpen = runner.running && !runner.currentSolved && !runner.practiceSolved;
  const handleTapChoice = (item: TextStructureItem, choice: string) => {
    if (!tapOpen || textStructureStep(item) !== 'said_or_touched') return;
    const correct = choice === item.answer;
    commitGesture(runner, { response: `Touched "${choice}".`, correct, cue: () => '',
      miss: correct ? undefined : textStructureTapMiss(item) });
    // After the commit: a press that reopens a wrong-answered item clears the old selection first.
    setTapped({ item: item.id, choice });
  };
  const pickedChoice = tapped && tapped.item === currentItem?.id ? tapped.choice : null;
  const hover = tapOpen ? 'cursor-pointer hover:border-white/25' : '';

  // ── Phase summary ─────────────────────────────────────────────────────────
  const phaseResults = useMemo<PhaseResult[]>(() => {
    if (!runner.practiceSummary) return [];
    return phaseResultsFromSummary(items, runner.practiceSummary, (item) => ({
      label: ACTION_META[item.action].label,
      icon: ACTION_META[item.action].icon,
      accentColor: ACTION_META[item.action].accent,
    }));
  }, [runner.practiceSummary, items]);

  // ============================================================================
  // Render
  // ============================================================================

  if (items.length === 0) {
    return (
      <LuminaCard className={className}>
        <LuminaCardContent className="p-8 text-center text-slate-400">
          This passage is still being written. Try generating it again.
        </LuminaCardContent>
      </LuminaCard>
    );
  }

  /**
   * The passage — printed material, never an answer surface and never read
   * aloud by the tutor. Nothing here is clickable: the child reads it and says
   * the answer. A linking word is marked only once the tutor has affirmed it.
   */
  const renderPassage = () => (
    <LuminaPanel className="p-4">
      <p className="text-sm leading-relaxed text-slate-200">
        {sentences.map((sentence) => {
          const isFocus = sentence.index === focusSentence;
          const affirmed = affirmedWordBySentence.get(sentence.index);
          const at = affirmed ? wordBoundedIndexOf(sentence.text, affirmed) : -1;
          const body = at >= 0 && affirmed
            ? (
              <>
                {sentence.text.slice(0, at)}
                <span className="rounded bg-amber-400/25 px-0.5 text-amber-200 underline underline-offset-2">
                  {sentence.text.slice(at, at + affirmed.length)}
                </span>
                {sentence.text.slice(at + affirmed.length)}
              </>
            )
            : sentence.text;
          return (
            <span
              key={sentence.index}
              className={`rounded px-0.5 transition-colors ${
                isFocus ? 'bg-sky-400/15 ring-1 ring-sky-400/40' : ''
              }`}
            >
              {body}{' '}
            </span>
          );
        })}
      </p>
    </LuminaPanel>
  );

  /** The structure menu — printed and glossed. The child says which one it is or presses its card; the green ring
   *  appears only at credit. */
  const renderStructureMenu = (item: TextStructureItem) => (
    <div className="grid gap-2">
      {item.choices.map((label, idx) => {
        const isRevealed = revealedChoice === label;
        const picked = pickedChoice === label;
        return (
          <button
            key={label}
            type="button"
            data-pip-object={`option-${idx}`}
            aria-label={label}
            aria-pressed={picked}
            onClick={() => handleTapChoice(item, label)}
            className={`w-full rounded-xl border p-3 text-left transition-colors ${
              isRevealed
                ? 'border-emerald-400/40 bg-emerald-500/15'
                : picked
                  ? 'border-blue-400/60 bg-blue-500/15'
                  : `border-white/10 bg-white/5 ${hover}`
            }`}
          >
            <span className={`block text-sm font-medium ${isRevealed ? 'text-emerald-200' : 'text-slate-100'}`}>
              {label}
              {sayChoices && <span data-lever="say-choices" aria-hidden="true" className="ml-1 text-xs">🔊</span>}
            </span>
            {item.choiceNotes[idx] && (
              <span className="mt-0.5 block text-xs text-slate-400">{item.choiceNotes[idx]}</span>
            )}
          </button>
        );
      })}
    </div>
  );

  /** The mats. The child says the mat's name or presses the mat; nothing is dragged. Filed ideas are what has already
   *  been credited, plus the `easy` worked anchor, which is marked as the example it is. */
  const renderMats = (item: TextStructureItem) => (
    <div className={`grid gap-3 ${item.choices.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
      {item.choices.map((label, idx) => {
        const filed = filedByRegion.get(label) ?? [];
        const isRevealed = revealedChoice === label;
        const picked = pickedChoice === label;
        const zoneState: DropZoneState = isRevealed ? 'correct' : filed.length > 0 ? 'filled' : 'idle';
        return (
          <button
            key={label}
            type="button"
            data-pip-object={`option-${idx}`}
            aria-label={label}
            aria-pressed={picked}
            onClick={() => handleTapChoice(item, label)}
            className={`flex w-full flex-col rounded-xl border p-2 transition-colors ${
              picked && !isRevealed ? 'border-blue-400/60 bg-blue-500/15' : `border-transparent ${hover}`
            }`}
          >
            <span data-mat-label className={`mb-2 block text-center text-sm font-bold ${MAT_COLORS[idx] ?? MAT_COLORS[0]}`}>
              {label}
              {sayChoices && <span data-lever="say-choices" aria-hidden="true" className="ml-1 text-xs">🔊</span>}
            </span>
            <LuminaDropZone
              state={zoneState}
              className="min-h-[88px] w-full content-start justify-start gap-1 pointer-events-none p-2"
            >
              {filed.map((text) => (
                <span key={text} className="rounded bg-black/20 px-2 py-1 text-xs text-slate-200">
                  {text}
                  {((anchorIdeaId && keyIdeas.find((k) => k.ideaId === anchorIdeaId)?.text === text) || leverAnchor?.text === text)
                    && <span data-lever={leverAnchor?.text === text ? 'anchor-idea' : undefined} className="ml-1 opacity-60">(example)</span>}
                </span>
              ))}
            </LuminaDropZone>
          </button>
        );
      })}
    </div>
  );

  return (
    <LuminaCard className={className}>
      <LuminaCardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <LuminaCardTitle className="text-lg">{title}</LuminaCardTitle>
            <LuminaBadge className="text-xs">Grade {gradeLevel}</LuminaBadge>
          </div>
          {/* NO STRUCTURE BADGE. The click era printed the answer here. */}
          {!showSummary && (
            <LuminaBadge accent={actionMeta.accent} className="text-xs">
              {actionMeta.icon} {actionMeta.label}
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
              <LuminaReadAloudGlyph size={22} speaking={runner.tutorSpeaking} />
            </div>

            {/* Every answer is spoken: Pip outlines the passage as a whole and never the menu or the mats. */}
            <PipDock />
            <PipWorkspace>
              <div data-pip-object="stimulus">{renderPassage()}</div>
            </PipWorkspace>

            {/* A practice card: a sentence or a short passage the learner reads (never the session passage). */}
            {practice && practice.action !== 'place-idea' && (
              <LuminaPanel data-lever="practice-card" className="p-3 border-amber-300/30 bg-amber-950/10">
                <p className="mb-1 text-[10px] font-mono uppercase tracking-widest text-amber-300">Practice</p>
                <p className="text-sm text-slate-100">{practice.practiceText ?? practice.stimulusText}</p>
              </LuminaPanel>
            )}

            {/* link_model: another sentence, its linking word underlined between two bracketed ideas. */}
            {linkModel && (() => { const [left, word, right] = linkParts(linkModel); return (
              <LuminaPanel data-lever="link-model" className="p-3 text-center border-cyan-300/20 bg-cyan-950/10">
                <p className="mb-1 text-[10px] font-mono uppercase tracking-widest text-cyan-300">Another sentence</p>
                <p className="text-sm text-slate-100">
                  {left && <span className="rounded border border-sky-400/40 px-1">{left}</span>}{' '}
                  <u className="decoration-amber-300 decoration-2">{word}</u>{' '}
                  {right && <span className="rounded border border-sky-400/40 px-1">{right}</span>}
                </p>
              </LuminaPanel>
            ); })()}

            {/* structure_model: another short passage of a different structure, named. */}
            {structureModel && (
              <LuminaPanel data-lever="structure-model" className="p-3 border-cyan-300/20 bg-cyan-950/10">
                <p className="mb-1 text-[10px] font-mono uppercase tracking-widest text-cyan-300">
                  Another passage: {LABEL_OF[structureModel.structure]}
                </p>
                <p className="text-sm text-slate-100">
                  {structureModel.text.split(new RegExp(`(${structureModel.signals.join('|')})`)).map((part, i) =>
                    structureModel.signals.includes(part) ? <u key={i} className="decoration-amber-300">{part}</u> : <React.Fragment key={i}>{part}</React.Fragment>)}
                </p>
              </LuminaPanel>
            )}

            {currentItem?.action === 'name-structure' && renderStructureMenu(currentItem)}

            {currentItem?.action === 'place-idea' && (
              <div className="space-y-3">
                <div className="flex justify-center">
                  <div className="rounded-2xl border-2 border-white/15 bg-white/5 px-6 py-3 text-center text-sm font-medium text-slate-100">
                    {currentItem.stimulusText}
                  </div>
                </div>
                {renderMats(currentItem)}
              </div>
            )}

          </>
        )}

        {showSummary && (
          <PhaseSummaryPanel
            phases={phaseResults}
            overallScore={practiceScore(runner.practiceSummary) ?? (evaluation.submittedResult?.score ?? runner.teachingResult?.accuracy)}
            durationMs={evaluation.elapsedMs}
            heading="Text Structure Complete!"
            celebrationMessage="Great reading — you worked out every answer!"
          />
        )}
      </LuminaCardContent>
    </LuminaCard>
  );
};

/** Runs only on the teaching workspace; an unbound mount shows the "needs the tutor" card. */
const TextStructureAnalyzer = withWorkspaceOnly<TextStructureAnalyzerProps>('text-structure-analyzer',
  TextStructureAnalyzerSurface, (props) => props.data.title);

export default TextStructureAnalyzer;
