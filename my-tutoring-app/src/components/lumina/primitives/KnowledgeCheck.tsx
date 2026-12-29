'use client';

/**
 * KnowledgeCheck — the judged surface runs only on the shared tutor/JEV teaching
 * workspace (workspace rollout C8; the scripted runner was retired, LA-14, user
 * ruling 09-23: one path). The tutor reads the closing questions of the lesson,
 * the observer judges each spoken answer, the activity checks each touch, and
 * the runtime owns progression. There is no advance timer, no Next button, no
 * Verify, no mic panel, and no printed answer anywhere before credit. An unbound
 * mount shows the shared "needs the tutor" card.
 *
 * PER-PROBLEM FALLBACK. Knowledge-check completion is gated per problem
 * (`${instanceId}::pN` — KindergartenStage counts them), so every problem
 * yields at least one item. A problem the spoken kinds cannot ask is an
 * `on_screen` item: its own problem surface renders inside the session
 * (local-only — the session submits for it), and its check is the verdict.
 * A set with no problems renders an empty panel.
 *
 * WHAT THE JUDGED SURFACE REPLACES, per problem type — the answer-material
 * fork, gates and every spoken line live in `knowledgeCheckScript.ts`
 * (hand-authored, DISTAR):
 *  - true_false: the mic-orb + Verify chrome is gone; the child SAYS
 *    "true"/"false" (or "yes"/"no") and the tutor judges it, or touches
 *    the True or False card, checked in code (USER 2026-12-27).
 *  - multiple_choice: sayable options are a spoken menu (`closed_set_choice`
 *    — the child says which one); KaTeX/symbol draws are an honest POINT
 *    (tap), checked by the activity.
 *  - fill_in_blanks: the child SAYS the missing word (the ruled
 *    letter-spotter case) or touches it in the word bank, the closed set.
 *  - matching: one ask per pair over a bank that never shrinks on screen; at
 *    most N-1 pairs are asked so the last is never elimination.
 *  - categorization: the slice-1 microstep, spoken — "which group does X go
 *    in?" one item at a time.
 *
 * EVALUATION: one submission per PROBLEM (R7/R8), through hidden per-problem
 * bridges that each own a `usePrimitiveEvaluation` — the workspace's item
 * outcomes aggregate onto the same `::pN` identities the tap surface uses,
 * so KindergartenStage and per-objective attribution see no difference.
 *
 * Asks and build gates live in `knowledgeCheckScript.ts`; the keys, steps and
 * scene the tutor receives live in `knowledgeCheckWorkspace.ts`, and the wiring
 * is `knowledgeCheck.card.ts` + `knowledgeCheck.boss.ts`.
 *
 * The summary is the family's (PhaseSummaryPanel): `solved` is not `solved
 * alone` — corrections show, honest-completion ruling.
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { KnowledgeCheckData, ProblemData } from '../types';
import {
  usePrimitiveEvaluation,
  type PrimitiveEvaluationResult,
} from '../evaluation';
import type { KnowledgeCheckJudgedMetrics } from '../evaluation/types';
import type { TeachingWorkspace } from '../components/live-activity/runtime/useTeachingWorkspace';
import { withWorkspaceOnly } from '../components/live-activity/runtime/withTeachingWorkspace';
import { commitGesture, useWorkspaceRunner, type TeachingEvaluationResult }
  from '../components/live-activity/runtime/useWorkspaceRunner';
import { PipDock, PipWorkspace } from '../pip/WorkspacePip';
import { leverScene } from '../components/live-activity/bossLevers';
import PhaseSummaryPanel, { type PhaseResult } from '../components/PhaseSummaryPanel';
import { phaseResultsFromSummary, practiceScore } from '../hooks/usePhaseResults';
import {
  LuminaChallengeCounter,
  LuminaPanel,
  motion,
  LuminaDrawn,
} from '../ui';
import { drawnSet, namesColour } from '../things/things';
import { isPreReaderGrade } from '../utils/kindergartenMode';
import { ProblemRenderer } from '../config/problemTypeRegistry';
import { InsetRenderer, NumberSentenceTokens } from './problem-primitives/insets';
import { PartPicture } from './problem-primitives/PartPicture';
import { ObjectCollection, ComparisonPanel } from './visual-primitives';
import type { VisualObjectCollection, VisualComparisonData } from '../types';
import {
  correctOptionText,
  partPictureOf,
  type KnowledgeCheckItem,
} from './knowledgeCheckScript';
import { knowledgeCheckItems, knowledgeCheckMiss, knowledgeCheckScene, onScreenWorkText, tapMenuOf, tappableMenu } from './knowledgeCheckWorkspace';
import { CUE_LEVER, DROP_LEVER, KNOWLEDGE_CHECK_LEVERS, NO_LEVERS, SPREAD_LEVER, farChoice, pictureRuns,
  type KnowledgeCheckLeverState } from './knowledgeCheckLevers';
import { knowledgeCheckBoss } from './knowledgeCheck.boss';

interface KnowledgeCheckProps {
  data: KnowledgeCheckData | {
    problems: ProblemData[];
    instanceId?: string;
    skillId?: string;
    subskillId?: string;
    objectiveId?: string;
    exhibitId?: string;
    onEvaluationSubmit?: (result: any) => void;
  };
  runtimePlanItemId?: string;
  /** The RESOLVED plan mode, kept exactly as mounted. */
  runtimeEvalMode?: string;
  className?: string;
}

function isLegacyKnowledgeCheck(data: any): data is KnowledgeCheckData {
  return 'question' in data && 'options' in data && 'correctAnswerId' in data;
}

function isProblemRegistryFormat(data: any): data is { problems: ProblemData[] } {
  return 'problems' in data && Array.isArray(data.problems);
}

/** Summary-row icons, by what the child actually DID on that item. */
const ITEM_ICONS: Record<KnowledgeCheckItem['kind'], string> = {
  true_false: '⚖️',
  choice: '🗣️',
  choice_tap: '👆',
  blank: '💬',
  match: '🔗',
  sort: '🗂️',
  // Production kinds (KC redesign P2): the child names, counts, or points.
  say_it: '🗣️',
  how_many: '🔢',
  point_to: '👆',
  on_screen: '✋',
};

// ─── Per-problem evaluation bridge ───────────────────────────────────────────
// The judged run is ONE component but must submit N per-problem evaluations
// (`::pN`, R7/R8). Hooks can't be called in a loop, so each problem mounts a
// tiny invisible bridge that owns its `usePrimitiveEvaluation` — the same ID
// resolution (per-objective attribution, subject precedence) the tap surface's
// problem primitives get, with none of the UI.

type BridgeSubmit = (
  success: boolean,
  score: number,
  metrics: KnowledgeCheckJudgedMetrics,
  studentWork?: unknown,
  partialCredit?: number,
  diagnosisEvidence?: PrimitiveEvaluationResult['diagnosisEvidence'],
) => unknown;

const ProblemEvaluationBridge: React.FC<{
  index: number;
  instanceId: string;
  problem: ProblemData;
  /** This problem's session items: its submission is scored on these alone. */
  itemIds: readonly string[];
  exhibitId?: string;
  onEvaluationSubmit?: (result: any) => void;
  register: (index: number, submit: BridgeSubmit) => void;
}> = ({ index, instanceId, problem, itemIds, exhibitId, onEvaluationSubmit, register }) => {
  const p = problem as any;
  const { submitResult } = usePrimitiveEvaluation<KnowledgeCheckJudgedMetrics>({
    primitiveType: 'knowledge-check',
    instanceId,
    skillId: p.skillId,
    subskillId: p.subskillId,
    objectiveId: p.objectiveId,
    exhibitId,
    contentSubject: p.subject,
    onSubmit: onEvaluationSubmit as ((result: PrimitiveEvaluationResult) => void) | undefined,
    workspaceItemIds: itemIds,
  });
  useEffect(() => {
    register(index, submitResult as BridgeSubmit);
  }, [register, index, submitResult]);
  return null;
};

// ─── The judged surface ──────────────────────────────────────────────────────

interface JudgedProps {
  problems: ProblemData[];
  items: KnowledgeCheckItem[];
  instanceId: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: any) => void;
  runtimePlanItemId?: string;
  runtimeEvalMode?: string;
  className?: string;
}

const KnowledgeCheckJudged: React.FC<JudgedProps> = ({
  problems, items, instanceId, objectiveId, exhibitId, onEvaluationSubmit, runtimePlanItemId,
}) => {
  const preReader = useMemo(
    () => problems.some((p) => isPreReaderGrade((p as any).gradeLevel)),
    [problems],
  );
  const workspace = useRef<TeachingWorkspace | null>(null);

  // ── Per-problem submission bridges ────────────────────────────────────────
  const bridgesRef = useRef(new Map<number, BridgeSubmit>());
  const registerBridge = useCallback((index: number, submit: BridgeSubmit) => {
    bridgesRef.current.set(index, submit);
  }, []);

  const [finished, setFinished] = useState(false);
  const itemIdsByProblem = useMemo(
    () => problems.map((_, index) => items.filter((i) => i.problemIndex === index).map((i) => i.id)),
    [problems, items],
  );

  const handleFinished = (summary: TeachingEvaluationResult) => {
    problems.forEach((problem, index) => {
      const ids = itemIdsByProblem[index];
      if (!ids.length) return;
      // One submission per problem, scored on that problem's items only (KC-6): the submission path scores the same
      // slice (`workspaceItemIds`), so the score, the misses and the first-try score are this problem's own.
      const own = summary.forItems(ids);
      const outcomes = own.outcomes;
      const solved = outcomes.filter((o) => o.solved).length;
      const metrics: KnowledgeCheckJudgedMetrics = {
        type: 'knowledge-check-judged',
        problemType: problem.type,
        ...(problem.difficulty ? { difficulty: problem.difficulty } : {}),
        itemKinds: Array.from(new Set(items.filter((i) => i.problemIndex === index).map((i) => i.kind))),
        itemsTotal: outcomes.length,
        itemsSolved: solved,
        corrections: outcomes.reduce((sum, o) => sum + o.corrections, 0),
        accuracy: own.accuracy,
        firstTryCount: own.firstTryCount,
      };
      bridgesRef.current.get(index)?.(outcomes.length > 0 && solved === outcomes.length, own.accuracy, metrics,
        { itemResults: outcomes, learningResponses: own.learningResponses, teachingAttempts: own.teachingAttempts,
          assistanceProvenance: own.assistanceProvenance },
        undefined, own.diagnosisEvidence);
    });
    setFinished(true);
  };

  // ── Stage-payload state (the runner owns progression; this is the page) ───
  /** Post-answer only (answer-leak rule). Keyed to the AFFIRMED item so the
   *  next item's menu can never pre-highlight during the affirmation tail.
   *  NOT cleared in `onItemOpened` (18b); `runner.revealHeld` is the gate. */
  const [reveal, setReveal] = useState<{ itemId: string; text: string } | null>(null);
  /** Sort items the tutor has AFFIRMED into their group — the microstep's
   *  board building up. Files only after the verdict, never before. */
  const [filed, setFiled] = useState<Record<string, { focus: string; group: string; problemIndex: number }>>({});
  /** choice_tap / point_to: which option or sign the child committed (pre-verdict selection). */
  const [tappedId, setTappedId] = useState<string | null>(null);
  /** In-item levers (`knowledgeCheckLevers.ts`), keyed by the item they belong to. `wrongs` counts retries after a
   *  wrong answer; `picked` the choices touched wrong. A new item starts from NO_LEVERS. */
  const [leverState, setLeverState] = useState<{ item: string } & KnowledgeCheckLeverState>({ item: '', ...NO_LEVERS });
  const leversFor = (id: string | undefined): KnowledgeCheckLeverState => (id && leverState.item === id ? leverState : NO_LEVERS);
  /** spread_pictures: the boxes the learner touched to mark counted, keyed by item. Never published: it is their count. */
  const [marked, setMarked] = useState<{ item: string; boxes: readonly string[] }>({ item: '', boxes: [] });
  const toggleMark = (itemId: string, box: string) => setMarked((prev) => {
    const boxes = prev.item === itemId ? prev.boxes : [];
    return { item: itemId, boxes: boxes.includes(box) ? boxes.filter((b) => b !== box) : [...boxes, box] };
  });
  const updateLevers = (id: string, change: (s: KnowledgeCheckLeverState) => Partial<KnowledgeCheckLeverState>) =>
    setLeverState((prev) => {
      const base = prev.item === id ? prev : { item: id, ...NO_LEVERS };
      return { ...base, ...change(base) };
    });

  const revealTextFor = (item: KnowledgeCheckItem): string => {
    switch (item.kind) {
      case 'true_false': return item.correctBool ? 'True' : 'False';
      case 'blank': return item.answerWord ?? '';
      case 'say_it':
      case 'how_many': return item.expectedAnswer ?? '';
      case 'point_to': return `${item.expectedAnswer ?? ''} sign`;
      case 'on_screen': return item.closeAnswer ?? '';
      default: return correctOptionText(item);
    }
  };

  const runner = useWorkspaceRunner<KnowledgeCheckItem>({
    primitiveId: 'knowledge-check',
    assignment: knowledgeCheckBoss.assignment!,
    items,
    workspace,
    objectiveId,
    planItemId: runtimePlanItemId,
    // The SESSION's mode, from the mount: a mount's identity must not change while the workspace owns it.
    instanceId,
    onFinished: handleFinished,
    onAffirmed: (item) => {
      setReveal({ itemId: item.id, text: revealTextFor(item) });
      if (item.kind === 'sort') {
        setFiled((prev) => ({
          ...prev,
          [item.id]: {
            focus: item.focusText ?? '',
            group: correctOptionText(item),
            problemIndex: item.problemIndex,
          },
        }));
      }
    },
    onItemOpened: () => {
      // Interaction state only — the reveal payload deliberately survives
      // this callback (18b).
      setTappedId(null);
    },
    onCorrectionRetry: (item) => {
      setTappedId(null);
      updateLevers(item.id, (s) => ({ wrongs: s.wrongs + 1 }));
    },
  });
  // The live host has no evaluation provider, so `onFinished` (and `finished`) never fire there.
  const showSummary = finished || !!runner.practiceSummary;

  // What the tutor and the observer are shown, republished every render. W1 offers no
  // demonstration targets and no presentation; every item is answerable once it opens.
  useLayoutEffect(() => {
    const item = runner.currentItem;
    if (!item) return;
    const own = leversFor(item.id);
    // A wrong answer not yet retried counts as a tried choice (its retry has not run).
    const pendingWrong = runner.running && !runner.canAttempt && !runner.currentSolved ? 1 : 0;
    const s = { ...own, wrongs: own.wrongs + pendingWrong };
    const levers = KNOWLEDGE_CHECK_LEVERS.declare(item, s, s.pulled);
    workspace.current = {
      ...leverScene(knowledgeCheckScene(item, preReader), { support: '', onScreen: KNOWLEDGE_CHECK_LEVERS.onScreen(item, s, s.pulled) }),
      levers,
      // A synchronous commit (the workspace runs it inside flushSync): the screen changes before this returns.
      pullLever: (id) => {
        const lever = levers.find((l) => l.id === id);
        if (!lever) return `No lever ${id} on this item.`;
        if (lever.pulled) return `${id} is already pulled.`;
        if (id === DROP_LEVER) {
          const drop = farChoice(item, s);
          if (!drop) return 'No choice can be greyed out: too few untried choices would remain.';
          updateLevers(item.id, (prev) => ({ pulled: [...prev.pulled, id], dropped: [...prev.dropped, drop] }));
          return true;
        }
        updateLevers(item.id, (prev) => ({ pulled: [...prev.pulled, id] }));
        return true;
      },
    };
  });

  const currentItem = runner.currentItem;
  const currentLevers = leversFor(currentItem?.id);

  /** A menu card takes a touch whenever its item is open and not yet credited: while the tutor speaks or listens, and
   *  after a wrong answer before the tutor reopens it (the runtime reopens it for the touch). USER 2026-12-13. */
  const menuTapOpen = (item: KnowledgeCheckItem) => runner.running && runner.currentItem?.id === item.id
    && !runner.currentSolved && !runner.practiceSolved;
  const handleTapChoice = (item: KnowledgeCheckItem, optionId: string) => {
    if (item.kind === 'choice_tap') {
      if (!runner.canAttempt || runner.isAwaitingGesture()) return;
    } else if (!tappableMenu(item) || !menuTapOpen(item)) return;
    if (leversFor(item.id).dropped.includes(optionId)) return;
    const menu = item.kind === 'choice_tap' ? null : tapMenuOf(item);
    const correctId = menu ? menu.correctId : item.correctOptionId;
    if (optionId !== correctId) updateLevers(item.id, (s) => ({ picked: [...s.picked, optionId] }));
    // The match is CODE-COMPUTED.
    const text = (menu ? menu.cards : item.options)?.find((o) => o.id === optionId)?.text ?? optionId;
    commitGesture(runner, { response: `Touched "${text}".`, correct: optionId === correctId, cue: () => '',
      miss: knowledgeCheckMiss(item, optionId) });
    // After the commit: a touch that reopens a wrong-answered item clears the old selection first.
    setTappedId(optionId);
  };

  /** point_to: the child touched a token of the printed number sentence. */
  const handleTapToken = (item: KnowledgeCheckItem, tokenId: string) => {
    if (!runner.canAttempt || item.kind !== 'point_to') return;
    if (runner.isAwaitingGesture()) return;
    if (item.stimulus?.insetType !== 'number-sentence') return;
    const token = item.stimulus.tokens.find((t) => t.id === tokenId);
    if (!token) return;
    setTappedId(tokenId);
    commitGesture(runner, { response: `Touched "${token.text}".`, correct: tokenId === item.targetTokenId, cue: () => '',
      miss: knowledgeCheckMiss(item, tokenId) });
  };

  /** on_screen: the problem's own surface checked the work; its verdict is the gesture. */
  const handleOnScreenResult = (item: KnowledgeCheckItem, result: PrimitiveEvaluationResult) => {
    if (!runner.canAttempt || runner.currentItem?.id !== item.id) return;
    if (runner.isAwaitingGesture()) return;
    const correct = result.success === true;
    // The child's own work goes on the record (what they picked, ordered, wrote), not only the verdict.
    const work = onScreenWorkText(result.studentWork);
    commitGesture(runner, { response: `Worked the problem on the screen${work ? `: ${work}` : ''}; its check ${correct ? 'passed' : 'did not pass'}.`,
      correct, cue: () => '' });
  };

  // ── Phase summary — `solved` is not `solved alone` ────────────────────────
  const phaseResults = useMemo<PhaseResult[]>(() => {
    if (!runner.practiceSummary) return [];
    return phaseResultsFromSummary(items, runner.practiceSummary, (item) => ({
      label: item.focusText ? `${item.focusText} — ${item.prompt}` : item.prompt,
      icon: ITEM_ICONS[item.kind],
    }));
  }, [runner.practiceSummary, items]);

  // ── Stage renderers ───────────────────────────────────────────────────────

  /** Every picture on the menu is drawn, or none is. A question about colour keeps its emoji. */
  const menuArt = (item: KnowledgeCheckItem) => {
    const options = item.options ?? [];
    return namesColour([item.prompt, ...options.map(o => o.text)]) ? null : drawnSet(options.map(o => o.emoji ?? ''), options.map(o => o.text));
  };

  const menuCard = (
    item: KnowledgeCheckItem,
    option: { id: string; text: string; emoji?: string },
    index: number,
  ) => {
    const isTarget = option.id === item.correctOptionId;
    const showAsAnswer = runner.revealHeld && reveal?.itemId === item.id && isTarget;
    const isTapKind = item.kind === 'choice_tap' || tappableMenu(item);
    const tapped = isTapKind && tappedId === option.id;
    const tapOpen = item.kind === 'choice_tap' ? runner.canAttempt : menuTapOpen(item);
    // drop_far_choice: a greyed-out choice stays in its place (positions the tutor named do not shift).
    const dropped = currentLevers.dropped.includes(option.id);
    const surface = `flex min-h-[6rem] flex-col items-center justify-center gap-2 rounded-xl border-2 p-4
      text-center transition-all duration-200
      ${dropped
        ? 'border-white/5 bg-slate-900/40 opacity-30 line-through'
        : showAsAnswer
        ? 'border-emerald-400/60 bg-emerald-500/15 ring-2 ring-emerald-400/40'
        : tapped
          ? 'border-blue-400/60 bg-blue-500/15'
          : 'border-white/10 bg-slate-800/40'}`;
    const inner = (
      <>
        {option.emoji && <span className="text-4xl leading-none" aria-hidden><LuminaDrawn set={menuArt(item)} emoji={option.emoji} grow={1.4} moves={showAsAnswer} /></span>}
        <span className={`${preReader ? 'text-lg' : 'text-sm'} text-slate-100`}>{option.text}</span>
      </>
    );
    // Every printed menu is buttons: the child may say which one or touch it
    // (USER 2026-12-13, never locked). Only a credited or greyed-out card
    // ignores a touch; the touch is checked in code.
    return isTapKind ? (
      <button
        key={option.id}
        data-pip-object={`option-${option.id}`}
        type="button"
        disabled={item.kind === 'choice_tap' ? !runner.canAttempt || dropped : dropped}
        aria-disabled={dropped || undefined}
        data-dropped={dropped || undefined}
        data-lever={dropped ? 'drop-far-choice' : undefined}
        aria-label={option.text}
        onClick={() => handleTapChoice(item, option.id)}
        className={`${surface} ${tapOpen ? 'cursor-pointer hover:border-white/25' : 'opacity-80'}`}
      >
        {inner}
      </button>
    ) : (
      <li key={option.id} className={surface} data-dropped={dropped || undefined} data-lever={dropped ? 'drop-far-choice' : undefined}>
        {inner}
      </li>
    );
  };

  const renderStage = (item: KnowledgeCheckItem) => {
    const partPicture = partPictureOf(item);
    // The problem's own surface, remounted fresh on each retry (the lever state counts the retries).
    if (item.kind === 'on_screen') {
      return (
        <div data-pip-object="question" data-on-screen={item.id}>
          <ProblemRenderer
            key={`${item.id}-${currentLevers.wrongs}`}
            problemData={{
              ...problems[item.problemIndex],
              instanceId: `${instanceId}::p${item.problemIndex}`,
              localOnly: true,
              preReader,
              onEvaluationSubmit: (result: PrimitiveEvaluationResult) => handleOnScreenResult(item, result),
            }}
          />
        </div>
      );
    }
    const prompt = (
      <p className={`${preReader ? 'text-2xl' : 'text-xl'} font-semibold leading-snug text-white text-center`}>
        {item.kind === 'match'
          ? `What goes with ${item.focusText}?`
          : item.kind === 'sort'
            ? item.prompt || 'Which group does it go in?'
            : item.prompt}
      </p>
    );

    return (
      <div className="space-y-4">
        <div data-pip-object="question" className="rounded-2xl border border-blue-400/20 bg-gradient-to-br from-blue-500/10 to-slate-900/50 p-6">
          {prompt}
          {/* cue_picture: what the question is about, only once pulled (never a choice's picture, cueLeak). */}
          {currentLevers.pulled.includes(CUE_LEVER) && item.cue && (
            <div className={`mt-4 text-center ${motion.pop}`} key={`${item.id}-cue`} data-lever-cue data-lever="cue-picture">
              <span className="text-5xl leading-none" role="img" aria-label={item.cue.shows}>{item.cue.picture}</span>
            </div>
          )}
          {/* spread_pictures: the question's own pictures again, apart, one per box; no numbers (spreadLeak). */}
          {currentLevers.pulled.includes(SPREAD_LEVER) && (
            <div className={`mt-4 space-y-2 ${motion.pop}`} key={`${item.id}-spread`} data-lever="spread-pictures">
              {pictureRuns(item.prompt).map((run, r) => (
                <div key={r} className="flex flex-wrap justify-center gap-3">
                  {Array.from({ length: run.count }, (_, i) => {
                    const box = `${r}-${i}`;
                    const on = marked.item === item.id && marked.boxes.includes(box);
                    return (
                      <button key={box} type="button" data-spread-box={box} data-marked={on || undefined}
                        aria-pressed={on} aria-label={on ? 'counted' : 'not counted yet'}
                        onClick={() => toggleMark(item.id, box)}
                        className={`flex h-14 w-14 items-center justify-center rounded-xl border-2 text-3xl transition-all duration-150
                          ${on ? 'border-amber-300/70 bg-amber-400/20 ring-2 ring-amber-300/40' : 'border-white/15 bg-slate-800/50 hover:border-white/30'}`}
                      >
                        <span aria-hidden>{run.picture}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
          {/* Production kinds (KC redesign P2): the STIMULUS the child names,
              counts, or points at. Static for the spoken kinds; for point_to
              the tokens are the one honest tap surface of this pack. */}
          {item.kind === 'point_to' && item.stimulus?.insetType === 'number-sentence' && (
            <div className={`mt-5 ${motion.reveal}`} key={`${item.id}-tokens`}>
              <NumberSentenceTokens
                data={item.stimulus}
                onTokenTap={(tokenId) => handleTapToken(item, tokenId)}
                tappedId={tappedId}
                revealId={runner.revealHeld && reveal?.itemId === item.id ? (item.targetTokenId ?? null) : null}
                disabled={!runner.canAttempt}
              />
            </div>
          )}
          {(item.kind === 'say_it' || item.kind === 'how_many') && item.stimulus && (
            <div className={`mt-4 ${motion.reveal}`} key={`${item.id}-stimulus`}>
              <InsetRenderer inset={item.stimulus} className="border-0 bg-transparent p-0 my-0" />
            </div>
          )}
          {/* Legacy MC/TF evidence — the planned inset (a number line) or
              picture key the question was written against. The tap surface
              always rendered these; the judged surface must too, or "what
              number do you land on?" has no number line. */}
          {item.inset && (
            <div className={`mt-4 ${motion.reveal}`} key={`${item.id}-inset`}>
              <InsetRenderer inset={item.inset} className="border-0 bg-transparent p-0 my-0" />
            </div>
          )}
          {item.visual?.type === 'object-collection' && (
            <div className={`mt-4 ${motion.reveal}`} key={`${item.id}-visual`}>
              <ObjectCollection data={item.visual.data as VisualObjectCollection} />
            </div>
          )}
          {item.visual?.type === 'comparison-panel' && (
            <div className={`mt-4 ${motion.reveal}`} key={`${item.id}-visual`}>
              <ComparisonPanel data={item.visual.data as VisualComparisonData} />
            </div>
          )}
          {/* The picture is the menu: its parts are the choices. */}
          {partPicture && (
            <div className={`mt-4 ${motion.reveal}`} key={`${item.id}-parts`}>
              <PartPicture thing={partPicture.thing} view={partPicture.view} options={item.options ?? []} open={runner.canAttempt}
                tappedId={tappedId} droppedIds={currentLevers.dropped}
                rightId={runner.revealHeld && reveal?.itemId === item.id ? item.correctOptionId : null}
                onPick={(id) => handleTapChoice(item, id)} />
            </div>
          )}
          {/* The focus card — the thing being sorted or matched. */}
          {(item.kind === 'sort' || item.kind === 'match') && (
            <div className={`mt-4 flex justify-center ${motion.reveal}`} key={item.id}>
              <div className="px-8 py-4 bg-white/5 border border-white/15 rounded-2xl">
                <span className="text-2xl md:text-3xl font-bold text-white">{item.focusText}</span>
              </div>
            </div>
          )}
          {/* blank: the printed sentence, gap visible; the answer prints only
              on the reveal. The word bank below is the closed set. */}
          {item.kind === 'blank' && (
            <div className="mt-3 text-center">
              {runner.revealHeld && reveal?.itemId === item.id && (
                <div className={`text-3xl font-black text-emerald-300 ${motion.pop}`}>{item.answerWord}</div>
              )}
              {!!item.wordBank?.length && (() => {
                // The word bank: buttons when it holds the answer (say the word, or touch it), plain words otherwise.
                const menu = tapMenuOf(item);
                if (!menu) return (
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {item.wordBank.map((word, i) => (
                      <span key={`${word}-${i}`} className="px-3 py-1.5 rounded-lg border border-white/10 bg-black/20 text-slate-200 text-sm">
                        {word}
                      </span>
                    ))}
                  </div>
                );
                const open = menuTapOpen(item);
                return (
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {menu.cards.map((card) => {
                      const isIt = runner.revealHeld && reveal?.itemId === item.id && card.id === menu.correctId;
                      const tapped = tappedId === card.id;
                      return (
                        <button key={card.id} type="button" data-pip-object={`option-${card.id}`} aria-label={card.text}
                          onClick={() => handleTapChoice(item, card.id)}
                          className={`min-h-[2.75rem] px-4 py-2 rounded-lg border-2 text-slate-100 ${preReader ? 'text-lg' : 'text-base'} transition-all duration-200 ${
                            isIt ? 'border-emerald-400/60 bg-emerald-500/15 ring-2 ring-emerald-400/40'
                              : tapped ? 'border-blue-400/60 bg-blue-500/15'
                              : 'border-white/10 bg-black/20'} ${open ? 'cursor-pointer hover:border-white/25' : 'opacity-80'}`}>
                          {card.text}
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}
          {/* true_false: the two verdict cards are the printed menu. */}
          {item.kind === 'true_false' && (
            <div className="mt-4 grid grid-cols-2 gap-4 max-w-md mx-auto">
              {[{ id: 'true', label: 'True', icon: '✓', isIt: item.correctBool === true },
                { id: 'false', label: 'False', icon: '✗', isIt: item.correctBool === false }].map((v) => (
                // Buttons: the child may say it or touch it (USER 2026-12-27); the touch is checked in code.
                <button
                  key={v.id}
                  type="button"
                  data-pip-object={`option-${v.id}`}
                  aria-label={v.label}
                  onClick={() => handleTapChoice(item, v.id)}
                  className={`flex flex-col items-center gap-2 rounded-xl border-2 p-5 transition-all duration-200 ${
                    runner.revealHeld && reveal?.itemId === item.id && v.isIt
                      ? 'border-emerald-400/60 bg-emerald-500/15 ring-2 ring-emerald-400/40'
                      : tappedId === v.id
                        ? 'border-blue-400/60 bg-blue-500/15'
                        : 'border-white/10 bg-slate-800/40'
                  } ${menuTapOpen(item) ? 'cursor-pointer hover:border-white/25' : 'opacity-80'}`}
                >
                  <span className="text-3xl" aria-hidden>{v.icon}</span>
                  <span className="text-lg font-bold text-slate-100">{v.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* The menu — options / partners / groups. */}
        {!partPicture && (item.kind === 'choice' || item.kind === 'choice_tap' || item.kind === 'match') && (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(item.options ?? []).map((option, i) => menuCard(item, option, i))}
          </ul>
        )}
        {item.kind === 'sort' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(item.options ?? []).map((group) => {
              const chips = Object.values(filed).filter(
                (f) => f.problemIndex === item.problemIndex && f.group === group.text,
              );
              const isAnswer = runner.revealHeld && reveal?.itemId === item.id
                && group.id === item.correctOptionId;
              return (
                <button key={group.id} type="button" data-pip-object={`option-${group.id}`} aria-label={group.text}
                  onClick={() => handleTapChoice(item, group.id)}
                  className={`block w-full text-left ${menuTapOpen(item) ? 'cursor-pointer' : ''}`}>
                <LuminaPanel
                  className={`min-h-[110px] transition-all duration-200 ${
                    isAnswer ? 'ring-2 ring-emerald-400/40 border-emerald-400/50' : ''
                  }`}
                >
                  <h4 className="text-base font-bold text-blue-400 mb-2 text-center">{group.text}</h4>
                  <div className="flex flex-wrap justify-center gap-2">
                    {chips.map((chip) => (
                      <span key={chip.focus} className="px-3 py-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 text-slate-200 text-sm">
                        {chip.focus} <span className="text-emerald-400">✓</span>
                      </span>
                    ))}
                  </div>
                </LuminaPanel>
                </button>
              );
            })}
          </div>
        )}

        {/* The reward — the affirmed answer, visible for exactly as long as
            the tutor is saying it (revealHeld, 18b). */}
        {reveal && runner.revealHeld && (
          <div className="text-center">
            <span className={`inline-block px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 font-bold ${motion.pop}`}>
              ✓ {reveal.text}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full max-w-4xl mx-auto my-12 animate-fade-in-up">
      <div className="glass-panel rounded-3xl overflow-hidden border border-blue-500/20 relative">
        {!preReader && (
          <div className="bg-slate-900/80 p-4 flex items-center justify-between border-b border-white/5">
            <span className="text-xs font-mono uppercase tracking-widest text-blue-400">
              Knowledge Check — Out Loud
            </span>
            {items.length > 1 && !showSummary && (
              <LuminaChallengeCounter
                variant="dots"
                current={Math.min(runner.currentIndex + 1, items.length)}
                total={items.length}
              />
            )}
          </div>
        )}

        <div className="p-6 md:p-10 space-y-5">
          {/* Pip comes from the workspace runner (`pip/WorkspacePip.tsx`): the dock above, the question and its
              choices as its region. */}
          {!showSummary && <PipDock />}
          {!showSummary && currentItem && <PipWorkspace>{renderStage(currentItem)}</PipWorkspace>}

          {showSummary && (
            <PhaseSummaryPanel
              phases={phaseResults}
              overallScore={practiceScore(runner.practiceSummary) ?? runner.teachingResult?.accuracy}
              heading={preReader ? '🎉 You did it!' : '🎉 Knowledge check complete'}
              celebrationMessage={`You answered ${runner.teachingResult?.firstTryCount ?? 0} of ${items.length} on the first try.`}
            />
          )}
        </div>
      </div>

      {/* Hidden per-problem evaluation bridges (R7/R8). */}
      {problems.map((problem, index) => (
        <ProblemEvaluationBridge
          key={index}
          index={index}
          instanceId={`${instanceId}::p${index}`}
          problem={problem}
          itemIds={itemIdsByProblem[index]}
          exhibitId={exhibitId}
          onEvaluationSubmit={onEvaluationSubmit}
          register={registerBridge}
        />
      ))}
    </div>
  );
};

// ─── Entry: the fork ─────────────────────────────────────────────────────────

/** The judged set runs only on the teaching workspace; an unbound mount shows the "needs the tutor" card. */
const KnowledgeCheckBound = withWorkspaceOnly<JudgedProps>('knowledge-check', KnowledgeCheckJudged, () => 'Knowledge check');

export const KnowledgeCheck: React.FC<KnowledgeCheckProps> = ({ data, runtimePlanItemId, runtimeEvalMode, className }) => {
  const problems: ProblemData[] = useMemo(() => {
    if (isLegacyKnowledgeCheck(data)) {
      return [{
        type: 'multiple_choice' as const,
        id: 'legacy_mc_1',
        difficulty: 'medium' as const,
        gradeLevel: 'elementary',
        question: data.question,
        visual: data.visual,
        options: data.options,
        correctOptionId: data.correctAnswerId,
        rationale: data.explanation,
        teachingNote: '',
        successCriteria: [],
      }];
    }
    if (isProblemRegistryFormat(data)) {
      return data.problems;
    }
    return [];
  }, [data]);

  const instanceId = useMemo(
    () => ('instanceId' in data ? data.instanceId : undefined) || `knowledge-check-${Date.now()}`,
    [data],
  );
  const exhibitId = 'exhibitId' in data ? data.exhibitId : undefined;
  const objectiveId = 'objectiveId' in data ? data.objectiveId : undefined;
  const onEvaluationSubmit =
    'onEvaluationSubmit' in data ? data.onEvaluationSubmit : undefined;

  const build = useMemo(() => knowledgeCheckItems({ problems }), [problems]);

  useEffect(() => {
    if (build.judgedViable && build.dropped > 0) {
      console.warn(
        `[KnowledgeCheck] judged build dropped ${build.dropped} item(s) (leak / sentinel / `
        + 'ear-separability / answered-once / session-cap gates)',
      );
    }
  }, [build]);

  if (!build.judgedViable || problems.length === 0) {
    return <LuminaPanel className={className}><p className="text-sm text-slate-400">This check has no questions.</p></LuminaPanel>;
  }

  return (
    <KnowledgeCheckBound
      problems={problems}
      items={build.items}
      instanceId={instanceId}
      objectiveId={objectiveId}
      exhibitId={exhibitId}
      onEvaluationSubmit={onEvaluationSubmit}
      runtimePlanItemId={runtimePlanItemId}
      runtimeEvalMode={runtimeEvalMode}
      className={className}
    />
  );
};

export default KnowledgeCheck;
