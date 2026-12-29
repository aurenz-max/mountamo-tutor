# CLAUDE.md

## Read first

1. **`DESIGN_PRINCIPLES.md`**: what Lumina is for, the product principles of a tutoring session (S1 to S7), who
   decides what, and how to design a change (D1 to D7). Read it before you design anything a child sees or hears, and
   before you answer feedback from Chris about how a lesson feels.
2. **`PRINCIPLES.md`**: the ledger of Chris's feedback on single activities, canvases and pictures (principles 1 to 12),
   with his words, where each applies, what enforces it and what is still open.
3. This file: how to work in the repository.

## What Lumina is

Lumina is a tutor a young child sits down with. The tutor (the lesson director, speaking through Pip) says what they will
learn, teaches one idea at a time on a picture the child can touch, checks it, and decides what comes next from what the
child just did. Ages 3 to 5 come first: they are Chris's children and the real testers. The platform covers K to 5.

**The session is the product.** Primitives, canvases, the picture library, the boss modes and the records are the parts
the tutor teaches with. Everything else (backend, curriculum service, planning engine) exists to serve the right part
to the right child at the right moment.

**What matters most, in order:**
1. **Pedagogy.** Every part teaches something real. Never reveal answers in placeholder text, labels or default UI
   state; a child must not be able to solve a challenge from the layout or default values. If it is not pedagogically
   sound, it ships nothing.
2. **The session the child has.** The tutor drives; one stage changes in place; every tap is real and shows; Pip teaches
   in short turns and the child acts within two sentences (`DESIGN_PRINCIPLES.md` S1 to S4).
3. **Part quality.** Tight interaction loops, clear feedback, small steps, tasks a child of the target age can do.
4. **Coverage.** The tutor can only choose well when there are enough tutor-ready parts and eval modes to choose from.

**Key architectural principle:** The curriculum defines *what* to teach (skills, standards, prerequisites). The
manifest, or the tutor agent, resolves *how* to teach it at runtime from the live catalog. Content built for one subskill
is wanted: backlogs and audits record which subskills each canvas or plan covers. That link is a QA record and is never
read when a lesson is served.

**Lesson-entry principle:** Every Lumina lesson launches through `useExhibitSession.generate`, scoped by
`preBuiltObjectives`, with a `sessionShape` (`lesson`, `pulse`, `play`, `tutor`). New lesson-selection intelligence
ships as a Lesson Builder fill mode (a producer of `preBuiltObjectives`) or a new `sessionShape`, never as a new launch
surface, page or endpoint without a consumer. Contract + deprecation ledger: `.claude/skills/student-data-loop/SKILL.md`
§7.

## The design rules, one line each

The session (`DESIGN_PRINCIPLES.md`):

- **S1 The tutor drives the lesson.** No scrolling or Next button decides what Pip says; the director plans and moves.
- **S2 Teach like a real teacher.** Hook, I do (teach one idea on the picture), we do (a look-or-tap check), you do
  (the activity's task), close.
- **S3 One stage that changes in place.** One main picture for the whole session; activities grow out of their part.
- **S4 Everything Pip asks for is real.** Tutor-ready contract: frames, exact targets, every tap shows, the activity
  judges and reports.
- **S5 The tutor builds what the moment needs.** One objective, the smallest piece, teach, check, then decide.
- **S6 Built for the real child.** Pre-readers learning the mouse; real things, not toys.
- **S7 What the child does is the record.** Real child, real activity, real curriculum link; the child agent reads it.
- **The tutor runs the session; the app does the wiring.** The app shows, takes taps and answers, judges and reports;
  moving on and changing the board are the tutor's moves. A built piece waits for the tutor and never replaces a task
  the child is in the middle of.
- **Wire behaviour once, in the shared layer.** Praise, moving on, help and judging live in the boss modes, the tutor
  and the director; an activity only describes its content and reports what happened. If changing how praise or moving
  on works means editing more than one place, the design is wrong.
- **Lesson quality is won where the content is made.** Improve the objective, the schema and the generator's handoff
  before adding checks or orchestration around content. Chris's direction (12-29, not yet proven): many more canvases
  built for single assignments, so a lesson is a few general primitives plus specific canvases.
- **Agent decides, code keeps it honest.** Right or wrong is judged in code or by the boss modes, never by the agent
  or Pip. Limits that must always hold live in code, not prompt text; teaching decisions stay with the agent.

Single activities (`PRINCIPLES.md`):

1. **The child acts.** Every picture, film or explanation leads into an act that is the idea.
2. **No needless Check.** When the action finishes the task, the activity judges itself.
3. **Never block a tap.** Answer controls work while the tutor talks or a judge thinks.
4. **Small steps.** One new idea and one new hand skill per canvas.
5. **Fit the real child.** Print only taught words; Bedtime Bear is the day-1 bar.
6. **Judge speech through the boss modes** (tutor + decisions model), never local thresholds or word matching.
7. **One Lumina look**, kind of picture chosen by the teaching goal; never toys for real machines; no emoji where a
   drawing exists. Compare a new canvas with an approved one before showing it.
8. **Use the picture library** wherever a thing is shown; generate only when nothing fits, then keep it.
9. **Records say what happened:** real activity name, real child, real curriculum link.
10. **Pip sounds like Cookie for Bear:** upbeat, short, starts at once.
11. **Teach, check, apply; never narrate:** never read the screen out, narrate transitions or recap.
12. **Something real on the board at once:** a child never waits at a spinner; show our drawing or things to tap and
    teach from it while the activity is made.

How to design a change (`DESIGN_PRINCIPLES.md` D1 to D7): solve the class, not the example; answer the experience, not
the symptom; follow the pedagogy, not the literal words; build on the foundation and never narrow it to fit a new
surface; structure in code, not prompts; ask "pedagogy or garnish?"; prove it the way Chris will see it.

## When Chris gives feedback

1. Fix the example he named.
2. Name the principle it is an instance of. Find it in `DESIGN_PRINCIPLES.md` (session-level) or `PRINCIPLES.md`
   (activity-level), or add one there with his words and the date.
3. List every other place it applies and fix them in the same work, or file each with its executor skill. Saying
   "fixed" about the example alone is not finished.
4. If the rule can be checked by code, add the check to a gate and name it under "Enforced by".
5. If his feedback is about how a session feels, re-read D2 and D3 before you write code: the answer is often a change
   of shape, not a patch.

## Standing rulings

These are Chris's decisions. Keep them unless he changes them.

- **Agents never run Live sessions or tutor replays; Chris does (USER RULING 2026-10-17).** `run_*.py` and
  `tutor_replay.py` are blocked by `.claude/hooks/block-paid-ai.py`; do not work around it, including through Remote
  Control on his PC. Finish the free tiers, then hand him the exact thing to run and the question it answers. Replay is
  not cheap: agents ran ~11K replay samples a day on 10-15/10-16 (~$90/day). Content generation to run Lumina
  (`save_payload.py`, `/eval-test`, `/eval-test oracle-test`, probes) stays allowed.
- **Automated AI spend has a daily cap.** The shared `ai` client is metered (`service/spend/spendMeter.ts`):
  agent-started processes (`LUMINA_AGENT=1`, set in `.claude/settings.json`) and `/api/lumina/eval-test` stop at
  `LUMINA_AGENT_DAILY_USD` (default $5/day, PST). The lesson director and the child agent have their own labels and caps
  (`LUMINA_DIRECTOR_DAILY_USD`, default $2; `LUMINA_CHILD_AGENT_DAILY_USD`, default $1). A `LUMINA_BUDGET` error means
  stop and tell the user; never route around it. `node scripts/ai-spend.mjs` shows today's spend (free). Put the spend in
  any report that called a model.
- **A child's voice, answers or records go only to the accounts the lock allows** (`aiProvider/router.ts`,
  `backend/app/services/ai_provider.py`): never loosen it.
- **Every Chromium launch uses the shared safe flags** (see Commands). Without them Chromium scans the USB devices and
  knocks Chris's speaker off the bus. If he reports his sound dropping, stop browser tests on his PC and move them to the
  cloud.
- **Never narrow the foundation to fit a new surface** (12-28): no dropping catalog entries, eval modes or answer kinds
  (spoken included) for a new session shape. Today's lesson mode stays until Chris retires it.
- **Pip's voice is `marin`** (12-28). The desktop app's own `%APPDATA%\com.lumina.desktop\backend\.env` sets
  `LUMINA_OPENAI_VOICE` and overrides the code default: change both.
- **Models:** Opus 5.5 by default; Opus 5.6 only where drawing, art or animation is the work.

## Building content

- **The tutor session** (`service/director/`, `components/director/`): the director plans and moves, the runner holds
  the board, `TutorStage` is the stage, the beta (`service/director/beta/`) picks from the
  planner's pool of activities, made ahead (`lessonPlan.ts`). A part enters
  the session only through the tutor-ready contract (`DESIGN_PRINCIPLES.md` S4). Labs: `/lumina/lab/tutor-session`,
  `/lumina/lab/tutor-beta` (stand-in voice, no model voice).
- **Canvas:** `/canvas-backlog` → `/canvas-primitive` → `/canvas-eval`. One spec (`qa/canvas/specs/<id>/`), one gate
  (`scripts/canvas-check.mjs`), for both authors (OpenAI live in the app, Claude Code offline). New hands-on content is
  a canvas by default.
- **Studio plan:** `/studio-backlog` → `/practice-studio`.
- **Agent-authored content stays agent-led:** the agent authors, code checks, and shared capabilities are built once in
  `service/agent-kit/` (tool loops only through `agent-kit/askLoop.ts`; a guard test forbids others). Invariants:
  `/agent-primitive`; closed by `/agent-primitive review-agent-primitive`.
- **Native primitives** are model-filled content schemas. They are maintained and elevated as a class (scenes, Pip's
  mistakes, "how did you know?", tutor-ready frames), never one at a time. `/primitive` holds the birth checklist, the
  standing rules and every per-primitive capability (`/primitive <capability> <id>`).
- **Pictures:** `/draw-picture` for the library (`things/`, parts views in `things/views.json`, moving drawings).
- **Preschool play days:** hand-written in `service/manifest/preschool-play/playDays.ts`, held by `playDays.test.ts`,
  `playIdeas.test.ts` and `playSessions.test.ts`.

## Commands (verbatim — these exist because the obvious form false-passes)

All frontend commands run from `my-tutoring-app/` with an **absolute** `cd` and the **project-local binary**. Bare
`npx tsc` from the repo root prints "not the tsc command you are looking for", emits no `error TS` lines, and reads as
clean without compiling.

```bash
cd "<abs>/my-tutoring-app" && ./node_modules/.bin/tsc --noEmit        # full typecheck; compare error count to baseline, never trust 0 alone
cd "<abs>/my-tutoring-app" && npm run typecheck:lumina                 # Lumina-scoped gate; must be 0 — "tsc DID NOT RUN" means tsc didn't run
cd "<abs>/my-tutoring-app" && npm test                                 # vitest run (single file: npm test -- <path>)
cd "<abs>/my-tutoring-app" && npm run test:primitive -- <id>           # ONE primitive's gate, ~1 min; never the full live-activity suite (10-15 min) unless runtime/ changed
cd "<abs>/my-tutoring-app" && npm run dev                              # port 3000 ONLY — see below
cd "<abs>/backend" && venv/Scripts/python -m uvicorn app.main:app --reload --reload-exclude "$(pwd -W)/tests" --port 8000   # frontend expects :8000
node "<abs>/desktop/scripts/build.mjs" --install                       # rebuild and install the Windows desktop app (Chris's PC)
```

- **The gate is local and runs before every push** (`.githooks/pre-push` → `npm run gates`): `typecheck:lumina`, the
  guard and agent-kit tests, and `canvas-check` on every changed spec (plus a sample of 12 when shared canvas code
  changes; the full sweep is `--all` or `/canvas-eval`, about 45 minutes). Run it by hand before saying a slice is done:
  `npm run gates`, or `npm run gates -- --all`. A new clone enables the hook with `git config core.hooksPath .githooks`.
  Never push with `--no-verify`. GitHub repeats the typecheck and guard tests on Linux as a backstop. A canvas spec's
  `spec.json` is committed with its `program.tsx`.
- **Never start a second `next dev`.** Probe first: `curl -s -m 120 -o /dev/null -w "%{http_code}"
  http://localhost:3000/api/lumina/topic-trace` (a cold server takes >5s, so `-m 5` lies). If anything listens on
  :3000, use it — it hot-reloads the working tree. A second instance corrupts the `.next` pack cache (every page 500s
  with `reading 'call'`) and can strip `node_modules/.bin`; repair with `npm install --no-audit --no-fund`, never
  `npm ci`.
- **Every Chromium launch uses the flags in `my-tutoring-app/src/components/lumina/service/agent-kit/testBrowser.mjs`**
  (`TEST_BROWSER_ARGS`, or `NO_USB_SCAN` beside your own flags), scratch scripts included. Without them Chromium scans
  the USB devices and knocks the user's speaker off the bus, which kills the sound in their games and streams.
- **`--reload` watches all of `backend/`, whatever `--reload-dir` says** (uvicorn 0.34 always adds the cwd). Only an
  ABSOLUTE `--reload-exclude` path fences off `tests/`; a relative one matches nothing. Without it, saving a harness
  `.py` restarts the server 10–30 s later and kills the next Live drive with ws 1012.
- **Live testing costs real money** (~$35/day at the 09-27 peak). Every `backend/tests/tutor_live/run_*.py` journey is a
  paid Live session. It is the only evidence of what the model does with what we send it (wording, tool choice, turn
  timing), so it is required when a change can affect that, and not otherwise: rendering, generated content, leak rules
  and harness fixes are verified by vitest, `/eval-test`, `/eval-test oracle-test` or the saved report JSON. Counts per
  change type: `backend/tests/tutor_live/LIVE_TESTING.md`. Chris runs them (see Standing rulings).
- **`uvicorn --reload` can serve stale code** for one request after an edit. If a code-dependent call seems not to take
  effect, call it again.
- **Multi-line commit messages:** the Bash tool is bash, not PowerShell. Write the message to a file and
  `git commit -F <file>`; a PowerShell here-string leaks `@` into the subject.
- **`.env` files are pure ASCII.** python-dotenv reads strict UTF-8; PowerShell `Add-Content` writes ANSI, and one
  em-dash in a comment crashes backend boot with `UnicodeDecodeError`.

## Development workflow

**Build over ceremony:** the measure of a slice is what reaches the child. If comments, tests and report outweigh the
production code, say so, and when your own residual names an in-scope next step, do it in the same push instead of
reporting it.

**Plain prose:** say it literally. No metaphor or flourish where a direct phrase exists, in anything written for a human
reader.

### Verification doctrine

A change is "fixed" or "done" only after the affected flow has been **exercised at runtime** — driven in the running app,
an `/eval-test` run, or a probe with real inputs. A type check is never verification of behaviour.

- **Type check (necessary, not sufficient):** run the tsc line from **Commands** above. Zero NEW errors vs. the current
  baseline; `typecheck:lumina` stays at 0.
- **Runtime/UI bugs (rendering, CSS, timing, mic, races):** tsc says nothing about these. Reproduce the failure, fix,
  then re-drive the exact flow that failed before calling it fixed. Click the thing you changed.
- **Tutor sessions:** drive the lab with the stand-in voice for flow. For a change Chris will try, rebuild the desktop
  app and give him the version. After his Live run, read his session log first
  (`%APPDATA%\com.lumina.desktop\logs\lumina-sessions\*.jsonl`; check for `director-*` events) and measure it with
  `my-tutoring-app/scripts/tutor-talk.mjs` against the pass bar in `DESIGN_PRINCIPLES.md` D7.
- **If you cannot exercise the flow yourself,** say so explicitly: report *"should work — needs a browser check on
  \<flow\>"*, never "fixed and verified". A fix the user has to bounce back with "same issue" was not verified.
- **Close the channel, not the symptom:** when a fix removes a symptom, hunt the mechanism that produced it (index
  fallbacks, positional bindings, object-identity effect keys) before declaring done — otherwise it regresses.
- **Pilot-then-sweep:** never roll a pattern across generators/primitives via workflow until the pilot has been
  exercised at runtime, not just type-checked. Once it has, sweep everything it fits in parallel.

## Project management

Most work now arrives as a request from Chris and runs in its own project thread. Backlogs that a skill pulls from, often
in a `/loop`:

- **Canvas:** hopper (`my-tutoring-app/qa/canvas/hopper/`, page `hopper.html`) → `/canvas-primitive` → `/canvas-eval`;
  results in `qa/canvas/eval/ledger.json`.
- **Studio:** hopper (`my-tutoring-app/qa/studio/hopper/`) → `/practice-studio`.
- **Coverage** is counted per audited subskill (`qa/curriculum-coverage/demand.mjs`, audits from
  `/curriculum-lumina-audit`).
- **Principle sweeps:** the "Sweep" line of each principle in `PRINCIPLES.md`; measure with
  `my-tutoring-app/scripts/principles-scan.mjs` (free).
- **Everything else:** the owning queue under `my-tutoring-app/qa/<lane>/` is the authority for its lane, over memory.
  `WORKSTREAMS.md` and `/pm` were retired on 2026-12-28; `git log -- WORKSTREAMS.md` holds the old index.

A new finding goes into the owning backlog or queue with its executor skill named. Fix it inline only when it is the
active task.

## UI / styling

Primitive UI is built from the Lumina kit, never raw shadcn — full rules (kit boundary, theming fallbacks) in
`my-tutoring-app/src/components/lumina/CLAUDE.md`. Pictures follow the night look (`service/pictures/look.ts`,
`/draw-picture`).

## Curriculum rules

**Draft-first rule:** NEVER edit `curriculum_published` directly. All curriculum changes go through: edit draft →
`lineage-check` → publish. `publish` is one atomic call that also deploys and publishes edges; there is no `/deploy`
endpoint. The publish pipeline in `draft_curriculum_service.py` is the ONLY writer to `curriculum_published`.

## Architecture (brief)

- **Session:** objectives (curator brief, curriculum) → lesson director (`service/director/`: plans the lesson, writes
  Pip's lines, decides each move; runs on the shared `agent-kit` ask loop) → board and stage
  (`components/director/TutorSession.tsx`, `TutorStage.tsx`) → parts (catalog primitives and canvases) → Pip (the
  Realtime voice; in director mode it only speaks) → judges (the activity in code; spoken answers through the boss modes
  in `components/live-activity/`) → records → child agent (`service/childAgent/`).
- **Lesson build:** Topic → manifest (picks parts from the live catalog) → per-part generators → hydrated content. The
  beta builds one manifest item at a time through the same generators.
- **Backend:** FastAPI + Firestore. Key services: CompetencyService, MasteryLifecycleEngine (4-gate model),
  PlanningService (stateless, Firestore-native). Tutor instructions: `backend/app/services/tutor_instructions.py`; the
  Live relay: `openai_live.py`.
- **AI:** OpenAI for everything. Generators call the shared `ai` client and name a tier (`fast`, `smart`), which
  `service/aiProvider/` and `backend/app/services/openai_text.py` turn into a model; the live tutor uses the Realtime API.
- **Desktop app:** Tauri 2 window around the same frontend and backend (`desktop/`, see its README). Chris and his
  children use this build.
- **Auth:** Firebase Auth on all endpoints.
