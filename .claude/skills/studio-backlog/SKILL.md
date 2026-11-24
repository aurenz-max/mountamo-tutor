---
name: studio-backlog
description: >-
  Grow the studio hopper: the backlog of studio plans that /practice-studio writes. One run fills one cell (a subject
  and grade band) with 6-10 plan seeds, each naming the objective, the one kit display that is the model, the four
  steps (setup, predict, test, harder), how the problems differ, the misconception, both levers and the canvases that
  could take the same objective, and rebuilds the HTML page the user reads. Writes no plan and runs no gate. Made to be
  looped (`/loop /studio-backlog`). Use to add plan seeds or to pick the next plan to write. Not for writing a plan
  (/practice-studio), canvas ideas (/canvas-backlog), or a new kit display (/agent-primitive).
---

# Studio backlog

Free: no model call, no browser. The canvas hopper's loop (`/canvas-backlog`) for studio plans.

| Piece | Path (under `my-tutoring-app/qa/studio/hopper/`) |
|---|---|
| Config: rules, subjects, grade bands, kit displays, target | `hopper.json` |
| Entries, one file per cell | `entries/<subject>-<band>.json` (a JSON array) |
| Validator, coverage and page builder | `build.mjs` |
| The page the user reads | `hopper.html` (generated; never edit by hand) |

**Arguments:** `/studio-backlog` fills the cell `build.mjs` names as NEXT · `/studio-backlog math:2-3` fills that cell ·
`/studio-backlog build` writes the plan the build names as `NEXT PLAN` through `/practice-studio`.

## Rules of the backlog

1. **The model is a kit display.** `hopper.json` `displays` lists the ones a plan can carry (system, clock, shares,
   number_line, base_ten, ten_frame, array, coins and the graphs). A seed whose model no display draws is a canvas
   (`/canvas-backlog`) or a new display (`/agent-primitive`), not an entry.
2. **Plans lose to canvases (11-23).** A canvas matched to the same objective takes the lesson, so a plan there never
   plays. `shadow` names the library canvases nearest the objective and says what this objective asks that they do
   not. The build refuses an id that is a canvas id or a canvas hopper id. Where a canvas would serve the objective
   better, write the idea in the canvas hopper instead.
3. **One model, four steps, one change each.** Setup (find any way), predict (choose before running), test (the
   prediction played out on the same model), harder (a new idea on the same model: a different unknown, a fixed part
   moved, the rule run backwards). A harder step that is bigger numbers is not a step.
4. **Problems differ in structure.** `varies` lists 3-5 problems and what is different about each (crosses ten, the
   change bigger than the start, the tempting wrong answer is a given number). The keys differ across problems.
5. **The miss is a misconception the options or the board can hold**: the count given as the change, the two numbers
   added, one off from counting the start. The predict step's wrong options come from it.
6. **Levers change the screen.** `help` is the same model run one step (a worked first step) or a drawn example;
   `simplify` sets part of the board or removes an option. Neither states the answer.
7. **Backlog only.** No plan file, no gate, no edits outside `qa/studio/hopper/`, except in `/studio-backlog build`.

## One run

1. `cd "<abs>/my-tutoring-app" && node qa/studio/hopper/build.mjs` prints `NEXT: <cell>` (the emptiest) and
   `NEXT PLAN: <id>` (smallest idea entry first).
2. `node qa/studio/hopper/build.mjs --have=<cell>` lists the cell's entries, every hopper id, the plans already
   written with their objectives, and the library canvases for the band with their objectives. Read the canvases
   before choosing objectives.
3. Find objectives from the published curriculum: subskill ids and descriptions are in
   `qa/curriculum-design-review/<subject>-<grade>-<date>/snapshot.json`. Prefer objectives with a known structure a
   system rule can compute (unknown change, unknown start, compare, equal groups, rates, money) or a set board
   (clock, base ten, shares). Never invent a subskill id: with no id, write the standard in words in `homes`.
4. Write 6-10 entries to `entries/<subject>-<band>.json`:

| Field | What goes in it |
|---|---|
| `id`, `title` | kebab-case; becomes the plan id. The name a child sees |
| `subject`, `grades` | `math`, `science`, `social-studies`; grades `K`-`5` |
| `display` | the kit display that is the model, a key of `hopper.json` `displays` |
| `idea` | the one idea, as a true sentence (the plan's `idea`) |
| `objective` | what the learner does (the plan's `serves.objective`) |
| `model` | the parts and rules (system) or fields with controls, in words |
| `steps` | `{setup, predict, test, harder}`, one line each |
| `varies` | 3-5 problems and what is structurally different in each |
| `miss`, `help`, `simplify` | rules 5 and 6 |
| `shadow` | rule 2 |
| `homes` | optional: a subskill id, or the standard in words |
| `size` | `S` one system with 2-3 parts · `M` a scene with drag bindings or 4+ parts · `L` a new display use |
| `added` | today's date |

   `status` is never written: the build reads it from `practice-studio/plans/` (`plan`) and `plans/index.ts`
   (`registered`).
5. Build again. A validation error blocks the page: fix the entry, not the script. Read the batch against the rules
   and cut any entry whose harder step only grows the numbers.
6. Report in three lines: the cell and the ids added, the totals line, NEXT and NEXT PLAN.

## Build mode (`/studio-backlog build`)

Write the plan for `NEXT PLAN` by `/practice-studio` stages 2-3: the entry is the brief (`idea`, `objective`, `model`
become the plan's `idea`, `serves` and `world`; `steps` become the four drafts; `varies` becomes `problems`; `miss`
becomes the predict options). Register it in `plans/index.ts`, run the gate, add its predict keys to the keys test in
`studioPlan.test.ts`, then rebuild the hopper so the entry shows `registered`. Stage 4 (play in the tester) and stage
5 (the bench, metered) are reported as owed unless run. If the gate shows the entry is wrong, change the entry.

## Looped

`/loop /studio-backlog` runs one cell per turn; stop at `NEXT: none`. Target on 11-23: 12 per cell, 9 cells (108).
Alternate with `/studio-backlog build` so the hopper does not run far ahead of the plans.
