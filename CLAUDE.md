# CLAUDE.md

## Product Philosophy

This is Lumina — an adaptive learning platform where students interact with visual primitives, not worksheets. The primitives ARE the product. Everything else (backend, curriculum service, planning engine) exists to serve the right primitive to the right student at the right difficulty at the right time.

**What matters most, in order:**
1. **Pedagogy** — Every primitive must teach something real. Never reveal answers in placeholder text, labels, or default UI state. Students should not be able to trivially solve challenges from visual layout or default values. If a primitive isn't pedagogically sound, it ships nothing.
2. **Primitive quality** — Tight interaction loops, clear feedback, smooth difficulty progression, and tasks a child of the target age can actually do.
3. **Content density** — The adaptive engine only works when there's enough content to route through. More primitives with fine-grained eval modes > more backend sophistication.

**Key architectural principle:** The curriculum defines *what* to teach (skills, standards, prerequisites). The manifest resolves *how* to teach it at runtime from the live catalog. Content built for one subskill is wanted: backlogs and audits record which subskills each canvas or plan covers. That link is a QA record and is never read when a lesson is served.

**Lesson-entry principle:** Every Lumina lesson launches through `useExhibitSession.generate`, scoped by `preBuiltObjectives`. New lesson-selection intelligence ships as a Lesson Builder fill mode (a producer of `preBuiltObjectives`) — never as a new launch surface, page, or endpoint without a consumer. Contract + deprecation ledger: `.claude/skills/student-data-loop/SKILL.md` §7.

## Chris's principles (read before building anything a child sees)

Feedback on one example is a rule for everything it fits. Full list, his words, where each applies and what is still open: `PRINCIPLES.md`. When he gives new feedback, fix the example, then add or update the principle there and sweep or file every other place it applies.

1. **The child acts.** Every picture, film or explanation leads into an act that is the idea; card-ordering of shown text is a canvas candidate.
2. **No needless Check.** When the action finishes the task, the activity judges itself; a button stays only where the child decides when they are done.
3. **Never block a tap.** Answer controls work while the tutor talks or a judge thinks.
4. **Small steps.** One new idea and one new hand skill per canvas; a big leap is several canvases.
5. **Fit the real child.** Pre-readers learning the mouse; print only taught words; Bedtime Bear is the day-1 bar.
6. **Judge speech through the boss modes** (tutor + decisions model), never local thresholds or word matching; test a boss mode once, well.
7. **One Lumina look**, kind of picture chosen by the teaching goal (real thing, cut-away, story character); never flat shapes beside modelled drawings, never toys for real machines, no emoji where a drawing exists. Compare a new canvas with an approved one before showing it.
8. **Use the picture library** wherever a thing is shown; generate only when nothing fits, then keep it.
9. **Records say what happened:** real activity name, real child, real curriculum link.
10. **Pip sounds like Cookie for Bear:** upbeat, short, starts at once.
11. **Teach like a teacher:** teach one key idea at a time in Pip's own words while naming the picture, check it with a question the child answers by looking or tapping, then the activity's check is the apply; never read the screen out, narrate transitions or recap.
12. **Something real on the board at once:** a child never waits at a spinner; show our drawing or things to tap and teach from it while the activity is made.

Process: pilot, show Chris, then sweep everything it fits in parallel (not four at a time); decide what you can; cheapest model that does the job.

## Building content

New hands-on content is a canvas or a studio plan, not a native primitive.

- **Canvas:** `/canvas-backlog` → `/canvas-primitive` → `/canvas-eval`. One spec (`qa/canvas/specs/<id>/`), one gate (`scripts/canvas-check.mjs`), for both authors (OpenAI live in the app, Claude Code offline).
- **Studio plan:** `/studio-backlog` → `/practice-studio`.
- **Agent-authored content stays agent-led:** the agent authors, code checks, and shared capabilities are built once in `service/agent-kit/`. Invariants: `/agent-primitive`; closed by `/agent-primitive review-agent-primitive`.
- **Native primitives** are for model-filled content schemas and for maintaining the existing catalog. `/primitive` holds the birth checklist, the standing rules and every per-primitive capability (`/primitive <capability> <id>`).

## Commands (verbatim — these exist because the obvious form false-passes)

All frontend commands run from `my-tutoring-app/` with an **absolute** `cd` and the **project-local binary**. Bare `npx tsc` from the repo root prints "not the tsc command you are looking for", emits no `error TS` lines, and reads as clean without compiling.

```bash
cd "<abs>/my-tutoring-app" && ./node_modules/.bin/tsc --noEmit        # full typecheck; compare error count to baseline, never trust 0 alone
cd "<abs>/my-tutoring-app" && npm run typecheck:lumina                 # Lumina-scoped gate; must be 0 — "tsc DID NOT RUN" means tsc didn't run
cd "<abs>/my-tutoring-app" && npm test                                 # vitest run (single file: npm test -- <path>)
cd "<abs>/my-tutoring-app" && npm run test:primitive -- <id>           # ONE primitive's gate, ~1 min; never the full live-activity suite (10-15 min) unless runtime/ changed
cd "<abs>/my-tutoring-app" && npm run dev                              # port 3000 ONLY — see below
cd "<abs>/backend" && venv/Scripts/python -m uvicorn app.main:app --reload --reload-exclude "$(pwd -W)/tests" --port 8000   # frontend expects :8000
```

- **The gate is local and runs before every push** (`.githooks/pre-push` → `npm run gates`): `typecheck:lumina`, the guard and agent-kit tests, and `canvas-check` on every changed spec (plus a sample of 12 when shared canvas code changes; the full sweep is `--all` or `/canvas-eval`, about 45 minutes). Run it by hand before saying a slice is done: `npm run gates`, or `npm run gates -- --all`. A new clone enables the hook with `git config core.hooksPath .githooks`. Never push with `--no-verify`. GitHub repeats the typecheck and guard tests on Linux as a backstop. A canvas spec's `spec.json` is committed with its `program.tsx`.
- **Never start a second `next dev`.** Probe first: `curl -s -m 120 -o /dev/null -w "%{http_code}" http://localhost:3000/api/lumina/topic-trace` (a cold server takes >5s, so `-m 5` lies). If anything listens on :3000, use it — it hot-reloads the working tree. A second instance corrupts the `.next` pack cache (every page 500s with `reading 'call'`) and can strip `node_modules/.bin`; repair with `npm install --no-audit --no-fund`, never `npm ci`.
- **Every Chromium launch uses the flags in `my-tutoring-app/src/components/lumina/service/agent-kit/testBrowser.mjs`** (`TEST_BROWSER_ARGS`, or `NO_USB_SCAN` beside your own flags), scratch scripts included. Without them Chromium scans the USB devices and knocks the user's speaker off the bus, which kills the sound in their games and streams.
- **`--reload` watches all of `backend/`, whatever `--reload-dir` says** (uvicorn 0.34 always adds the cwd). Only an ABSOLUTE `--reload-exclude` path fences off `tests/`; a relative one matches nothing. Without it, saving a harness `.py` restarts the server 10–30 s later and kills the next Live drive with ws 1012.
- **Agents never run Live sessions or tutor replays — the user does (USER RULING 2026-10-17).** `run_*.py` and `tutor_replay.py` are blocked by `.claude/hooks/block-paid-ai.py`; do not work around it. Finish the free tiers, then hand the user the exact command and the question it answers. Replay is not cheap: agents ran ~11K replay samples a day on 10-15/10-16 (~$90/day). Content generation to run Lumina (`save_payload.py`, `/eval-test`, `/eval-test oracle-test`, probes) stays allowed.
- **Automated AI spend has a daily cap.** The shared `ai` client is metered (`service/spend/spendMeter.ts`): agent-started processes (`LUMINA_AGENT=1`, set in `.claude/settings.json`) and `/api/lumina/eval-test` stop at `LUMINA_AGENT_DAILY_USD` (default $5/day, PST). A `LUMINA_BUDGET` error means stop and tell the user; never route around it. `node scripts/ai-spend.mjs` shows today's spend (free). Put the spend in any report that called a model.
- **Live testing costs real money** (~$35/day at the 09-27 peak). Every `backend/tests/tutor_live/run_*.py` journey is a paid Live session. It is the only evidence of what the model does with what we send it (wording, tool choice, turn timing), so it is required when a change can affect that, and not otherwise: rendering, generated content, leak rules and harness fixes are verified by vitest, `/eval-test`, `/eval-test oracle-test` or the saved report JSON. Counts per change type (a gate runs once per primitive; later fixes do not re-run it): `backend/tests/tutor_live/LIVE_TESTING.md`.
- **`uvicorn --reload` can serve stale code** for one request after an edit. If a code-dependent call seems not to take effect, call it again.
- **Multi-line commit messages:** the Bash tool is bash, not PowerShell. Write the message to a file and `git commit -F <file>`; a PowerShell here-string leaks `@` into the subject.
- **`.env` files are pure ASCII.** python-dotenv reads strict UTF-8; PowerShell `Add-Content` writes ANSI, and one em-dash in a comment crashes backend boot with `UnicodeDecodeError`.

## Project Management

Work is pulled from a backlog by a skill, usually in a `/loop`.

- **Canvas:** hopper (`my-tutoring-app/qa/canvas/hopper/`, page `hopper.html`) → `/canvas-primitive` → `/canvas-eval`; results in `qa/canvas/eval/ledger.json`.
- **Studio:** hopper (`my-tutoring-app/qa/studio/hopper/`) → `/practice-studio`.
- **Coverage** is counted per audited subskill (`qa/curriculum-coverage/demand.mjs`, audits from `/curriculum-lumina-audit`).
- **Everything else:** `WORKSTREAMS.md` indexes the queues; `/pm` reconciles it. Queues are authority over that file, and that file over memory.

A new finding goes into the owning backlog or queue with its executor skill named. Fix it inline only when it is the active task.

## Development Workflow

**Build over ceremony:** the measure of a slice is what reaches the student. If comments, tests and report outweigh the production code, say so, and when your own residual names an in-scope next step, do it in the same push instead of reporting it.

**Plain prose:** say it literally. No metaphor or flourish where a direct phrase exists, in anything written for a human reader.

### Verification Doctrine

A change is "fixed" or "done" only after the affected flow has been **exercised at runtime** — driven in the running app, an `/eval-test` run, or a probe with real inputs. A type check is never verification of behavior.

- **Type check (necessary, not sufficient):** run the tsc line from **Commands** above. Zero NEW errors vs. the current baseline; `typecheck:lumina` stays at 0.
- **Runtime/UI bugs (rendering, CSS, timing, mic, races):** tsc says nothing about these. Reproduce the failure, fix, then re-drive the exact flow that failed before calling it fixed.
- **If you cannot exercise the flow yourself,** say so explicitly: report *"should work — needs a browser check on \<flow\>"*, never "fixed and verified". A fix the user has to bounce back with "same issue" was not verified.
- **Close the channel, not the symptom:** when a fix removes a symptom, hunt the mechanism that produced it (index fallbacks, positional bindings, object-identity effect keys) before declaring done — otherwise it regresses.
- **Pilot-then-sweep:** never roll a pattern across generators/primitives via workflow until the pilot has been exercised at runtime, not just type-checked.

## UI / Styling

Primitive UI is built from the Lumina kit, never raw shadcn — full rules (kit boundary, theming fallbacks) in `my-tutoring-app/src/components/lumina/CLAUDE.md`.

## Curriculum Rules

**Draft-first rule:** NEVER edit `curriculum_published` directly. All curriculum changes go through: edit draft → `lineage-check` → publish. `publish` is one atomic call that also deploys and publishes edges; there is no `/deploy` endpoint. The publish pipeline in `draft_curriculum_service.py` is the ONLY writer to `curriculum_published`.

## Architecture (brief)

- **Backend:** FastAPI + Firestore. Key services: CompetencyService, MasteryLifecycleEngine (4-gate model), PlanningService (stateless, Firestore-native).
- **AI:** OpenAI for everything. Generators call the shared `ai` client and name a tier (`fast`, `smart`), which `service/aiProvider/` and `backend/app/services/openai_text.py` turn into a model; the live tutor uses the Realtime API (`openai_live.py`). A child's voice, answers or records go only to the accounts the lock allows (`aiProvider/router.ts`, `backend/app/services/ai_provider.py`): never loosen it.
- **Manifest pipeline:** Topic → manifest (picks primitives from live catalog) → per-primitive generators → hydrated interactive content.
- **Auth:** Firebase Auth on all endpoints.
