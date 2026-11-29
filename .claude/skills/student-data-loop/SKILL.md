---
name: student-data-loop
description: >-
  Reference map of the backend core loop — submission to attempts/reviews, IRT
  ability and mastery, daily rollups and profile, then the next problem's
  planning context. Use before touching any student attempts, competencies,
  ability, mastery lifecycle, rollups, or profile data, or before wiring a new
  analytics surface. Not a builder — it says where to build, not what.
---

# Student Data Loop — How a Submission Becomes the Profile That Picks the Next Problem

The canonical map of Lumina's backend core loop: problem submission → L0 events
(attempts + reviews) → L1 skill state (IRT ability + mastery lifecycle) → L2
read model (daily rollups + profile summary) → one canonical profile serve →
the planning/generation context that shapes the next problem. Read this before
touching ANY of: `students/{id}/attempts|reviews|competencies|ability|
mastery_lifecycle|daily_rollups|profile`, the analytics endpoints, or the
submission fan-out. Outcome: you extend the loop without forking a writer,
breaking a rebuild contract, or reintroducing a retired inconsistency.

**Visual companion:** the interactive data-loop artifact walks the same pipeline
with real doc schemas and per-layer color coding —
https://claude.ai/code/artifact/2b6b4dbf-b8e0-496a-90f5-58bb8fadd754
(cyan = L0 events, violet = IRT, green = gates, amber = L2, rose = retiring).

## When to Use This Skill

- Adding/changing anything that writes attempts, reviews, competencies, ability,
  lifecycle, rollups, or the profile doc
- Adding a student-facing analytics endpoint or metric
- Debugging "missing" attempts/lessons/mastery in any dashboard
- Wiring a new UI surface to student progress data

## The Architecture in One Paragraph

Three layers, strictly ordered. **L0 events** are append-only ground truth
(attempts + reviews) and are never aggregated at read time except for history
views. **L1 skill state** is the pedagogical interpretation: IRT θ per skill
(`ability`) and the 4-gate mastery lifecycle per subskill (`mastery_lifecycle`).
**L2 read model** is presentation-ready counters (`daily_rollups` per day,
`profile/summary` lifetime) maintained incrementally on every attempt write and
**rebuildable from L0 by replay** — that replay property is the contract that
makes L2 trustworthy. The profile endpoint composes all three plus Cosmos
engagement (XP/level/streak) into one call, and the same L1 state feeds IRT
item selection for the next problem. The loop is closed.

## The Loop, Stage by Stage

### 1. Submission → shared attempt_id
`backend/app/services/submission_service.py` — each handler (Lumina primitive,
standard, drawing fallback) generates ONE `attempt_id = str(uuid.uuid4())` and
passes it to BOTH the attempt save (via CompetencyService) and the review save.
Attempt ↔ review join is by `attempt_id`; the ±30s timestamp-window join in
`evaluations.py` exists only as a fallback for pre-2026-07 legacy rows. Never
generate a second id or drop the parameter.

### 2. L0 write + fan-out
`CompetencyService.update_competency_from_problem`
(`backend/app/services/competency.py`) is the fan-out hub:
- attempt → Cosmos + `FirestoreService.save_attempt` (which ALSO increments L2,
  see stage 4)
- competency → `FirestoreService.apply_competency_eval` (see invariants)
- IRT → `CalibrationEngine.process_submission` (θ per student-skill, β per
  item; runs BEFORE lifecycle so gates see fresh θ)
- gates → `MasteryLifecycleEngine.process_eval_result` (4-gate model; gate
  thresholds are P(correct) checks, not θ cutoffs; `lesson_eval_count`
  increments here when `source == "lesson"` and passed)

Review → `FirestoreService.save_problem_review` from submission_service.

### 2b. Pulse answers (user ruling R2, 2026-10-12)
`PulseEngine.process_result` runs its own prefetch-batched fan-out (IRT,
lifecycle, `apply_competency_eval`, learner state) and then `_write_l0`: one
attempt via `save_attempt` (`source='pulse'`, so rollups and the profile count
it) and one review (problem shown, student work, metrics), both under
`attempt_id = "{session_id}:{item_id}"`, the learner event's id. The frontend
(`PulseActivityRenderer`) sends `student_work` / `metrics` / `problem_content`
and runs the lesson path's misconception + learning-observation capture after
the submit.

### 2c. First-try (user ruling R3, 2026-10-12)
Attempts carry `first_try: [bool]` (per challenge, from
`first_try_from_response`), plus `evidence_parts` and `lesson_grade`.
`CalibrationEngine.process_submission(first_try=)` sets θ/β from the first-try
fraction (one part per challenge); the final score still drives lifecycle gate
evidence. Retry-until-correct primitives finish at 10, so never read θ input
from the final score when first-try exists.

### 3. L1 skill state
- `ability` — θ per (student, skill). Writers resolve curriculum lineage before
  writing (`upsert_student_ability`), so renames can't fork the doc.
- `mastery_lifecycle` — per-subskill `current_gate` (0–4) + `retention_state`
  (not_started / active / mastered). This chain (ability → lifecycle) is CANON.
- `learner_state/{SUBJECT}` (+ `grids/`, `learner_events/`) — the two-layer
  learner model, the one selection brain (§7). Written by
  `LearnerStateService.observe` from both submission paths; rebuilt from L0
  attempts by `backfill_learner_state.py` (overwrites; dry-run default).
- `competencies` — legacy parallel scoring (blended classical average). Slated
  for retirement once `get_student_proficiency_map` (learning-path unlocks)
  migrates off it. Until then it has exactly ONE per-eval writer (invariants).

### 4. L2 read model (the 2026-07-02 slice)
`FirestoreService.apply_attempt_rollup` (`backend/app/db/firestore_service.py`)
runs best-effort inside `save_attempt` — every attempt writer (practice, pulse,
drawing) feeds it automatically:
- `students/{sid}/daily_rollups/{YYYY-MM-DD}` — attempts, sum_score, subskills
  (ArrayUnion), per-subject map. Firestore `Increment` sentinels + merge=True,
  so concurrent submissions compose without read-modify-write.
- `students/{sid}/profile/summary` — lifetime totals, per-subject totals,
  last-activity pointers.
- Subject map keys come from `FirestoreService.rollup_subject_key` (uppercase,
  separators→`_`, strip `_G\d+` — mirrors `_norm_subject`); original spelling
  is preserved in each entry's `name`.

### 4b. Component mastery (2026-11-10)
Per-student tallies one level below the subskill (a letter-sound pair; later a
single math fact). `app/services/component_mastery.py` cleans the rows a
submission carries as `primitive_response.component_evidence`
(`[{kind, id, attempts, correct}]`); they are stored on the attempt and
`save_attempt` increments `students/{sid}/component_mastery/{kind}` (same
best-effort contract as rollups; rebuild with
`scripts/backfill_component_mastery.py`). Served by
`GET /api/analytics/student/{id}/components?kind=`, shown by
`ComponentMasteryGrid` in My Progress. The backend names no kind and no
primitive: the frontend registry (`lumina/service/componentMastery/registry.ts`,
held by `registry.guard.test.ts`) owns the kinds and maps a session's work onto
ids. The tallies are a read model: they never select a lesson, set a gate or
feed calibration (user ruling 2026-11-10). Pulse answers carry none yet.

**Rebuild contract:** `backend/scripts/backfill_daily_rollups.py` recomputes
everything from L0 and OVERWRITES (dry-run default; `--student N` / `--all` /
`--apply`). Any suspected drift → rerun backfill; never hand-edit rollups.

### 5. Serve
- `GET /api/analytics/student/{id}/profile`
  (`backend/app/api/endpoints/analytics.py`) — THE canonical one-call profile:
  `engagement` (stored Cosmos XP/level/streak/badges via user_profiles_service;
  null when viewing another student — Cosmos is keyed by caller firebase_uid) +
  `totals` (profile/summary) + `recent` (rollups) + `skill_state` (lifecycle
  gate/state counts). Service method:
  `FirestoreAnalyticsService.get_student_profile`.
- `get_engagement_metrics` / `get_score_trends`
  (`backend/app/services/firestore_analytics.py`) — read rollups (≤365 tiny
  docs); the old attempt/review scans survive only as `_engagement_from_attempts`
  / `_score_trends_from_reviews`, used solely when a student has ZERO rollup
  docs in the window (i.e. backfill never ran for them).
- Analytics endpoints take an explicit `grade` param — unit/skill/subskill IDs
  repeat across grades and bare-subject resolution picks grade "1". Frontends
  that know the grade must pass it.

### 6. UI
`my-tutoring-app/src/lib/studentAnalyticsAPI.ts` → `getStudentProfile` +
`StudentProfileResponse`. Consumed by
`my-tutoring-app/src/components/lumina/components/StudentProfileSummary.tsx`
(the "Snapshot" card at the top of `MyProgressPanel`) — level/XP/streak chips,
four stat tiles, per-subject mastery bars. It fails quietly (renders null) so
the rest of the profile view never blocks on it.

### 7. Closing the loop — the Lesson Entry Contract
**ONE selection brain (user ruling 2026-10-12): the two-layer learner model.**
`LearnerStateService.select` (`app/services/learner_model/service.py`) picks
every Pulse item (`PulseEngine.assemble_session`) and every session target
(`select_session_targets` wraps it, so the daily planner, Recommended Lesson
and the forecast head follow). Teach picks = P(right) x teaching value over the
Jev learner graph (`learner_graphs/{SUBJECT}`); confirm picks = model
P(mastered) >= 0.8 while the lifecycle gate is < 4 (alternating never-practised
"discovery" with practised). Lifecycle-mastered subskills and gate-4 stability
are the lifecycle's retest schedule. Picks carry `target_beta`, never a
primitive. RETIRED: Fisher x sigma^2 utility over the published curriculum
graph, cold-start DAG probes, leapfrog, the KG-P(correct) session selector.
The planner's unlocked scan survives only for subjects with no learner graph
(`no_learner_graph: True`). State: `students/{id}/learner_state/{SUBJECT}`
(+ `grids/`, `learner_events/`), written by `observe` from CompetencyService and
PulseEngine. Rebuild: `scripts/backfill_learner_state.py` replays L0 attempts
(lesson + Pulse) through the same `observe`; loop assertion
`learner_state_replay_parity` holds incremental == replay. Teach picks need
P(ready) >= `READY_MIN` (0.4, the card's ready list uses the same number).

The same L1 state the profile displays is what selects the next problem: the
learner model selects (above), lifecycle P(correct) gate checks record mastery
(pure IRT — no hand-tuned urgency formulas), and the generation-context endpoint
(`POST /api/student-profile/generation-context`) folds ability + lifecycle
into the STUDENT PROFILE block Gemini sees when generating content. A
submission literally changes what the student sees next.

How lessons get launched is governed by three rules (the Lesson Entry
Contract). Past violations of these rules are what produced the orphaned
recommendation surfaces in the Deprecation Ledger below.

1. **One launch verb.** Every Lumina lesson starts via
   `useExhibitSession.generate`
   (`my-tutoring-app/src/components/lumina/hooks/useExhibitSession.ts`),
   wrapped by `startGenerate` in `App.tsx`. It is the ONLY caller of
   `generateExhibitManifestWithObjectivesStreaming`.
2. **One scope shape.** The canonical scope is `preBuiltObjectives[]`
   (2–5 objectives, each with `subskillId`/`skillId`/`verb`);
   `curriculumContext` (one subskill) and bare `topic` are degenerate forms.
   Objectives carrying subskill ids let generation-context skip embedding
   retrieval and produce an accurate STUDENT PROFILE block.
3. **One composer, N fill modes.** The Lesson Builder tray
   (`lumina/components/LessonGroupBuilder/`, state in `IdleScreen.tsx`) is
   where multi-objective lessons are assembled/edited. New "what should the
   student do next" intelligence ships ONLY as a fill mode for the tray — a
   producer of `preBuiltObjectives` — NEVER as a new launch surface, page, or
   endpoint-with-no-consumer. Current fill modes: hand-picked (curriculum
   browser `selectionMode`) and the daily plan (`DailyLessonPlan` →
   `handleBlockStart`, backed by `PlanningService`). Third (shipped
   2026-07-03; since 2026-10-12 its body is `LearnerStateService.select`,
   the history below is the old KG-P(correct) version): the IRT session-scope selector — "Recommended Lesson" in
   `IdleScreen.tsx` next to Build Lesson. Chain:
   `FirestoreAnalyticsService.select_session_targets` (picks learn/confirm
   targets from per-subskill P(correct) at hardest-assigned-mode β vs
   `GATE_P_THRESHOLDS`; confirm→apply, learn→identify/explain; per-pick
   `reason`; titles enriched via `_build_curriculum_hierarchy`) →
   `GET /api/analytics/student/{id}/session-targets?subject&grade&count`
   (analytics.py, /profile auth+cache pattern) →
   `analyticsApi.getSessionTargets` → fills the SAME `selectedSubskills`
   tray state (bloomPhase = selector verb, reason on chip tooltip), then the
   normal Launch Lesson path. Subject/grade come from the browsed
   CurriculumBrowser pill (`onActiveSubjectChange`); button gated on
   StudentContext `ready && !isAnonymous`. Probe:
   `scripts/probe_session_targets.py --student N --subject S [--grade G]`
   (set PYTHONIOENCODING=utf-8 on Windows). The KG graph carries BOTH skill
   and subskill nodes — selectors must filter `entity_type == "subskill"`.
   CONVERGED 2026-07-03: `PlanningService.get_daily_session_plan` Step 1b now
   uses the same selector for new-skill picks (analytics_service injected via
   dependencies — defined AFTER get_firestore_analytics_service, Depends()
   binds at definition time). Selector verbs ride candidates as
   `selection_verb` and win over keyword Bloom classification in
   `LessonGroupService._build_block`. Legacy unlocked-scan remains the
   fallback (subjects without published curriculum graphs, e.g.
   ENGINEERING_G*, or selector errors). Mastery-retest scheduling is
   deliberately NOT the selector's job — spaced retention stays lifecycle's.
   ONE selection brain everywhere. Same slice: `_build_curriculum_lookup`
   made grade-aware (merges ALL published grade docs per subject — bare
   fetch missed K ids and authoring-pipeline `LANGUAGE_ARTS-U…` ids, which
   are REAL published subskills, rendering blocks as "General" with raw-id
   names), and the session plan now drops candidates with no curriculum
   home (true orphans: old sentinel/free-form lifecycle docs — retire with
   `scripts/cleanup_synthetic_lifecycle.py`, dry-run default).

Division of labor: the selector/fill mode personalizes WHAT (which subskills,
which verbs); generation-context personalizes HOW (difficulty framing, persona
voice). Note the two compute P(correct) differently today: generation-context
uses median item β, the KG uses hardest-assigned-mode β (what gates check).
Selection should use the KG number.

The loop's close-out is visible to the student (shipped 2026-07-03):
`POST /api/analytics/student/{id}/session-progress` →
`FirestoreAnalyticsService.get_subskill_progress_delta` computes before/after
P(correct) + gate per exercised subskill — "before" derived SERVER-SIDE from
timestamped `theta_history` (ability doc) and `gate_history` (lifecycle doc),
no client snapshotting, at the same per-row reference β (KG hardest-mode,
median fallback). `LessonSummary.tsx` renders it as "Your progress"
(before→after %, gate advancement / Mastered badges) plus "Up next" — a fresh
`getSessionTargets` call — so every review screen ends by pointing at the
next lesson. Targets come from `demonstratedSkillLog` (subskillId+skillId);
`since` = earliest submission `startedAt` − 60s. Gotchas fixed along the way
(2026-07-03, found by the close-out coming up empty on a live lesson):
- KG in-process cache key now includes `grade` (cross-grade stale reads).
- **Per-objective attribution**: multi-subskill lessons submitted EVERY
  attempt under the FIRST objective's subskill (lesson-level
  `curriculumSubskillId` fallback) — poisons θ/gates. Fixed in
  `usePrimitiveEvaluation`: a component belonging to exactly ONE manifest
  objective attributes to that objective's `subskillId`/`skillId` (carried on
  `ObjectiveData` from preBuiltObjectives); cross-objective components
  (final knowledge-check) keep the lesson-level fallback.
- **Attribution made structural** (same day): the objective→subskill
  resolution generation-context computes is now PERSISTED — `useExhibitSession`
  stamps resolved `subskillId`/`skillId` onto the lesson objectives for ALL
  launch paths (free-form included), `flattenManifestToLayout` stamps them
  into every component's config + a `lessonObjectives` list onto the final
  assessment, and the KC orchestrator tags each planned problem with the
  `objectiveId` it assesses (validated against provided ids) so each KC
  problem's evaluation attributes to ITS objective's subskill. Inner problem
  primitives already passed `data.subskillId/skillId/objectiveId` to
  `usePrimitiveEvaluation` — the ids just were never stamped upstream.
- `CurriculumService.get_subskill_metadata(id, subject)` returned None for
  any id outside the bare-subject-resolved grade doc → blank
  `skill_description` on reviews → `extractDemonstratedSkill` abstains →
  empty `demonstratedSkillLog` → no skill cards, no close-out. Fixed: direct
  lookup now falls through to an all-subjects scan that passes each published
  entry's GRADE (the old scan fetched by subject_id alone = same doc 6×).

## Grade of Record — students/{id}.grade_level (added 2026-07-04)

A student's grade lives in TWO places, and confusing them serves the wrong
curriculum:

- **Cosmos user profile `grade_level`** — the user-facing value, keyed by the
  CALLER's firebase_uid. Frontend reads it (`userProfile?.grade_level`);
  backend services **cannot reach it from a bare student_id**.
- **Firestore `students/{id}.grade_level`** — the planning-side grade of
  record, added 2026-07-04. Surfaced via `get_student_planning_fields`;
  written through automatically when `PUT /user-profiles/profile` updates
  grade_level (best-effort, in `user_profiles.py`); settable directly with
  `scripts/set_student_grade.py --student N --grade K` for pre-existing or
  test students.

**Why it matters:** curriculum is published once per grade under the same
subject id. A bare-subject graph fetch falls into `_resolve_grade_for_subject`'s
first-doc-wins scan, and grade docs stream lexicographically — `'1'` beats
`'Kindergarten'` — so a gradeless student is silently served the **Grade 1**
curriculum in the daily plan, the IRT selector, the KG progress view, and the
forecast. (Found when a K student's forecast showed grade-1 Math; the scan now
logs a warning when it fires.)

**Rule:** any server-side flow that touches curriculum graphs for a student
reads `grade_level` from planning fields once and passes `grade=` down —
`get_knowledge_graph_progress`, `select_session_targets`, and
`get_student_graph` all accept it (the fetch appends the grade suffix so
resolution uses O(1) hints instead of the scan). As of 2026-07-04 the daily
session plan (allocator + Step 1b), ForecastService, and the analytics
endpoints (explicit `grade` query param) are threaded; the scan survives only
as a warned fallback for genuinely gradeless students.

Note: `get_student_planning_fields` also surfaces `daily_budget_minutes` only
when actually set on the doc (a present-but-None key would shadow callers'
defaults) — same pattern applies to future planning fields.

## Deprecation Ledger — do not resurrect

Every entry here was a "use student data to pick what's next" attempt that
shipped as a parallel surface instead of a `preBuiltObjectives` producer.
Before building ANY next-activity/recommendation feature, read this list.

**Removed 2026-07-03** (deleted in the lesson-entry-contract slice):
- `components/dashboard/EnhancedLearningDashboard.tsx`,
  `DailyBriefingComponent.tsx`, `EnhancedActivityCard.tsx` — dead dashboard
  generation, imported nowhere.
- `lib/use-student-analytics.tsx` + `lib/hooks/useStudentAnalytics.ts` —
  orphaned hooks, imported nowhere.
- `studentAnalyticsAPI.getRecommendations` — client for the BigQuery
  recommendations endpoint; its only caller was the orphaned hook above.
- `GET /api/analytics/student/{id}/ai-recommendations` — endpoint had zero
  consumers (the `/briefing` page uses a WebSocket, not this GET).
- `components/analytics/archive/` (33 tracked components, the pre-Lumina
  analytics dashboard archived 2025-11-14) and `components/dashboard/archive/`
  (untracked, gitignored) — both folders deleted; `.gitignore`'s `archive/`
  rule had hidden them from ripgrep while tsc still compiled them (~300 of the
  old error baseline). Untracked leftovers were backed up to the session
  scratchpad before removal.

**Superseded / legacy-live** (do not extend; retire with their host):
- `AIRecommendationService` (`app/services/ai_recommendations.py`) — still
  imported by `daily_activities.py` (old service, not `planning_service.py`)
  and `parent_portal.py`; dies when those migrate.
- `GET .../recommendations` (BigQuery, `analytics.py`) — consumed only by
  legacy `/gemini` `/tutoring` `/practice` SyllabusSelectors via
  `api.ts getAdvancedRecommendations`; dies with those routes.
- `ProblemRecommender` (`app/services/recommender.py`) — injected only into
  deprecated `POST /problems/generate` (which legacy pages still call).
- `GET .../subject-recommendations` — live only via the legacy `/analytics`
  page (`VelocityMetricsCard`).
- `/briefing` page (WebSocket daily briefing) and `/daily-learning/[subskillId]`
  stub — URL-only, no nav path from Lumina, no Lumina launch.
- Legacy launcher stacks `/gemini` `/tutoring` `/practice` — parallel
  pre-Lumina engines; no path from the Lumina app reaches them. Deletion is
  its own future slice.

## Invariants — Violating Any of These Is a Bug

1. **One attempt_id per submission**, stamped on both attempt and review.
2. **`apply_competency_eval` is the ONLY per-eval competency writer.** It takes
   the RAW item score and blends against the doc's own running `raw_average`
   with credibility `min(1, sqrt(n/15))`. Direct `update_competency` is for
   SEEDING only (e.g. pulse leapfrog seeds). Pulse eval flushes must stay
   SEQUENTIAL (same subskill can repeat in a session; concurrent RMW loses
   increments).
3. **Every attempt write goes through `save_attempt`** — that's what keeps L2
   in sync. Never write rollup/profile docs directly except via the backfill.
4. **Lineage before write, merge on read.** Ability/competency/lifecycle
   writers resolve subskill/skill IDs through lineage; readers
   (`_load_competency_map` / `_load_lifecycle_map`) merge canonical collisions
   (sum attempts, keep higher gate) with NO `canonical != sid` guard.
   Dead-end lineage records (empty `canonical_ids`) are repaired by
   `backend/scripts/repair_case_variant_lineage.py`, not by rewriting student
   docs. Cross-grade case twins that are BOTH published (K `OPS001-01-A` vs G1
   `OPS001-01-a`) are NOT lineage cases — the grade param is the fix.
5. **Cosmos is the single XP/level/streak source** (written event-driven by
   `engagement_service`, level formula `100 * level**1.5` cumulative). Do not
   recompute streaks in new serves — the profile's `recent` block deliberately
   omits streak keys. (Known exception: the older `/engagement-metrics`
   endpoint still derives its own window streak for EngagementPanel.)
6. **Curriculum stays clean:** no primitive mappings in curriculum data, no
   direct `curriculum_published` edits (draft-first), lineage record BEFORE any
   subskill ID change.

## Verifying Changes to the Loop

- Python: `backend/venv/Scripts/python` (the interpreter in CLAUDE.md **Commands**) for
  py_compile / `import app.main` / pytest. Compare failures against the run before
  your change, not a remembered count.
- Live probe without HTTP auth:
  `FirestoreAnalyticsService(FirestoreService(), None).get_student_profile(1004)`
  (student 1004 has rich real data: ~2.7k attempts, 7 subjects).
- Rollup integrity: backfill dry-run and compare to `profile/summary`.
- Scripts touching Firestore MUST get their client via
  `FirestoreService().client` — hand-rolled clients hit 403s.
- Frontend: run the tsc line from CLAUDE.md **Commands** and compare against the
  count before your change; `typecheck:lumina` must stay at 0 (`/ship-slices` owns the gate).

## Known Rough Edges (checked 2026-07-02)

- Drawing path double-writes reviews (ReviewService + `_save_review`) — known,
  unfixed.
- `badges[]` is plumbed end-to-end but NOTHING awards badges
  (`engagement_service` hard-codes `badges_earned=[]`) and no UI renders them.
- Recommendation-surface debt is tracked in the Deprecation Ledger above —
  frontend `getRecommendations` and `GET /ai-recommendations` were removed
  2026-07-03; the BigQuery endpoint survives only for legacy routes.
- `competencies` retirement is pending the proficiency-map migration.
- Reviews all carry `source_system='cosmos_migration'` even for new writes —
  mislabeled by the current submit path; don't use that field to filter.
- Lumina UI kit accent palette has `purple`, not `violet`.
