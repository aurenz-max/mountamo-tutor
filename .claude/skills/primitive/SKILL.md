---
name: primitive
description: >-
  Native Lumina primitives: birth a new one at L0 (component, types, catalog entry, generator,
  tester), or run ONE capability on an existing one by name — `/primitive <capability> <id>`:
  add-sound, add-voice-control, add-pip-surface, add-di-loop, add-tutoring-scaffold, tutor-test,
  add-misconception-loop, misconception-test, add-item-space, add-word-space,
  add-number-pool-service, add-context-axis, add-affordances, lumina-densify-primitives,
  primitive-contract, migrate-primitive, lumina-portfolio. Use for a model-filled content-schema
  primitive or maintenance of an existing native primitive. New hands-on content is a canvas
  (/canvas-primitive) or a studio plan (/practice-studio), not a native primitive.
---

> **Chris's principles** (`PRINCIPLES.md`) bind native primitives too, not only canvases: the child acts, no needless
> Check, never block a tap, small steps, speech through the boss modes, one Lumina look, the picture library, real
> records. Any capability run on a primitive also fixes what it finds against them, or files it in that file's Sweep.

## Route first

| Request | Read |
|---|---|
| `/primitive <capability> <id>`, or the task names one capability below | `capabilities/<capability>.md` and nothing else in this folder. Skip the birth checklist. |
| Birth a new native primitive | This file from "Add New Lumina Primitive" down. Open a capability file only when a phase below names it. |

**One capability per run.** A capability file is the whole instruction for its layer. Do not read
the others "for completeness" and do not fold their steps into a birth: birth ships L0, and the
birth certificate (Phase 8) lists the capabilities that come later.

| Capability | Does |
|---|---|
| `add-sound` | UI sound through the shared SoundManager |
| `add-voice-control` | spoken answer or choice through `useVoiceAnswer` / `useVoiceChoice` |
| `add-pip-surface` | Pip looks, points and celebrates on the primitive's own surface |
| `add-di-loop` | legacy spoken Direct Instruction loop (migration owned by `/add-live-tutor-tools`) |
| `add-tutoring-scaffold` | catalog tutoring block on a LEGACY primitive with no teachingWorkspace |
| `tutor-test` | headless check that a tutoring block reaches the Live tutor |
| `add-misconception-loop` / `misconception-test` | observation-driven adaptation, and its verification |
| `add-item-space` / `add-word-space` | code-owned math problems / K-2 words with computed difficulty |
| `add-number-pool-service` | numeric variety across runs |
| `add-context-axis` | lesson-supplied themes and settings over a code pool |
| `add-affordances` | catalog facts a curator places by |
| `lumina-densify-primitives` | eval-mode ladder gaps over 1.0 beta |
| `primitive-contract` | what one primitive must keep true for every consumer; `--check` guards an edit |
| `migrate-primitive` | hand-written glass or raw shadcn onto the Lumina kit |
| `lumina-portfolio` | native portfolio planning (canvas and studio demand lives in the hoppers) |

Still their own skills: `/add-eval-modes`, `/add-support-tiers`, `/add-live-tutor-tools`,
`/eval-test`, `/eval-test eval-fix`, `/eval-test oracle-test`, `/review-live-wiring`.

## Standing rules for native primitives (moved from CLAUDE.md 2026-11-28)

- **Every primitive gets a registered generator.** Never hardcode test data in the component or
  tester. A code-only generator (Fork C) is the first choice when code can author the content
  well. Content must vary across runs and fit the lesson it is placed in.
- **Registration pattern:** component, types, catalog entry, generator, tester. Create all files
  before verification. `ADDING_PRIMITIVES.md` is the human reference behind this checklist.
- **Keep AI schemas small.** Past about 6 types or deep nesting the model has returned
  malformed JSON; aim for 3-4 types and remove redundancy. (Written for an older the model; not
  re-tested.)
- **Lifecycle:** primitives are built in layers. This skill births L0, each capability or `/add-*`
  skill raises one layer, `/eval-test` closes every layer. Ladder:
  `my-tutoring-app/src/components/lumina/docs/PRIMITIVE_LIFECYCLE.md`.
- **Contract-first edits:** one primitive serves many skills. Before modifying an existing
  primitive's component or generator, read
  `my-tutoring-app/src/components/lumina/docs/contracts/<primitive-id>.md` if it exists
  (`primitive-contract` derives it). If the new demand contradicts an existing requirement, fork
  (eval-mode split → band gate → config axis → variant); never edit in place over a conflict.

> **Paid AI runs are the user's (USER RULING 2026-10-17).** Wherever this skill says to run a Live journey (`run_*.py`) or `tutor_replay.py`, do not run it: a hook blocks it. Finish the free checks, then give the user the exact command, its request count, and the question it answers. See `backend/tests/tutor_live/LIVE_TESTING.md`.

# Add New Lumina Primitive

All primitive code lives under `my-tutoring-app/src/components/lumina/`. Do NOT search in `src/components/primitives/`, `src/services/`, `src/types/`, `src/registry/`, or `src/catalog/` — those paths do not exist.

All paths below are relative to `my-tutoring-app/src/components/`.

## Design contract — multi-instance is the default

Every evaluable primitive built with this skill ships as multi-instance from day one, following the canonical schema in [PRD_WITHIN_MODE_INSTANCE_DENSITY.md §4](../../../my-tutoring-app/src/components/lumina/docs/PRD_WITHIN_MODE_INSTANCE_DENSITY.md#4-canonical-multi-instance-schema-pattern). The PRD's §5 playbook rules are the authoritative source for every decision this skill makes — pool service vs orchestrator, stale-state guards, answer-leak gating, metrics shape. Read it once before your first primitive build; reference it when an edge case comes up.

**Why this matters:** singular-schema primitives are Bucket A by definition. They produce one binary signal per session, fail to demonstrate mastery, and require an expensive refactor later. The 16 Workstream 3 ships in [SHIPPED_LOG.md](../../../my-tutoring-app/src/components/lumina/docs/SHIPPED_LOG.md) each averaged ~2 hours to densify. Don't create new debt — get the schema right at creation.

## Scope — the birth contract (L0)

This skill builds **L0 of the primitive lifecycle** (ladder: [PRIMITIVE_LIFECYCLE.md](../../../my-tutoring-app/src/components/lumina/docs/PRIMITIVE_LIFECYCLE.md)): a pedagogically sound, kit-styled, multi-instance, answer-leak-audited primitive whose generator reliably produces its **one core task identity**, registered end-to-end and passing eval-test. Capabilities are layered on afterward by the add- skills — each is the single source of truth for its layer. Never inline another skill's template here.

**Deliberately NOT built at birth** (deferred to layers):
- **Eval-mode ladder** — every mode beyond the core one, their β priors, `resolveEvalModes`, mixed-path (SP-21) handling → `/add-eval-modes`
- **Support tiers, sound, voice control** → their skills, in the ladder order the birth certificate prints (Phase 8). Spoken-production primitives wire voice with `/primitive add-voice-control` (open-mic answer/choice); its doctrine — asymmetric grading + quiet-tutor laws, plus the push-to-talk reference — lives in `docs/SPOKEN_INTERACTION_DOCTRINE.md`.

**Never deferred** (expensive or impossible to retrofit — the reason this skill front-loads them):
multi-instance schema (`challenges[]` required), a challenge-type field in the schema (even with one value — it's what makes densification cheap later), the Fork C/A/B generator decision, the answer-leak gating audit, Lumina-kit chrome, `onEvaluationSubmit` wiring, the Pip surface (Phase 2d — where Pip may point is an answer-leak decision, and the dock is a layout decision, both made while the component is written), and **the tutor: the teaching-workspace binding** (Phase 2b). A primitive is born on the canonical tutor path: the live tutor teaches from the workspace, the observer or the primitive's own check commits, the runtime owns progression. It is never born on the legacy channel (`useLuminaAI` + bracket-tag `sendText` + a catalog `tutoring:` block), which `/add-live-tutor-tools` would then have to tear out. The binding needs one catalog eval mode to pin, so birth declares the core mode, and only that one. A primitive that leaks answers or emits one binary signal is not "a lower rung" — it's debt (the Bucket A lesson).

## Architecture: Sequential Focused Agents

This skill uses **sequential agent phases** to maximize quality at each step. The main agent handles creative work (component design), then hands off to focused agents with tight mandates:

```
Phase 1: Requirements        (main agent)
Phase 2: Component            (main agent — creative work, incl. 2d Pip surface)
Phase 3: Mechanical registration (2-3 parallel subagents — types, catalog, eval+tester)
Phase 4: Generator             (FOCUSED agent — schema, prompt, post-validation)
Phase 5: Type check            (main agent — compile everything)
Phase 6: QA                    (FOCUSED agent — eval-test + G1/G2/G4/G5 sync rules)
Phase 7: Report / Fix loop     (main agent — incl. /curriculum curriculum-fit home check)
Phase 8: Birth certificate     (main agent — lifecycle L0 record + follow-up queue)
```

**Why the generator gets its own phase:** The generator is where quality lives or dies. It needs the component's render logic as input (to know which fields are required per challenge type) and focused attention on schema design and post-validation. Doing it in parallel with mechanical tasks produces sloppy generators.

**DO NOT read `ADDING_PRIMITIVES.md` or `ADDING_TUTORING_SCAFFOLD.md`** — those are 1500+ lines of reference docs meant for humans, and the second describes the legacy tutor channel. Everything you need is in this skill file, plus `/add-live-tutor-tools`' **W1 minimal binding → Plain shape (P)** section, which Phase 2b follows.

---

## Phase 1: Gather Requirements (Main Agent)

**If a PRD file is passed as an argument**, extract all requirements from it instead of asking the user. Read the PRD, identify the primitive(s) defined, and confirm with the user which one(s) to build. PRDs typically specify: name, domain, data structure, eval modes, challenge types, tutoring scaffold, and metrics — skip any questions already answered by the PRD. Build only the birth contract now: pick the CORE challenge type from the PRD's list and carry the rest of the ladder into the birth certificate as follow-up-queue input for `/add-eval-modes`. A PRD's tutoring scaffold is not built as a `tutoring:` block: its domain rules (what stays hidden, what the tutor must never say) become the card's `words` (`special` for a fact only this primitive has), and its struggles become miss candidates.

**Otherwise**, ask the user for:
- **Primitive name** (e.g., "CountingBoard", "FractionBar")
- **Domain** (math, engineering, literacy, astronomy, physics, science, media, assessment, core)
- **Purpose** (what it teaches)
- **Interactive or display-only?** (interactive = evaluation + tutoring)
- **Grade range** (K-2, 3-5, 6-8, 9-12, etc.)
- **Core task identity** (the ONE challenge type the primitive ships with at birth — its central skill, e.g. `build` for a counting board. If the design or PRD implies more types, record them as ladder candidates for the birth certificate's `/add-eval-modes` follow-up — do NOT build the ladder now)

## Phase 2: Design & Write the Component (Main Agent)

This is the **only creative work**. Read ONE reference component from the same domain for patterns, then design and write the component.

### Design gate — answer these five BEFORE writing code

Five principles distilled from shipped-then-corrected primitives. Write a one-line answer to each; a principle the design can't pass needs an explicit justification surfaced to the user before proceeding. Some primitives ARE legitimate exceptions (a vocabulary card has no simulation) — but the exception must be *chosen*, never defaulted into.

1. **Direct manipulation first** — What does the student TOUCH that is the learning object itself? Sliders and buttons may set parameters; they never replace the core interaction. A "Launch" button is a spectator sport; dragging the rocket upward is an experience. ([[direct-manipulation-first]])
2. **Living simulation** — If the primitive depicts a system or process, the visual must BE the explanation: the component owns real state/physics that visibly responds to the student, the model owns the words. A labeled diagram + MCQ is a worksheet in glass chrome — ask "how would this teach a student how a steam engine works?" ([[living-simulation-pattern]])
3. **Production over recognition** — Does the student *produce* (build, place, arrange, say, write) rather than only choose among options? Where the skill allows production, recognition-only is the weaker birth. And multi-step reasoning gets built INTO the interaction as explicit steps (PercentBar's `steps[]`), never collapsed into one slider/control. ([[production-modality-roadmap]], [[multistep-over-single-slider]])
4. **No visible timers on fluency** — If this primitive measures fluency or speed, capture response time silently in metrics; never render a countdown or ticking clock. Visible time pressure changes what's being measured and punishes anxious students. ([[no-timer-on-fact-fluency]])
5. **No answer-leak by layout** — Can the challenge be solved from the default UI state, placeholder text, labels, option phrasing, or the visual layout alone? Phase 6 audits leaks, but a leak *designed into the layout* costs a rewrite — design it out now. (CLAUDE.md Pedagogy rule #1)

*Spoken-modality primitive?* The tutor doctrine is quiet-by-default — frame once up front, silent per-round, celebrate rarely — and the elicitation copy must never contain the answer word. The full doctrine lives in `docs/SPOKEN_INTERACTION_DOCTRINE.md`, but the component's copy is born here; don't write chatty per-round tutor lines it will have to delete.

Record the five answers — they go into the Phase 8 birth certificate.

### 2a. Read a reference component

Pick one from the same domain:

| Domain | Good Reference Component |
|--------|-------------------------|
| math | `lumina/primitives/visual-primitives/math/CountingBoard.tsx` |
| engineering | `lumina/primitives/visual-primitives/engineering/TowerStacker.tsx` |
| astronomy | `lumina/primitives/visual-primitives/astronomy/MissionPlanner.tsx` |
| literacy | `lumina/primitives/visual-primitives/literacy/PhonicsBlender.tsx` |
| physics | `lumina/primitives/visual-primitives/physics/GravityDropTower.tsx` |
| core (explore+challenge) | `lumina/primitives/visual-primitives/core/FactFile.tsx` |
| core (timed drill) | `lumina/primitives/visual-primitives/core/FastFact.tsx` |

These are references for chrome and interaction. The tutor-wiring reference is `math/BarModel.tsx` + `barModelWorkspace.ts` + `BarModel.workspace.test.tsx` (workspace-only, Check-driven, gesture and spoken items). For a spoken-only answer, use `literacy/PhonicsBlender.tsx`; for a checked gesture beside speech, `literacy/CvcSpeller.tsx`.

### 2b. Write the component

Create: `lumina/primitives/visual-primitives/<domain>/<Name>.tsx`

**The data interface MUST follow the canonical multi-instance shape from [PRD §4](../../../my-tutoring-app/src/components/lumina/docs/PRD_WITHIN_MODE_INSTANCE_DENSITY.md#4-canonical-multi-instance-schema-pattern).** Singular schemas (one problem per session, no `challenges[]` array) are Bucket A by definition and require an immediate multi-instance refactor — don't create new ones.

```tsx
import React, { useState, useEffect, useRef } from 'react';
// Compose ALL chrome from the Lumina UI kit — the codified design system and
// single source of truth. `lumina/ui/index.ts` is the AUTHORITATIVE component
// list (it grows often) — read it and import only what this primitive needs.
// NEVER re-derive glass class strings or hand-roll answer/feedback/stepper chrome.
import {
  LuminaCard, LuminaCardHeader, LuminaCardTitle, LuminaCardDescription, LuminaCardContent,
  LuminaButton, LuminaBadge, LuminaPanel,
  // Multi-phase scaffold (header, prompt, answer entry, readouts):
  LuminaModeTabs, LuminaChallengeCounter, LuminaPrompt, LuminaStepper, LuminaInlineStat, LuminaStat,
  // Evaluation loop (every evaluable primitive):
  LuminaAnswerChoice, LuminaFeedbackCard, LuminaActionButton, LuminaHintDisclosure, LuminaScoreRing,
} from '../../../ui';
import { usePrimitiveEvaluation, PrimitiveEvaluationResult } from '../../../evaluation';
import type { <Name>Metrics } from '../../../evaluation/types';
import { useChallengeProgress } from '../../../hooks/useChallengeProgress';
import { usePhaseResults, type PhaseConfig } from '../../../hooks/usePhaseResults';
import PhaseSummaryPanel from '../../../components/PhaseSummaryPanel';

// EXPORT the challenge interface — the per-instance problem data
export interface <Name>Challenge {
  id: string;
  // ... per-challenge problem data (e.g., targetValue, prompt, expectedAnswer) ...
}

// EXPORT the data interface — single source of truth for the session shape
export interface <Name>Data {
  title: string;
  description: string;
  /** 3-6 challenges. REQUIRED. Built by the generator's pool service or orchestrator. */
  challenges: <Name>Challenge[];

  // Session-level config — keep flat. Per-challenge overrides are YAGNI.
  challengeType: '<coreType>'; // core task identity at birth. The field MUST exist from day one
                               // (schema surgery is expensive; /add-eval-modes widening this union is cheap).
  // ... other session-wide flags ...

  // Evaluation props (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<<Name>Metrics>) => void;
}
```

**`challenges` is required, not optional.** Optional `challenges?` fields are a smell — they create the latent gap where the generator never populates the array and the multi-instance code path is dead. See [SHIPPED_LOG §6j #1](../../../my-tutoring-app/src/components/lumina/docs/SHIPPED_LOG.md) (balance-scale post-mortem).

**Schema decision — pool service vs orchestrator (REQUIRED before Phase 4):**

Classify the per-challenge data BEFORE designing the schema. This determines whether the generator uses Fork C (code-only), Fork A (pool service) or Fork B (orchestrator) per [PRD §4](../../../my-tutoring-app/src/components/lumina/docs/PRD_WITHIN_MODE_INSTANCE_DENSITY.md#generator-pick-a-fork). Ask Fork C first: if code can author the content well, no model call is the better generator.

| Per-challenge data | Fork | Examples |
|---|---|---|
| **Code-authored** (the content is a world, simulation, or item space code builds fully — every item, answer and fixed label) | **C: Code-only** — no AI call. `registerContextGenerator` with a pure function of `ctx` (eval mode, `config.difficulty`, a seed) that returns N varied items; the catalog `description` names only the skills it was built for, so the manifest places it there and nowhere else | `dot-cards`, `machine-workshop`, `circuit-workbench`, `buoyancy-harbor` (`service/<domain>/<id>-generator.ts`) |
| **Value-only** (a number, coordinate, target, matrix values) | **A: Pool service** — the model emits wrapper only; local code picks N values | `factor-tree`, `place-value-chart`, `area-model`, `matrix-display`, `slope-triangle`, `histogram`, `systems-equations` |
| **Content-bearing** (word problem text, scenario context, label sets) | **B: Orchestrator** — N parallel AI calls; results merged | `bar-model`, `tape-diagram`, `coin-counter` |

Document the choice in the Required Fields Manifest in Phase 2c so the Phase 4 Generator Agent knows which fork to build.

**UI rules — compose ALL chrome from the Lumina UI kit (`lumina/ui`). NEVER raw glass class strings, and NEVER hand-roll answer/feedback/stepper/score widgets. The barrel `lumina/ui/index.ts` is the live component list — read it; pull what you need.**
- **Containers/labels:** `LuminaCard` (`surface=`) + Header/Title/Description/Content, `LuminaPanel` (nested, optional `accent` rail), `LuminaBadge` (`accent=`), `LuminaCallout` (icon-chip + uppercase label + body), `LuminaSectionLabel`, `LuminaTable` (`columns`/`rows`), `LuminaAccordion`/`LuminaAccordionItem`.
- **Controls:** `LuminaButton` (`tone="ghost|primary|danger|subtle"`), `LuminaSlider` (smooth feel baked in), `LuminaStepper` (−/value/+ number entry — NEVER hand-roll this; a hand-rolled one already shipped a broken Tailwind class), `LuminaChoiceChip`.
- **Multi-phase scaffold:** `LuminaModeTabs` (eval-mode pills), `LuminaChallengeCounter` ("Challenge X of Y", `variant="text|dots"`), `LuminaPrompt` (task/question banner), `LuminaInlineStat` / `LuminaStat` (readouts), `LuminaProgress`.
- **Evaluation loop (use these for EVERY evaluable primitive — don't hand-roll):** `LuminaAnswerChoice` (answer-option state machine — `state="idle|selected|correct|incorrect|dimmed"`), `LuminaFeedbackCard` (`status="correct|incorrect|insight"` + `teachingNote`), `LuminaActionButton` (`action="check|retry|next"` — on-brand glass, NOT solid blue), `LuminaHintDisclosure`, `LuminaScoreRing`. Tiers come from `getPerformanceTier`/`TIERS` in tokens — never re-declare a local TIER_CONFIG.
- Need a shadcn part NOT in the kit (Tabs, Switch, Select, Collapsible, Dialog)? Import from `@/components/ui/*` and theme via exported tokens (`surface`, `text`, `accentText`, `accentSoftBg`, `accentChipBg`, `accentStrongText`) — do NOT reinvent class strings.
- **Boundary:** the kit is the FRAME (chrome). The bespoke interaction surface — canvas, drag targets, the simulation object the student manipulates — stays custom per primitive. Never force it into kit components.

**If interactive, bind the teaching workspace — the canonical tutor path.** Follow `/add-live-tutor-tools` → *W1 minimal binding* → *Plain shape (P)*; it is the single source of truth for the binding, so read it now instead of rebuilding it from this summary. Born, not migrated, so there is no scripted path to keep:

- **Domain module** `<x>Workspace.ts` beside the component, pure: `workspaceAssignment(challenge)` → `{ id, task, response }` (`'gesture'` when the primitive's own check judges; `'speech'` plus `expectedAnswer` and known spoken `misses` when the learner says the answer), `workspaceScene(challenge, view)` → the facts of what is drawn and asked, never the answer, and the check with its `describe<X>Work` (the learner's work in words, never the key) and `<x>Miss` (a named wrong answer).
- **Component** `<Name>Surface`: `const use<Name>Progress = useWorkspaceProgressFor('<id>')` at module level, called with `{ challenges, getChallengeId, instanceId, objectiveId, planItemId, workspace, assignment: workspaceAssignment, onItemOpened }`. `onItemOpened(index, retry)` clears the working surface (fresh item and Try again). Every check calls `progress.commitCheck(describe(...), correct, miss)`. A `useLayoutEffect` with no dependency list sets `workspace.current = { ...workspaceScene(...) }`. Close input while `progress.canAttempt === false`.
- **One progression owner:** the runtime moves the index. No Next button, no advance timer, no `useLuminaAI`, no `sendText`.
- **Export** `withWorkspaceOnly('<id>', <Name>Surface, props => props.data.title)`. Outside a bound session it shows the needs-the-tutor card.
- **Display-only (exposition)** primitives are an ungraded teaching surface: `teachingWorkspace.ungraded` (see `/add-live-tutor-tools` and `TEACHING_WORKSPACE.md`), not a bare component.

**REQUIRED: the workspace progress hook (above) + `usePhaseResults` + `PhaseSummaryPanel`** for every evaluable primitive. `useWorkspaceProgressFor` returns the `useChallengeProgress` shape (`currentIndex`, `results`, `isComplete`, `recordResult`) plus `commitCheck`, `canAttempt`, `practiceSummary` and `recordsEvaluation`. These hooks are the canonical multi-instance wiring — skipping them produces Bucket A primitives that need an immediate refactor. Only display-only primitives (no scoring, no IRT routing) may skip.

```tsx
// Module-level phase config (one entry per challengeType; single-mode sessions get one entry)
const PHASE_TYPE_CONFIG: Record<string, PhaseConfig> = {
  '<coreType>': { label: '<Core Mode Label>', icon: '🧱', accentColor: 'purple' },
  // /add-eval-modes adds one entry per ladder rung later
};

// Module level: the teaching workspace is this primitive's only controller.
const use<Name>Progress = useWorkspaceProgressFor('<id>');

// Inside <Name>Surface — replaces ~100 lines of manual state + useMemo:
const workspace = useRef<TeachingWorkspace | null>(null);
const openItem = useRef<(index: number, retry: boolean) => void>(() => {});
const progress = use<Name>Progress<<Name>Challenge>({
  challenges: data.challenges, getChallengeId: (ch) => ch.id,
  instanceId: resolvedInstanceId, objectiveId: data.objectiveId, planItemId: runtimePlanItemId,
  workspace, assignment: workspaceAssignment,
  onItemOpened: (index, retry) => openItem.current(index, retry),  // bound below, once the setters exist
});
const { currentIndex: currentChallengeIndex, results: challengeResults, isComplete, recordResult } = progress;
const allChallengesComplete = isComplete || !!progress.practiceSummary;
const learnerBlocked = () => progress.canAttempt === false;

const currentChallenge = data.challenges[currentChallengeIndex] ?? null;

const phaseResults = usePhaseResults({
  challenges: data.challenges, results: challengeResults, isComplete: allChallengesComplete,
  getChallengeType: (ch) => ch.type ?? data.challengeType,
  phaseConfig: PHASE_TYPE_CONFIG,
  // Custom getScore for primitives with within-challenge sub-phases (place-value-chart, area-model):
  // getScore: (rs) => Math.round(rs.reduce((s, r) => s + (r.score ?? 0), 0) / rs.length),
});

// REQUIRED — per-challenge reset (PRD §5 rule 8), run by the runtime on a fresh item AND on Try again.
// Enumerate EVERY useState slot that depends on the active challenge.
// Grep for every useState and ask "would this be wrong for the next challenge?"
openItem.current = (index, retry) => {
  setMyInteractionState(initial(data.challenges[index]));
  setFeedback('');
};

// REQUIRED — the check commits the verdict; never a direct incrementAttempts/recordResult for it.
const handleCheck = () => {
  if (learnerBlocked() || !currentChallenge) return;
  const correct = <x>Matches(currentChallenge, view);
  progress.commitCheck(describe<X>Work(currentChallenge, view), correct, <x>Miss(currentChallenge, view));
  // Keep a recordResult only when it adds the primitive's own fields (a score, the strategy used).
};

// The scene the tutor and observer see, republished every render.
useLayoutEffect(() => {
  if (currentChallenge) workspace.current = { ...workspaceScene(currentChallenge, view) };
});
```

A passive completion-detect (e.g. factor-tree's "all leaves prime") calls `commitCheck` from its handler or effect, behind a content-match guard so a stale state never commits. Submit the evaluation only when `progress.recordsEvaluation !== false` (the live host has no evaluation provider); the runtime's `advance()` returns `false`, so an "advance returned false → submit" path still runs once the last challenge is correct.

**REQUIRED — answer-leak gating audit (PRD §5 rule 7).** Before declaring the component done, walk every label, tooltip, panel, stats display, frequency label, and default value in the rendered UI. Ask: *does this disclose the current mode's correct answer?* Labels correct as defaults are assessment-defeating as challenges. Examples:
- `histogram` hides the stats panel (`showStatistics: false`) in `estimate_center` mode — the mean was printed in plain text otherwise.
- `histogram` hides bar frequency labels in `find_modal_bin` / `read_frequency` — the height number above each bar IS the answer.
- `strategy-picker`'s `TallyViz` originally printed `"{total} total"` underneath the SVG — student read the answer instead of computing it.

Mode-specific visibility flips live in the component, reading `currentChallenge.challengeType` to decide what's hidden.

**REQUIRED — no in-component phase navigator on a single problem (PRD §5 rule 13).** If you find yourself building `setPhase('explore' | 'practice' | 'apply')` UI that walks the student through multiple interaction shapes on ONE problem, STOP. Eval-mode pinning makes the phase walk redundant — each of those phases is a different challenge in the session, not stages within one. See `function-machine` (§6f #1) and `percent-bar` (PRD §6 backlog) for the anti-pattern.

**Between-challenge pacing** belongs to the runtime: it advances after the committed outcome settles, so the success state stays readable without a primitive-owned "Next X →" button.

Render the summary:
```tsx
{allChallengesComplete && phaseResults.length > 0 && (
  <PhaseSummaryPanel
    phases={phaseResults}
    overallScore={submittedResult?.score ?? localOverallScore}
    durationMs={elapsedMs}
    heading="Challenge Complete!"
    celebrationMessage="You completed all phases!"
    className="mb-6"
  />
)}
```

Completion speech comes from the shared lifecycle (`practiceSummary`); the component sends no `[ALL_COMPLETE]` message.

**Display-only primitives may skip these hooks.** Reference: components without scoring, no IRT routing, no `usePrimitiveEvaluation`.

### 2c. Identify outputs for subagents

After writing the component, note:
- The **component ID** (kebab-case, e.g., `counting-board`)
- The **exported data interface name** (e.g., `CountingBoardData`)
- The **component file path** relative to lumina/
- Whether it's **interactive** (needs evaluation + the workspace binding)
- The **domain module** path (`<x>Workspace.ts`), the core mode's `response` (`gesture` / `speech`) and its named misses
- The **card and boss** (`<x>.card.ts` + `<x>.boss.ts`; the framework: `../review-live-wiring/references/boss-framework.md`). **Pick the preset first**: spoken + tutor-judged → `SPOKEN` + `spokenBoss` (model `direct-instruction/diSpokenPractice.{card,boss}.ts`); one tap the activity checks → `TAP_ONE` + `tapBoss` (model `biology/classificationSorter.{card,boss}.ts`); anything else → bespoke `defineBoss` (model `biology/cellBuilder.{card,boss}.ts`). The card holds per mode how the learner answers, who judges, the flow, moves if the job does not say them, and misses; and the words (`job`, `answer`, `question`, an optional `special` for facts only this primitive has; a rule true of every board or spoken mode belongs in the shared doctrine). No prose guidance: the shared rotation writes the rules from the card. A spoken key is `spokenKeyText`, and its generator spreads `spokenKeyProperties`
- **Additional challenge types the design implies** (birth-certificate ladder candidates for `/add-eval-modes` — NOT built now)
- The **required fields per challenge type** — for each `render<Type>Challenge()` function in the component, list every data field it reads. This is the CONTRACT the generator must fulfill.

**IMPORTANT — Required Fields Manifest:** Before proceeding to Phase 3, create a structured list like this:

```
REQUIRED FIELDS PER CHALLENGE TYPE:
- type="identify": targetCoin (answer), options[] (MC choices), coins[] (visual display)
- type="count": displayedCoins[] (visual), correctTotal (answer, must equal sum of displayedCoins)
- type="compare": groupA[] (visual), groupB[] (visual), correctGroup (answer, must match actual totals)
```

This manifest is passed to the Generator Agent in Phase 4. It prevents the #1 source of bugs: generators producing data the component can't render.

### 2d. Wire the Pip surface

Every interactive primitive is born on a boss, and **on a boss Pip is framework**: the workspace runner publishes it, and the component only renders `<PipDock />` (above the answer surface, below the instruction) and `<PipWorkspace>` around the answer surface (`pip/WorkspacePip.tsx`; `../review-live-wiring/references/boss-framework.md`). No Pip hook, no policy file, no surface test of its own: `pip/WorkspacePip.surface.test.tsx` covers every boss that marks the layout, and `boss.test.ts` fails a boss that wires Pip by hand. Steps 1-4 below apply only when the answer-leak audit shows the whole-region point is wrong for this primitive; then follow `/primitive add-pip-surface` and say why in the birth certificate.

1. **Decide targeting with the answer-leak audit.** For the core task, write down where Pip may point (where the child works — a gap, the object the ask names, a whole region) and where it must never point (anything that could be the answer). If every tappable thing is an answer choice, Pip points only at the region that holds them.
2. **Policy** — pick the family reference from `/primitive add-pip-surface` (judged spoken, judged hands, classic synchronous, classic async) and write `lumina/pip/<id>PipPose.ts` on `pipPhasePose`.
3. **Component** — `usePipTargets` refs plus `data-pip-object` markers on eligible elements, `pip.look` in the child's existing handlers, an inline `usePipSurface` builder, and the dock placed between the cue target and the answer surfaces.
4. **Test** — `lumina/pip/<Name>.surface.test.tsx`: mock the phase inputs and assert the pose for the cue (including where Pip must not point), a child touch, a confirmed result, and unmount clearing the store.

Display-only primitives skip 2d. Record the targeting lines — they go into the Phase 8 birth certificate.

---

## Phase 3: Parallel Mechanical Subagents

After the component is written, launch **2-3 parallel subagents** using the Agent tool (A: types+registry, B: catalog, C: evaluation+tester — C only if interactive). Each reads only the files it needs. These are all mechanical registration tasks — no creative decisions.

**IMPORTANT: The generator is NOT built here.** It gets its own focused phase next.

### Subagent A: "Register types & primitive UI"

Prompt template:
```
Register a new Lumina primitive in the type system and UI registry.

Component ID: `<id>`
Component name: `<Name>`
Domain: `<domain>`
Data interface: `<Name>Data`
Component file: `lumina/primitives/visual-primitives/<domain>/<Name>.tsx`
Interactive: <yes/no>

Tasks:
1. Read `my-tutoring-app/src/components/lumina/types.ts`
   - Add `'<id>'` to the `ComponentId` union type (find the union, add alphabetically)
   - Add re-export: `export type { <Name>Data } from './primitives/visual-primitives/<domain>/<Name>';`

2. Read `my-tutoring-app/src/components/lumina/config/primitiveRegistry.tsx`
   - Add import: `import <Name> from '../primitives/visual-primitives/<domain>/<Name>';`
   - Add registry entry in PRIMITIVE_REGISTRY:
     ```
     '<id>': {
       component: <Name>,
       sectionTitle: '<Display Name>',
       showDivider: true,
       dividerStyle: 'left',
       allowMultiple: true,
       containerClassName: 'max-w-6xl mx-auto mb-20',
       supportsEvaluation: <true if interactive>,
     },
     ```

Both edits are append operations — match the existing style in each file.
```

### Subagent B: "Add catalog entry"

Prompt template:
```
Add a catalog entry for a new Lumina primitive so the AI can select it.

Component ID: `<id>`
Purpose: <what the primitive teaches>
Grade range: <grade range>
Interactive: <yes/no>
Core challenge type: `<coreType>`

Tasks:
1. Read `my-tutoring-app/src/components/lumina/service/manifest/catalog/<domain>.ts` to see the existing pattern

2. Add a new entry to the catalog array:
   ```typescript
   {
     id: '<id>',
     description: '<Clear description>. Perfect for <use case>. ESSENTIAL for <grade> <subject>.',
     constraints: '<Any limitations>. The manifest must NOT supply specific per-challenge values — the pool service or orchestrator builds challenges deterministically.',
     supportsEvaluation: <true if interactive>,
     // Interactive only: the ONE core mode, so the workspace has a mode to pin.
     evalModes: [{ evalMode: '<coreType>', label: '<Core Mode Label>', beta: <prior>, scaffoldingMode: 1, challengeTypes: ['<coreType>'], description: '<what the mode asks>' }],
     ...bossEntry(<x>Card),   // teachingWorkspace + audioInput from `<x>.card.ts`; never written by hand
   },
   ```

3. Interactive only: add the matching prior to `backend/app/services/calibration/problem_type_registry.py` (`"<id>": { "<coreType>": PriorConfig(<prior>, "<label>") }`), and write the card `<x>.card.ts` (facts; it imports only types, `live-activity/boss` and other cards) and the boss `<x>.boss.ts` beside the component, on its preset (`spokenBoss` / `tapBoss` / bespoke `defineBoss`). Register it with `bossAdapter(<x>Boss)` in `activityContract.ts` and `bossJourney(<x>Boss)` in `liveJourneySpec.ts`. No `adapters/<x>Live.ts` and no hand-written journey row. Check it with `node scripts/boss-card.mjs <id>` and `/review-live-wiring <id>`; `boss.test.ts` fails on a missed registration.

Rules:
- `description` is the retrieval surface for BOTH manifest selection and /curriculum curriculum-fit — name the skill taught, the grade band, and the subject explicitly.
- `evalModes` holds the core mode ONLY. Every further mode is /add-eval-modes' layer (it owns the ladder, `resolveEvalModes` and the mixed path).
- Do NOT add a `tutoring` field. A workspace-only family sends `tutoring: null`, so a block would reach no tutor. The tutor's primitive-specific text is the card's `words`.
```

### Subagent C: "Evaluation types & tester"

Prompt template (only if interactive):
```
Add evaluation metrics and tester entry for a new Lumina primitive following the canonical 9-field flattened shape from PRD §4.

Component ID: `<id>`
Component name: `<Name>`
Domain: `<domain>`
Data interface: `<Name>Data`
Challenge type(s): `<coreType>` (single core mode at birth)

Tasks:

1. Read `my-tutoring-app/src/components/lumina/evaluation/types.ts`
   - Add metrics interface using the canonical 9-field shape (PRD §4):
     ```typescript
     export interface <Name>Metrics extends BasePrimitiveMetrics {
       type: '<id>';
       challengeType: '<coreType>'; // union widens when /add-eval-modes builds the ladder
       totalChallenges: number;
       correctCount: number;
       attemptsCount: number;          // total tries across all challenges
       firstTryCount: number;          // challenges scoring 100 (first-try correct)
       hintsViewed: number;
       overallAccuracy: number;        // 0-100, average per-challenge score
       averageAttemptsPerChallenge: number;
     }
     ```
   - Add `<Name>Metrics` to the `AnyPrimitiveMetrics` union type.
   - DO NOT add per-challenge tautological fields (currentInput, phaseStep, mode-specific per-instance state) — they measure the LAST challenge, not the session (PRD §5 rule 18). If the primitive has genuine session-level signal not captured by the 9 canonical fields, justify it before adding.

2. Read `my-tutoring-app/src/components/lumina/evaluation/index.ts`
   - Re-export `<Name>Metrics` in the domain's export block.

3. Read `my-tutoring-app/src/components/lumina/components/<Domain>PrimitivesTester.tsx` and apply the 5-edit checklist (PRD §5 rule 17):

   **Edit 1 — Import the component:**
   ```tsx
   import <Name> from '../primitives/visual-primitives/<domain>/<Name>';
   ```

   **Edit 2 — Add to `PrimitiveType` union:**
   ```tsx
   type PrimitiveType = '...' | '<id>';
   ```

   **Edit 3 — Add to its group in `PRIMITIVE_GROUPS`** (`PRIMITIVE_OPTIONS` is derived from the groups; a tester with no groups lists options directly):
   ```tsx
   { value: '<id>', label: '<Display Name>', icon: '<emoji>', topic: '<short topic>' },
   ```

   **Edit 4 — Add render case (PASS evaluation props — DO NOT omit `onEvaluationSubmit`):**
   ```tsx
   case '<id>':
     return (
       <<Name>
         {...(data as Parameters<typeof <Name>>[0]['data'])}
         instanceId={instanceId}
         skillId={skillId}
         subskillId={subskillId}
         objectiveId={objectiveId}
         onEvaluationSubmit={handleEvaluationSubmit}
       />
     );
   ```
   `instanceId` is the preview's stable ID — the helper's anchor and Pip's dock share it, so never omit it or let the component mint its own.

   **HARDCODED MOCK FIXTURES ARE A BUG.** If you find yourself constructing a `<Name>Data` object with literal field values in the render case, STOP — that masks all generator changes from the tester preview (the measurement-tools fixture-bug, SHIPPED_LOG §6k #4). Always spread the generator's `data` via `...(data as Parameters<...>[0]['data'])`.

   **Edit 5 — Add metrics breakdown block in the results panel:**
   ```tsx
   {result.metrics.type === '<id>' && (
     <div className="mt-2 text-xs text-slate-500 grid grid-cols-2 gap-1">
       <span>Mode: {result.metrics.challengeType}</span>
       <span>Correct: {result.metrics.correctCount}/{result.metrics.totalChallenges}</span>
       <span>First try: {result.metrics.firstTryCount}</span>
       <span>Attempts: {result.metrics.attemptsCount}</span>
       <span>Avg attempts: {result.metrics.averageAttemptsPerChallenge.toFixed(1)}</span>
       <span>Hints viewed: {result.metrics.hintsViewed}</span>
       <span>Accuracy: {result.metrics.overallAccuracy.toFixed(0)}%</span>
     </div>
   )}
   ```
```

**Why `onEvaluationSubmit` MUST be passed:** `usePrimitiveEvaluation` guards against double submission via `submittedRef`, and omitting the prop silently suppresses ALL metrics submission from the tester.

---

## Phase 4: Focused Generator Agent

**This is the most important phase.** The generator determines whether the primitive actually works. Launch a single focused agent with a tight mandate.

**Why separate:** The generator needs to understand the component's render paths to know which fields are truly required per challenge type. It also needs focused attention on schema design (flat vs nested, required vs nullable) and post-validation (reject vs fallback). This work should not compete for context with mechanical registration.

### Generator Agent Prompt Template

```
Create a content generator for a Lumina primitive. This is the MOST CRITICAL file —
it determines whether the primitive renders correctly or breaks silently.

If Phase 2c chose Fork C (code-only): skip Task 2's schema and every AI step. Write
`service/<domain>/<id>-generator.ts` exporting a pure `(ctx: GenerationContext) => <Name>Data`
that reads eval mode, `config.difficulty` and a seed, builds N distinct items with code-computed
answers, and register it with `registerContextGenerator`. Same Required Fields Contract, same
validation. Verify variety by generating 10 times and confirming the items differ.

## Primitive Context

Component ID: `<id>`
Data interface: `<Name>Data`
Import path: `../../primitives/visual-primitives/<domain>/<Name>`
Domain: `<domain>`
Purpose: <what the primitive teaches>
Grade range: <grade range>

## REQUIRED FIELDS CONTRACT

These fields MUST be present in the generator output for each challenge type.
The component READS these fields — if any are missing, the challenge renders broken.

<paste the Required Fields Manifest from Phase 2c>

## Your Tasks

### Task 1: Read reference files

1. Read the component file to understand exactly what fields each render function reads:
   `my-tutoring-app/src/components/lumina/primitives/visual-primitives/<domain>/<Name>.tsx`

2. Read ONE existing generator from the same domain for patterns:
   `my-tutoring-app/src/components/lumina/service/<domain>/generate-<existing>.ts`

### Task 2: Design the schema

Design an AI schema that reliably produces multi-instance valid data. **Read [PRD §4 + §5](../../../my-tutoring-app/src/components/lumina/docs/PRD_WITHIN_MODE_INSTANCE_DENSITY.md) before designing anything — the schema decision is upstream of the schema text.**

**CRITICAL SCHEMA RULES:**

1. **Pick the fork from Phase 2c (PRD §5 rule 1).** The per-challenge data classification was made in Phase 2c. Now build the corresponding generator shape:

   **Fork A — Pool service (value-only per-challenge data).** The model emits ONLY the session wrapper (title, description, challengeType, mode flags). The N challenges are built deterministically in local code.

   ```typescript
   // Schema: wrapper metadata only — the model does NOT emit per-challenge data
   const wrapperSchema: Schema = {
     type: Type.OBJECT,
     properties: {
       title: { type: Type.STRING, description: 'Session title (do NOT name specific problems)' },
       description: { type: Type.STRING },
       challengeType: { type: Type.STRING, enum: [...] },
       gradeBand: { type: Type.STRING },
     },
     required: ['title', 'description', 'challengeType'],
   };

   // Local pool service builds N challenges deterministically:
   const challenges = selectFooChallenges(challengeType, { count: 4 });

   return { ...wrapper, challenges };
   ```

   Reference: [generate-factor-tree.ts](../../../my-tutoring-app/src/components/lumina/service/math/generate-factor-tree.ts), [generate-balance-scale.ts](../../../my-tutoring-app/src/components/lumina/service/math/generate-balance-scale.ts), [generate-histogram.ts](../../../my-tutoring-app/src/components/lumina/service/math/generate-histogram.ts), [generate-systems-equations.ts](../../../my-tutoring-app/src/components/lumina/service/math/generate-systems-equations.ts).

   > Note: the Fork A "Auto (mixed)" single-tier trap (**SP-21**) only exists once a primitive has 2+ challengeType tiers. At birth there is one challengeType, so it cannot fire — `/add-eval-modes` owns the mixed-path fix and documents it when the ladder is built. Design the pool builder so a `selectMixed<Name>Challenges` sibling is easy to add later (per-type builder functions, `canonKey` dedup — both already required below).

   **Fork B — Orchestrator (content-bearing per-challenge data).** N parallel AI calls (Promise.all) of a per-mode sub-generator; results merged into `challenges[]`. Use **orchestrator-same-mode** (one call shape, N copies) when the session pins to a single eval mode (the common case). Use **orchestrator-mixed-type** only when one render spans multiple challenge types.

   ```typescript
   const subGenerator = subGeneratorFor(challengeType);
   const results = await Promise.all(
     Array.from({ length: DEFAULT_INSTANCE_COUNT }, () => subGenerator(ctx.topic, ctx.gradeContext))
   );
   const challenges = results.map((r, i) => ({ ...r.challenge, id: `foo-${i + 1}` }));
   return { ...firstResult.wrapper, challenges };
   ```

   Reference: [generate-bar-model.ts](../../../my-tutoring-app/src/components/lumina/service/math/generate-bar-model.ts), [generate-tape-diagram.ts](../../../my-tutoring-app/src/components/lumina/service/math/generate-tape-diagram.ts), [generate-function-sketch.ts](../../../my-tutoring-app/src/components/lumina/service/math/generate-function-sketch.ts).

2. **Structured-output the model is CONVERGENT on values (PRD §5 rule 2).** With `responseMimeType: "application/json"` + `responseSchema`, the model IGNORES temperature for numeric/categorical values — same composites, same coordinates, same scenarios on every call, even at temperature 0.9. This is documented in [NUMBER_POOL_SERVICE.md](../../../my-tutoring-app/src/components/lumina/service/math/NUMBER_POOL_SERVICE.md).

   **Implication:** if you put per-challenge value fields in the AI schema and rely on temperature for variance, the N challenges will be near-identical. ALWAYS pre-randomize value-only fields in code (Fork A) or use N independent parallel calls so independent draws produce variance (Fork B). NEVER rely on prompt-level "spread coverage" instructions to the model — they don't work.

3. **Pool-service variance enforcement (PRD §5 rule 3).** When the pool has structural categories beyond a single binary (odd/even, easy/hard, operation-family, distribution-shape), enforce one-per-category before back-filling. Standard pattern:

   ```typescript
   const families = new Set<string>();
   const selected: Challenge[] = [];
   for (const candidate of shuffled) {
     if (selected.length >= target) break;
     if (!families.has(family(candidate))) {
       selected.push(candidate);
       families.add(family(candidate));
     }
   }
   // back-fill remaining slots; force-swap if monoculture survived
   ```

   See factor-tree's "≥1 odd composite" guarantee, function-machine's operation-family rotation, histogram's shape rotation.

4. **Pre-compute expected answers in the generator (PRD §5 rule 4).** For deterministic-answer challenges, store `expectedScalar` / `expectedMatrix` / `expectedX,Y` / `targetAnswer` on the challenge object. Submit-time scoring becomes `parseFloat(input) === expected`. NEVER re-derive at submit — that's a class of stale-state bugs the multi-instance refactor exists to eliminate.

5. **Back-solve from the integer answer when constraints depend on it (PRD §5 rule 5).** Don't forward-search for integer solutions; pick `(x₀, y₀)` freely, then derive equation parameters that make both lines pass through it. Acceptance rate goes from ~5% to ~95%. Reference: `buildSlopeInterceptChallenge` in [generate-systems-equations.ts](../../../my-tutoring-app/src/components/lumina/service/math/generate-systems-equations.ts).

6. **Canonical-key dedup** prevents duplicate challenges within a session:

   ```typescript
   const canonKey = (ch: Challenge) => `${ch.foo}|${ch.bar}|${ch.expectedX},${ch.expectedY}`;
   const seen = new Set<string>();
   while (challenges.length < target && attempts++ < target * 20) {
     const ch = builder(...);
     if (seen.has(canonKey(ch))) continue;
     seen.add(canonKey(ch));
     challenges.push(ch);
   }
   // fallback: accept duplicates if the candidate space was too narrow
   ```

7. **Index-derived challenge IDs, not `Date.now()`.** When using parallel orchestrator calls, all N resolve in the same millisecond and collide. Assign IDs from index AFTER Promise.all returns:

   ```typescript
   const challenges = results.map((r, i) => ({ ...r.challenge, id: `foo-${i + 1}` }));
   ```

   `useChallengeProgress` uses these IDs as React keys and the reset useEffect's dependency — collisions silently break the per-challenge state reset.

8. **Flatten arrays inside challenge objects** to avoid malformed LLM JSON (Fork B only, since Fork A doesn't emit per-challenge data from the model):
   - `options: string[]` → `option0`, `option1`, `option2`, `option3`
   - `coins: {type, count}[]` → `coin0Type`/`coin0Count` through `coin3Type`/`coin3Count`
   - After AI call, reconstruct arrays from flat fields.

9. **NEVER make a field nullable if the component reads it without a fallback.** Cross-check against the Required Fields Contract.

10. **If using multi-type schema with nullable fields:** After flat-field reconstruction, VALIDATE that each challenge has all required fields for its type. REJECT (return null) any challenge missing critical data. NEVER silently fall back to a default value.

11. **Learner notes reach the content (attempt notes, `service/attemptNotes/`).** At generation the dispatch site may hand the generator notes about what this child recently missed ("said das for bus"), picked for this activity. They are private prompt input: the goal is to give the child another try at the missed thing inside the same objective. The generator needs one channel for them, by fork:

    | The content is | Channel | What to write |
    |---|---|---|
    | Model-authored (Fork B, or Fork A's wrapper prompt) | The scope section | Put `${buildScopePromptSection(ctx.scope)}` in every prompt that authors items (`../scopeContext`). The notes section is appended to it. Use `ctx.scope` as resolved; a scope rebuilt by hand drops the notes. |
    | Model-authored words, letters or sort groups (literacy) | The themed focus line | `themedFocusLine(topic, ctx.intent, {...})` (`../literacy/themeFocus`). Pass `ctx.intent` unmodified; the helper states the notes after the theme rules. |
    | Model-authored, prompt interpolates intent itself | The intent tail | `const { intent, section } = splitLearnerNotes(ctx.intent)` (`../attemptNotes/notes`); put `intent` in the intent line and `${section}` on its own line. Never wrap the whole string in "theme" wording, and never truncate or regex-parse it. |
    | Code-built (Fork C, a pool, an item or word space) | The picker | `noteFocusWords()` (`../attemptNotes/focus`) returns the exact items to offer again, lower case, or null. Prefer them among the candidates the scope already holds: at most two per session, each in place of the candidate nearest it in difficulty, never widening the range. `tierPick` in `wordSpace/pick.ts` already does this. |

    Limits, every fork: a note never changes eval mode, tier, range or item count; its wording never appears in student-visible text; the generator does not spread `ctx.raw` or `config` into its output (a copied `learnerNotes` field would reach the client; the dispatch site scrubs it, do not rely on that).

### Task 3: Write the generator

Create: `my-tutoring-app/src/components/lumina/service/<domain>/generate-<id>.ts`

Structure:
```typescript
import { Type, type Schema } from "../aiProvider/aiTypes";
import { <Name>Data } from "../../primitives/visual-primitives/<domain>/<Name>";
import { ai } from "../aiClient";

// NO eval-mode utilities at birth — /add-eval-modes wires resolveEvalModes,
// CHALLENGE_TYPE_DOCS, and schema constraining when it builds the ladder.

// Schema definition...
// Generator function...
// Post-validation...
```

**Generator function signature (context-native — the only form):**
```typescript
import type { GenerationContext } from '../generation/generationContext';

export const generate<Name> = async (ctx: GenerationContext): Promise<<Name>Data> => { ... };
// Read ctx.topic, ctx.gradeContext, ctx.grade, ctx.intent, ctx.objective, ctx.scope, ctx.supportTier,
// ctx.learnerNotes. `ctx.raw` is for a genuinely primitive-specific field only; never spread it into the output.
```

**Post-validation checklist (MANDATORY):**
1. After the model returns, reconstruct arrays from flat fields
2. For EACH challenge, validate required fields per type (use the contract)
3. REJECT challenges missing required fields (return null, filter nulls)
4. Recompute derived answers from visual data (e.g., correctTotal from displayedCoins)
5. Log rejection counts so we can debug
6. If all challenges rejected, use type-appropriate hardcoded fallback
7. (Eval-mode semantic differentiation and the SP-21 mixed path are /add-eval-modes'
   checklist, not birth's — there is exactly one challengeType at birth.)

**Anti-patterns to AVOID:**
- `correctTotal ?? 10` — silent fallback masks broken generation
- `challenge.options = options ?? ['a','b','c','d']` — hardcoded fallback produces static challenges
- Accepting a challenge with empty visual data (no coins, no groups, no items to interact with)

### Task 4: Register the generator

Read `my-tutoring-app/src/components/lumina/service/registry/generators/<domain>Generators.ts`
- Add import: `import { generate<Name> } from '../../<domain>/generate-<id>';`
- Add registration:
  ```
  registerContextGenerator('<id>', async (ctx) => ({
    type: '<id>',
    instanceId: ctx.instanceId,
    data: await generate<Name>(ctx),
  }));
  ```
  The registry resolves `ctx` once (`resolveGenerationContext`); a handler never shapes config.

### Task 5: Self-verify

After writing the generator, mentally trace one challenge through:
1. The model returns flat fields → reconstruction → validation → component render
2. For each required field in the contract, confirm the generator either:
   a. Produces it reliably (non-nullable in schema), OR
   b. Derives it in post-validation, OR
   c. Rejects the challenge if missing

If any required field can reach the component as undefined/empty, fix the generator before finishing.

3. Learner notes (rule 11): name the channel this generator uses, and confirm it is on the path that authors or picks the items:
   `grep -n "buildScopePromptSection\|themedFocusLine\|splitLearnerNotes\|noteFocusWords" service/<domain>/generate-<id>.ts`
   No match means the notes cannot change this primitive's content. Report that as a gap; do not leave it silent.
```

---

## Phase 5: Type Check (Main Agent)

After all agents complete, run: `cd "<abs>/my-tutoring-app" && ./node_modules/.bin/tsc --noEmit` (project-local binary, absolute path — bare `npx tsc` from repo root false-passes; zero NEW errors vs. baseline)

Fix any errors. Common issues:
- Missing `ComponentId` entry in types.ts
- Import path typos
- Metrics not added to PrimitiveMetrics union

Then run the Pip surface test: `cd "<abs>/my-tutoring-app" && npm test -- src/components/lumina/pip/WorkspacePip.surface.test.tsx` (it covers every boss that marks the layout; a primitive that took 2d's steps 1-4 also runs its own `pip/<Name>.surface.test.tsx`). A layout check in the browser is optional at birth — `/primitive add-pip-surface` Phase 3 has the script.

### 5b. Workspace checks (interactive only)

Run the checks in `/add-live-tutor-tools` → W1 → **Checks** after the generator is registered (it needs real content). In short:
1. Save the core mode's payload: `backend/venv/Scripts/python.exe backend/tests/tutor_live/save_payload.py --primitive <id> --mode <coreType>` (one generation call, frontend on :3000, no Live session).
2. Fill the boss's `drive` (a preset builds `play`; a bespoke boss's `play(right, item, ctx)` goes through the real controls; `bossJourney` builds the row) and add `<Name>.workspace.test.tsx` (spoken key published and gesture key not; a wrong commit that Try again reopens; a right one that completes once).
3. `npm run test:primitive -- <id>` (~1 min): its own tests, `workspaceContract.test.tsx` and the dry journey sweep filtered to its id, `lessonWorkspacePlan.test.ts` and `misses.test.ts` must pass; `npm run typecheck:lumina` = 0. Never run the whole `components/live-activity` suite (~5,800 tests, 10-15 min) for one primitive; it is only for a change to shared framework (`live-activity/runtime/`, the adapter contract).
4. Record the moments (free), then hand the user ONE replay command at `--samples 1` (`--observe` for a spoken mode); agents never run it. A miss is fixed on the shared boss path, not by re-sampling (`LIVE_TESTING.md`, USER RULING 2026-10-18). No Live run at birth.

---

## Phase 6: QA Agent

After type-check passes, launch a focused QA agent that runs eval-test and verifies generator↔component sync.

**Run for every evaluable primitive.** Skip only for display-only primitives.

### QA Agent Prompt Template

```
You are QA-testing a newly created Lumina primitive. Your job is to verify
the generator produces data that the component can actually render correctly.

## Primitive Context

Component ID: `<id>`
Component file: `my-tutoring-app/src/components/lumina/primitives/visual-primitives/<domain>/<Name>.tsx`
Generator file: `my-tutoring-app/src/components/lumina/service/<domain>/generate-<id>.ts`
Core challenge type: `<coreType>` (single mode at birth — no evalMode param)

## REQUIRED FIELDS CONTRACT
<paste the same manifest from Phase 2c>

## Your Tasks

### Task 1: Run eval-test

```bash
curl -s "http://localhost:3000/api/lumina/eval-test?componentId=<id>"
```

Run it 2-3 times — the variance rules (pool rotation, dedup) only show up across runs.

If connection refused, STOP and report: "Dev server not running — user must start it."

Display the response JSON for the user.

### Task 2: Apply G1-G5 Sync Rules

For each eval-test response, check ALL of these:

**G1 — Required fields per challenge type:**
For each challenge in fullData, check every field in the Required Fields Contract.
If a required field is missing or empty, flag as CRITICAL.

**G2 — Flat-field reconstruction audit:**
If the generator uses flat indexed fields (e.g., option0, option1), check whether
reconstruction actually produced arrays. If >50% of challenges have empty arrays, flag CRITICAL.

**G3 — (reserved for /add-eval-modes):**
Eval-mode semantic differentiation applies once the ladder exists. At birth, mark G3 N/A.

**G4 — Answer derivability:**
For each challenge, verify the correct answer can be computed from the visible data:
- MC: correct answer is in the options array
- Numeric: correctTotal equals sum of displayed items
- Comparison: correctGroup matches actual group totals
If not, flag CRITICAL.

**G5 — Fallback quality audit:**
Read the generator source. Find all fallback expressions (??, ||, ternary with default).
For each one:
- Is it reachable in normal operation? (Check if the model typically provides the field)
- If it fires, does it produce a correct challenge?
- If it fires for >30% of challenges, flag HIGH.

### Task 3: Report results

Print a results table:
```
QA Results — <id>
| Run | API Status | Challenges | G1 | G2 | G3 | G4 | G5 | Verdict |
|-----|-----------|------------|----|----|----|----|----|---------|
| birth (`<coreType>`) | pass | 5 | OK | OK | N/A | OK | OK | PASS |
```

For any failures, include:
- Which rule failed (G1-G5)
- Which challenge(s) are affected
- What field is missing/wrong
- Whether the fix should go in GENERATOR, COMPONENT, or CATALOG

### Task 4: Fix issues (if any)

If any G1-G5 checks fail:
1. Read the generator source
2. Identify the root cause (missing validation, silent fallback, unreliable schema field)
3. Fix the generator
4. Re-run the curl to confirm the fix
5. Re-check the affected rules

Repeat until all modes pass all rules.

### Task 5: Save eval report

Save to: `my-tutoring-app/qa/eval-reports/<id>-<YYYY-MM-DD>.md`
Format:
```markdown
# Eval Report: <id> — <YYYY-MM-DD>

## Results
| Run | Status | Issues |
|-----|--------|--------|
| birth (`<coreType>`) | PASS | — |

## G1-G5 Sync Check: ALL PASS
(or list any issues found and fixed)
```
```

---

## Phase 7: Report (Main Agent)

After QA passes, report to the user:
- Files created/modified (list all)
- Workspace binding (if interactive): the domain module, the card and boss, the core mode's response channel and misses, and the W1 check results
- Answer-leak audit result (what was walked, what got gated)
- QA results (pass/fail, any G1/G2/G4/G5 issues found and fixed)
- Pip surface (if interactive): where Pip points and never points, and the surface test result

**If QA found and fixed issues**, mention what was caught and how. This validates the phased approach.

### Curriculum-Fit Check (run `/curriculum curriculum-fit <id>`)

A new primitive only earns its place if a real curriculum skill routes to it. Run **`/curriculum curriculum-fit <primitive-id>`** now — it embeds the catalog `description` and checks, via the live retrieval path, whether a curriculum skill at the primitive's target grade(s) actually maps to it.

- **MATCH** → note the resolved skill in the report (this is the skill students will get credit on).
- **MISS** → the skill tells you which: a **curriculum gap** (→ `/curriculum curriculum-author` to add the skill), a **thin description** (→ tighten the catalog `description` and re-run), or a **scoping/data issue** (→ grade not published). Surface it — a primitive with no curriculum home will mis-attribute or abstain in production. Do **not** silently ship a homeless primitive.

This is report-only; it won't edit curriculum or catalog. See `.claude/skills/curriculum/capabilities/curriculum-fit.md`.

---

## Phase 8: Birth Certificate (Main Agent — REQUIRED, the last act of every run)

End every `/primitive` run by printing the **birth certificate**: the record of what was born and the ordered queue of layers still to apply. This is what keeps the layered framework from becoming a forgetting machine — the follow-up skills are only as reliable as this handoff. Ladder definitions and code-detection signals: [PRIMITIVE_LIFECYCLE.md](../../../my-tutoring-app/src/components/lumina/docs/PRIMITIVE_LIFECYCLE.md).

Print it in the report AND save a copy to `my-tutoring-app/qa/eval-reports/<id>-birth.md` so a later session can pick up the queue cold.

```markdown
# Birth Certificate — <id> (<YYYY-MM-DD>)

**Lifecycle layer: L0 (born)** — pedagogically sound, measurable, single core mode, bound to the teaching workspace.

- Core task identity: `<coreType>`
- Generator fork: <C code-only | A pool service | B orchestrator>
- Learner notes channel (Phase 4 rule 11): <scope section | themed focus line | intent tail | picker | none: why>. Runtime check when the target student has notes in the objective's unit: `node scripts/attempt-notes-replay.mjs replay` (named item in more noted draws than baseline draws, no notes field in the output); in real lessons, `qa/fit-gate/learner-notes-*.jsonl` rows for this id that say `absent`
- Workspace binding: `<x>Workspace.ts` + `<x>.card.ts` + `<x>.boss.ts` on preset <spoken|tap|bespoke: why>; response `<gesture|speech>`; misses <…>; card printed by `boss-card.mjs`; `/review-live-wiring`: <all PASS | changes>; W1 checks <workspaceContract / <Name>.workspace.test / journey sweep / tutor replay: pass|fail>
- Answer-leak audit: <what was walked, what got gated>
- Design gate (Phase 2): <five one-liners — manipulation / simulation / production / timer / layout-leak — each "pass: <how>" or "exception: <justification shown to user>">
- Curriculum home: <MATCH <skill-id> | MISS — <gap/description/scoping> + action taken>
- Pip surface (Phase 2d): <family>; points at <…>; never at <…>; surface test <pass> (display-only: N/A)

## Follow-up queue (run in order — each skill is the single source of truth for its layer)

| # | Skill | Layer | Input from this birth |
|---|-------|-------|----------------------|
| 1 | `/add-eval-modes` | L1 eval-dense | Ladder candidates: <types the design/PRD implied beyond `<coreType>`, or "design from scratch"> |
| 2 | `/add-support-tiers` | L3 levered | Why learners fail each mode, as seen in this birth's QA: <...>; help/simplify lever candidates: <...> |
| 3 | `/primitive add-sound` | L5 polished | 2-4 candidate sound points: <manipulation handlers, check-answer moments> |
| 4 | `/primitive add-voice-control` | L5 polished | <only if a spoken-production primitive; else omit this row. Doctrine + push-to-talk reference: `docs/SPOKEN_INTERACTION_DOCTRINE.md`> |
| ✓ | `/eval-test <id>` | QA loop | Run after EVERY layer lands (`/eval-test eval-fix` for findings) — a layer only counts when eval-test passes at that layer |
```

Rules:
- **Every row gets real input, not placeholders.** The birth session is when the design is freshest — ladder candidates and withdrawal-scaffold observations written now save the follow-up session its discovery phase.
- L1 is ordered first because it changes what students experience most (routing). The tutor is already bound at birth, so there is no L2 row; L3 levers plug into that binding.
- `/eval-test` is the cross-cutting QA loop, not a rung: birth already ran it once (Phase 6); every follow-up skill re-runs it at its layer (per-mode after L1, tier sweep after L3).
- A display-only primitive's certificate marks rows 1, 2 and 4 N/A and notes why.

---

## Domain Directory Reference

| Domain | Component Dir | Generator Dir | Catalog | Generator Registry | Tester |
|--------|--------------|---------------|---------|-------------------|--------|
| astronomy | `primitives/visual-primitives/astronomy/` | `service/astronomy/` | `catalog/astronomy.ts` | `generators/astronomyGenerators.ts` | `components/AstronomyPrimitivesTester.tsx` |
| biology | `primitives/visual-primitives/biology/` | `service/biology/` | `catalog/biology.ts` | `generators/biologyGenerators.ts` | `components/BiologyPrimitivesTester.tsx` |
| chemistry | `primitives/visual-primitives/chemistry/` | `service/chemistry/` | `catalog/chemistry.ts` | `generators/chemistryGenerators.ts` | `components/ChemistryPrimitivesTester.tsx` |
| core | `primitives/visual-primitives/core/` | `service/core/` | `catalog/core.ts` | `generators/coreGenerators.ts` | N/A |
| direct-instruction | `primitives/visual-primitives/direct-instruction/` | `service/direct-instruction/` | `catalog/di.ts` | `generators/diGenerators.ts` | `components/DirectInstructionPrimitivesTester.tsx` |
| engineering | `primitives/visual-primitives/engineering/` | `service/engineering/` | `catalog/engineering.ts` | `generators/engineeringGenerators.ts` | `components/EngineeringPrimitivesTester.tsx` |
| history | `primitives/visual-primitives/history/` | `service/history/` | `catalog/history.ts` | `generators/historyGenerators.ts` | `components/HistoryPrimitivesTester.tsx` |
| literacy | `primitives/visual-primitives/literacy/` | `service/literacy/` | `catalog/literacy.ts` | `generators/literacyGenerators.ts` | `components/LanguageArtsPrimitivesTester.tsx` |
| math | `primitives/visual-primitives/math/` | `service/math/` | `catalog/math.ts` | `generators/mathGenerators.ts` | `components/MathPrimitivesTester.tsx` |
| physics | `primitives/visual-primitives/physics/` | `service/physics/` | `catalog/physics.ts` | `generators/physicsGenerators.ts` | `components/PhysicsPrimitivesTester.tsx` |

Other domains: list `primitives/visual-primitives/`, `service/manifest/catalog/` and `service/registry/generators/` and match the nearest existing one.

## Index Files to Update

When adding a **new domain** (not new primitive in existing domain), also update:
- `lumina/service/registry/generators/index.ts` — import new generator registry
- `lumina/service/manifest/catalog/index.ts` — import and spread new catalog array

## Key Rules

1. **Single source of truth**: Data interface defined and exported ONLY in the component file. Generator imports it.
2. **Pass `onEvaluationSubmit` in the tester**: `usePrimitiveEvaluation` guards against double submission via `submittedRef`. Omitting the prop silently suppresses ALL metrics submission from the tester.
3. **Multi-instance is the default**: Every new evaluable primitive ships with `challenges: <Name>Challenge[]` and `useChallengeProgress`. Singular `<Name>Data` shapes are Bucket A by definition — don't create new ones. See [PRD §4](../../../my-tutoring-app/src/components/lumina/docs/PRD_WITHIN_MODE_INSTANCE_DENSITY.md#4-canonical-multi-instance-schema-pattern).
4. **Compose ALL chrome from the Lumina UI kit (`lumina/ui`)** — read the barrel `lumina/ui/index.ts` for the live list. Containers/controls (`LuminaCard`/`LuminaButton`/`LuminaBadge`/`LuminaPanel`/`LuminaTable`/`LuminaAccordion`), the multi-phase scaffold (`LuminaModeTabs`/`LuminaChallengeCounter`/`LuminaPrompt`/`LuminaStepper`/`LuminaInlineStat`), and the eval loop (`LuminaAnswerChoice`/`LuminaFeedbackCard`/`LuminaActionButton`/`LuminaHintDisclosure`/`LuminaScoreRing`) all come from the kit — never re-derive glass strings, hand-roll a +/- stepper or answer FSM, or build a local TIER_CONFIG. Only genuinely uncovered shadcn parts (Tabs, Switch, Select) drop to `@/components/ui/*` themed via tokens. The kit is the frame, not the bespoke interaction surface.
5. **Write complete component files**: Use Write tool, not incremental edits, to prevent broken JSX.
6. **Required Fields Manifest**: Always create one in Phase 2c (includes the Fork C / A / B decision) and pass it to Phases 4 and 6.
7. **Generator rejects, never silently falls back**: Missing visual data = reject challenge + log. Never `?? defaultValue` for fields the component renders.
8. **Fork C first, then A vs B.** If code can author every item, answer and label, write a code-only generator (Fork C). Otherwise the A/B decision is value-only vs content-bearing, NOT challenge-type count. Value-only data (numbers, coordinates, matrix values) → pool service even with N challenge types. Content-bearing data (word problems, scenarios) → orchestrator. See [PRD §5 rule 1](../../../my-tutoring-app/src/components/lumina/docs/PRD_WITHIN_MODE_INSTANCE_DENSITY.md#5-the-playbook-refactor-rules).
9. **Mode-specific answer-leak audit before declaring done**: walk every label, tooltip, panel, stats display in the rendered UI — would it disclose the current mode's correct answer? Fix by gating visibility on `currentChallenge.challengeType`. See [PRD §5 rule 7](../../../my-tutoring-app/src/components/lumina/docs/PRD_WITHIN_MODE_INSTANCE_DENSITY.md#5-the-playbook-refactor-rules).
10. **No hardcoded mock fixtures in the tester** — they mask all generator changes. Always spread the generator's `data` via `...(data as Parameters<...>[0]['data'])`. See [SHIPPED_LOG §6k #4](../../../my-tutoring-app/src/components/lumina/docs/SHIPPED_LOG.md).
11. **Birth ends with a birth certificate** (Phase 8). One core task identity at birth; the eval-mode ladder, support tiers, sound and voice are layered by the add- skills in the printed queue order. Never inline another skill's template here — one source of truth per layer, or the copies drift.
12. **Born with a Pip surface** (Phase 2d) — on a boss Pip is framework (`<PipDock />` + `<PipWorkspace>`); targeting is decided with the answer-leak audit, and `/primitive add-pip-surface` is followed only when the whole-region point is wrong.
13. **Learner notes have a channel** (Phase 4 rule 11) — scope section, themed focus line, intent tail or picker; none is a reported gap.

## PRD Reference

This skill's design contract is defined by:
- **[PRD_WITHIN_MODE_INSTANCE_DENSITY.md](../../../my-tutoring-app/src/components/lumina/docs/PRD_WITHIN_MODE_INSTANCE_DENSITY.md)** — canonical multi-instance schema (§4), refactor playbook rules (§5), current backlog (§6). READ THIS BEFORE building any new primitive — the patterns this skill enforces are documented there.
- **[SHIPPED_LOG.md](../../../my-tutoring-app/src/components/lumina/docs/SHIPPED_LOG.md)** — per-primitive post-mortems for 16 shipped primitives. Useful as worked examples when you hit an unusual case.

Domain-specific PRDs:
- `lumina/docs/space-primitives-prd.md` — Astronomy/space primitives
- `lumina/docs/lumina_difficulty_calibration_prd.md` — IRT calibration PRD (section 5.3 prior difficulty table for beta values)
- `lumina/docs/ADDING_EVAL_MODES.md` — Full eval modes implementation guide
