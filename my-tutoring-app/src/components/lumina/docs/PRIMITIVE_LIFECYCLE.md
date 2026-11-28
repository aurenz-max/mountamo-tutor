# Primitive Lifecycle — the Layered Build Ladder

Every Lumina primitive is built in **layers**, not in one pass. `/primitive` births a primitive at **L0** — pedagogically sound, measurable, single core mode — and each add- skill raises it one layer. Each skill is the **single source of truth** for its layer: no skill inlines another's templates (copies drift), and no layer is "half-done" inside another skill's run.

**Why layered:** one-pass builds ask a single session to get five design disciplines right simultaneously (interaction, generator schema, eval-mode ladder, tutoring copy, difficulty axes) — and quality dies in the contention. The cut line is **retrofit cost**: decisions that are expensive to retrofit (multi-instance schema, challenge-type field, Fork A/B, answer-leak gating, kit chrome, `onEvaluationSubmit`) are locked at birth; everything else layers on cheaply afterward.

## The ladder

| Layer | Name | Built by | What it adds | Before it runs (accepted degradation) | Detection signal in code |
|-------|------|----------|--------------|----------------------------------------|--------------------------|
| **L0** | Born | `/primitive` | Component (kit chrome, multi-instance, answer-leak audited) bound to the teaching workspace (`<x>Workspace.ts` task + scene facts + code check, `useWorkspaceProgressFor`, `withWorkspaceOnly`), generator (one core task identity, Fork A/B), catalog entry with its ONE core `evalModes` entry + `teachingWorkspace`, the adapter in `activityContract.ts`, registry, tester, metrics. No `tutoring:` block and no bracket-tag `sendText` (born 2026-10-05 onward) | — (below L0 the primitive doesn't exist) | `id` present in `catalog/<domain>.ts` + `primitiveRegistry.tsx` + a registered generator; catalog `teachingWorkspace` + `workspaceAdapter('<id>', …)` |
| **L1** | Eval-dense | `/add-eval-modes` | Task-identity ladder beyond the core mode birth declared: catalog `evalModes[]` + β priors, backend `problem_type_registry.py`, `resolveEvalModes` + schema constraining, Fork A mixed path (SP-21) | Unpinned generic routing; IRT can't ladder difficulty across modes | catalog entry has `evalModes[]`; generator calls `resolveEvalModes` |
| **L2** | — | retired for new primitives 2026-10-05 | The tutor is bound at birth (L0), so there is no generic-tutor rung to raise. `/primitive add-tutoring-scaffold` remains only for the legacy entries that still run on a catalog `tutoring:` block (no `teachingWorkspace`); a block on a workspace-only family reaches no tutor and is deleted (`add-tutoring-scaffold/references/workspace-migration.md`) | — | legacy: catalog entry has `tutoring:` and no `teachingWorkspace` |
| **L3** | Levered | `/add-support-tiers` | In-item levers designed from why learners fail each mode: **help** (the representation shows or does more) and **simplify** (the same task one step simpler, built by code). The tutor or JEV pulls them on the current item; `config.difficulty` only sets where they start. Design + invariants: `SUPPORT_LEVERS_BRIEF.md` | The tutor's only in-item move is `begin_help`; tiers toggle text at generation time | the bound component publishes `workspace.current.levers` and `pullLever` (reference: `NumberLine.tsx` + `numberLineLevers.ts`), so the tutor is offered `pull_lever`; generator has `normalizeSupportTier` |
| **L4** | — | retired 2026-09-27 | Structural difficulty is a subset of support: its shape changes are L3 simplify levers (user ruling) | — | a legacy `resolveProblemShape` is a starting position, not a separate layer |
| **L5** | Polished | `/primitive add-sound` (+ voice: `/add-live-tutor-tools` — the shared tutor/JEV teaching workspace, the STRONG form; it owns migrating the legacy `/primitive add-di-loop` runner packs and edits them in place — or `/primitive add-voice-control` as the interim non-DI rung; doctrine: `TEACHING_WORKSPACE.md`, `SPOKEN_INTERACTION_DOCTRINE.md` for task rules) | 2-4 tactile interaction sounds; the Live tutor teaches from the visible workspace, the shared observer judges the completed exchange and the runtime commits the outcome (workspace), or the spoken clip-judge ladder (interim) | Interactions are silent; advance rides a timer or a button instead of a judged outcome | component calls `SoundManager.*`; workspace: `useTeachingWorkspace` binding + adapter `bindsTeachingWorkspace` (`/add-live-tutor-tools`); legacy, being migrated: a `<primitive>Script.ts` pack over `useJudgedScriptRunner`; interim: `useVoiceAnswer` / `useVoiceChoice` wiring (`/primitive add-voice-control`) |

**Hard ordering rules:** L1 before L3 (levers act within a *pinned mode*; without a ladder there's nothing to pin). L3's runtime levers need the teaching-workspace binding, which a primitive born since 2026-10-05 has from L0; an older one gets it from `/add-live-tutor-tools`.

## The QA loop — `/eval-test` closes every layer

**A layer only counts when `/eval-test` passes at that layer.** It is the cross-cutting verification loop, not a rung:

- **After L0:** `/eval-test <id>` — single core mode, G1/G2/G4/G5 sync rules (G3 is N/A until L1).
- **After L1:** `/eval-test <id> <mode>` for every mode (+ the Auto/mixed path for Fork A pool-service generators — the SP-21 blind spot per-mode testing can't see).
- **After L3/L4:** the tier sweep — `…&difficulty=easy|medium|hard` per mode; confirm tiers actually differ (L3) and the shape hardens while magnitude holds (L4).
- **Findings** route through `/eval-test eval-fix` (structured fix workflow) — not ad-hoc patches.
- Reports land in `my-tutoring-app/qa/eval-reports/<id>-<date>.md`; intent honoring is `/eval-test topic-fidelity`'s job.

## The birth certificate

`/primitive` ends every run by printing a **birth certificate** and saving it to `my-tutoring-app/qa/eval-reports/<id>-birth.md`: the L0 record (core task identity, fork, workspace binding, answer-leak audit, curriculum home) plus the **follow-up queue** — one row per remaining layer, each pre-filled with real input from the birth session (ladder candidates for L1, withdrawal-scaffold observations for L3). A later session picks up the queue cold from that file. The layering framework is only as reliable as this handoff.

## Reading a primitive's layer

Don't keep a ledger — **derive the layer from the code** using the detection-signal column above (`/primitive lumina-portfolio health` does this per domain). A stale ledger is the pre-baked-mapping mistake in new clothes; the catalog, generator, and component are the truth.
