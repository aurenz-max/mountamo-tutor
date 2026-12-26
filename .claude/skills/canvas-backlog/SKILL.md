---
name: canvas-backlog
description: >-
  Grow the canvas hopper: the backlog of canvas ideas that /canvas-primitive builds from. One run takes the open
  subskills of one audited scope (or one "learn about X" interest topic, or a cell with no audit yet) and writes
  6-10 design seeds, each with a sketch of the first screen and the subskills it covers, then rebuilds the HTML page
  the user reads. Writes no program, no spec and runs no gate. Made to be
  looped (`/loop /canvas-backlog`) until every audited subskill has an entry, a canvas or a reason. Use to add backlog
  entries, add an interest topic, or backfill sketches. Not for building a canvas (/canvas-primitive), checking one
  (/canvas-eval), or deciding which native sims retire (the substitution queue).
---

# Canvas backlog

> Seeds follow Chris's principles (`PRINCIPLES.md`): the child acts, one new idea and one new hand skill per canvas,
> fit a pre-reader, the picture library for every thing shown.

Free: no model call, no browser, no dev server. One file in, one page out.

| Piece | Path (under `my-tutoring-app/qa/canvas/hopper/`) |
|---|---|
| Config: rules, subjects, grade bands, modalities, interest topics, targets | `hopper.json` |
| Entries, one file per cell or batch | `entries/*.json` (each a JSON array) |
| Validator, coverage and page builder | `build.mjs` |
| Families the sandbox cannot hold, each with a reason | `not-canvas.json` (`{"<scope>:<family id>": "why"}`) |
| What a built canvas outside the hopper covers | `canvas-covers.json` (`{"<spec id>": [tokens]}`). Add a line when `--have` lists a built canvas that does an open family's action; read its spec first |
| The join to the audits (shared with the studio hopper) | `qa/curriculum-coverage/demand.mjs` |
| The page the user reads | `hopper.html` (generated; never edit by hand) |

**Arguments:** `/canvas-backlog` takes the scope `build.mjs` names as NEXT DEMAND, or the NEXT cell when demand is
closed · `/canvas-backlog math-k` takes that audited scope · `/canvas-backlog link` adds `covers` to 15 older entries
that have none · `/canvas-backlog science:2-3` or
`/canvas-backlog volcanoes` fills that cell · `/canvas-backlog topic "<name>"` adds an interest topic to `hopper.json`
and fills it · `/canvas-backlog sketch` adds sketches to 10 entries that have none.

## Demand comes from the audit (USER 11-28)

A full cell says nothing about the curriculum: 20 entries in `math:K-1` can all sit on the same six subskills. The
count that matters is per subskill, and `/curriculum-lumina-audit` is the only record that has it. So a curriculum
entry names the audited subskills it covers (`covers`), and the build counts every audited subskill as one of:

| State | Meaning |
|---|---|
| built | a canvas that covers it exists (spec, checked, pilot or library) |
| entry | a hopper entry covers it; nothing built |
| not a canvas | `not-canvas.json` gives the reason (rule 4: mic, word library, open speech, model-written content) |
| open | nothing in the hopper. Below level 2 it is also untaught today; at level 2+ a native primitive teaches it |

The loop closes when no audited subskill is open. Untaught ones go first, but a subskill a native primitive already
teaches still gets its own canvas entry (rule 1; the user wants content made for each subskill, not one generic
primitive stretched over many).

`covers` is a QA record that says what to build. It is never read at serve time: the manifest and the library
summaries still choose what a lesson gets. Never copy it into curriculum data or a spec's serving fields.

A scope with no audit is listed as "no audit (not counted)". This skill does not guess its subskills: run
`/curriculum-lumina-audit <subject> <grade>` first, or fill the cell by count as before and `link` it later.

## Rules of the backlog

1. **The catalog is not a filter (USER 11-22).** A concept that a native primitive or another canvas already covers
   still gets an entry. Name what exists in `nearest` and say in `draws` what this canvas does that it does not.
   The reason is substitution queue R3: a hand-written sim stays at the quality of the day it was written, and a
   canvas is rewritten by the current model. `/canvas-primitive` decides at build time whether to build; this skill
   never drops an idea because something exists. The only repeats refused are the same idea already in the hopper or
   already built as a canvas (step 2 lists both).
2. **Backlog only.** No `program.tsx`, no `spec.json`, no `canvas-check`, no edits outside `qa/canvas/hopper/`.
   The handoff is the entry: `/canvas-primitive` is given an entry id and reads it as the brief.
3. **An entry is a canvas.** The child changes something on screen and code can check the result. A fact to read, a
   video, or a quiz over a picture is not an entry. Write `goal` as something `lumina.goal` could compute.
4. **What a canvas cannot do stays out:** the mic and phoneme judging, the word library, model-written content,
   open speech, the network, images. That is a limit of the sandbox, not of the catalog. Emoji and drawn shapes are
   the pictures.
5. **One idea per entry.** New values are steps of the ladder. Two entries on one topic must differ in the idea or in
   what the hands do.
6. **Both lanes are real.** Curriculum cells cover what school asks. Interest topics cover what a child asks about
   (dinosaurs, Jupiter's moons, how a crane lifts). An interest entry has a `hook`, the question in a child's words,
   and still teaches something a school subject would recognise.
7. **Go wide.** A topic is a path of 6 or more canvases, not one. Prefer the idea a teacher would not think to put on
   a worksheet: run the inference backwards (footprints to speed), let the child break it, give the surprising
   comparison a measuring tool.

## One run

### 1. Pick the work

```bash
cd "<abs>/my-tutoring-app" && node qa/canvas/hopper/build.mjs
cd "<abs>/my-tutoring-app" && node qa/canvas/hopper/build.mjs --demand=<scope>
```

`NEXT DEMAND:<scope>` outranks `NEXT:<cell>` unless the argument names a cell or topic. `--demand` lists the scope's
open families in order (untaught first, then families the audit routed to a canvas), each with the audit's action,
evidence, access and its open subskills. Take the top 6-10 families. For each one, decide:

- **An entry.** One entry per family is the default; write a second when the family's subskills ask for different
  actions. `covers` holds the family token (`math-k:PS5`) when the entry does every member's action, or the subskill
  tokens it really does (`math-k:PTRN001-01-E`). Do not claim a family for an entry that does one member.
- **Not a canvas.** The action needs what rule 4 excludes (a spoken answer judged by the tutor, phonemes, the word
  library, body movement, handwriting judged for form). Add `"<scope>:<family id>": "<reason>"` to `not-canvas.json`.
  A family the audit routes to a specialist is not for that reason "not a canvas": the test is the sandbox, not the
  catalog. A spoken-answer family often still has a canvas in it, where the child shows the value instead of saying it.

With no open demand, or with a cell or topic as the argument, the build's `NEXT: <cell>` applies: the lane (curriculum or interest) with the lower fill, then its emptiest cell. Use the
argument instead when one was given. Bands in `hopper.json` `deferBands` (6-8: no published curriculum on 11-22) are
picked only after every other curriculum cell is full.

For a K-5 curriculum cell, the unit and skill ids are in the saved snapshots:
`qa/curriculum-design-review/<subject>-<grade>-<date>/snapshot.json`. Put the skill id in `homes`.

### 2. Read what exists

```bash
cd "<abs>/my-tutoring-app" && node qa/canvas/hopper/build.mjs --have=<cell>
```

Lists the cell's entries, every hopper id, and every built canvas outside the hopper with its title and topic.
An id or title may not repeat.

### 3. Find the ideas

For a curriculum cell, read the demand before inventing. Use what is already written:

- `qa/canvas/CANVAS_SUBSTITUTION_QUEUE.md` section D: each hand-written native sim is a source of entries. One sim
  usually holds several ideas (CS-21 lists three for `mixing-and-dissolving`).
- `qa/curriculum-coverage/<scope>/audit.json` and `handoffs/`: families routed to a canvas, with the objective
  record (action, evidence, misconceptions, progression).
- `qa/curriculum-design-review/*/REPORT.md` and `briefs/`: panel subskills routed to a canvas and not built.
- `qa/canvas/DI_CANVAS_ROADMAP.md`: the 71 DI records are built. Read "Themes from the evals" for what worked, and
  look for the rule next to a built one.
- `qa/PRIMITIVE_GAPS.md`, and the published curriculum (`/curriculum <Subject>`, read-only, needs the backend on
  :8000). Never invent a subskill id: with no id in hand, write the standard in words in `homes`.

For an interest topic, list the questions a child asks about it first (how big, how fast, how do we know, what
happens if, how is it made, why did it stop), then one canvas per question. Spread a topic's entries across at least
two subjects and three modalities.

### 4. Write 6-10 entries

Append to `entries/<lane>-<cell>.json` (create it; `science:2-3` becomes `curriculum-science-2-3.json`).

| Field | What goes in it |
|---|---|
| `id`, `title` | kebab-case spec id; the name a child sees |
| `lane` | `curriculum` or `interest` |
| `topic`, `hook` | interest only: a key of `hopper.json` `topics`; the question in a child's words |
| `subject`, `grades` | `math`, `literacy`, `science`, `social-studies`; grades `K` to `8`. Honest grades: a curriculum entry counts in every band they touch |
| `modality` | what the hands do, a key of `hopper.json` `modalities`. Add a modality there when none fits |
| `idea` | the one thing the canvas teaches, as a sentence that is true |
| `hands` | the child's action on screen. This is the idea being done, not buttons under a picture |
| `draws` | names the nearest native or canvas and what this draws or lets the child do that it does not |
| `ladder` | 3-5 problems, one structural change per step (support removed, a case that looks different, a transfer). Never new numbers only |
| `miss` | the wrong attempt a child holding a real misconception makes |
| `goal` | what code checks. Computed from what the child built, never from a test button having been tapped |
| `says` | optional: the one value a child could say (`lumina.answer`), or which problems are shown only |
| `covers` | required on a curriculum entry whose subject and grade have an audit: tokens `<scope>:<family id>` or `<scope>:<subskill id>`, read from `--demand`. `[]` when no audited subskill asks for it. The build refuses an id it cannot find |
| `homes` | optional: the standard in words, for a grade with no audit |
| `nearest` | catalog and canvas ids covering the same concept, each marked `(native)` or `(canvas)`. A fact, not a reason to skip |
| `size` | `S` one screen and one action · `M` a small model with state · `L` a simulation or several phases |
| `added` | today's date |
| `sketch` | the first screen as one inline SVG, see below |

`status` is never written: the build reads it from `specs/`, the pilot tier and the library.

**The sketch** is how the user reads hundreds of entries at a glance, so it shows the thing the child acts on, where
it goes, and the control. `<svg viewBox='0 0 240 160' fill='none' stroke='currentColor' stroke-width='1.5'>`, single
quotes inside, under 2500 characters, shapes and short text only (no `style`, `href`, `image`, script or handlers).
It is drawn on the canvas stage colour `#0f172a`: light strokes, dashed outlines for drop places, `#38bdf8` for the
handle the child drags, `#94a3b8` for labels. Draw the main object with shapes; an emoji alone does not carry a
sketch. Nothing in it shows the answer.

The seven entries in `entries/interest-dinosaurs.json` are the model for depth and for sketches.

### 5. Build and read

```bash
cd "<abs>/my-tutoring-app" && node qa/canvas/hopper/build.mjs
```

A validation error blocks the page: fix the entry, never the script. Then read the batch once against the rules
above and cut any entry that is a quiz over a picture, repeats another entry's action, or whose ladder only changes
numbers. Open `hopper.html` in the browser pane after the first batch of a session and after any change to
`template.html`.

### 6. Report

Four lines: the scope or cell and how many entries were added (ids), the families marked not a canvas, the scope's
`demand` line the build printed, and what is NEXT.
No table, no file dump. Nothing is committed unless the user asks (`/ship-slices`).

## Apply practice entries (USER 11-22)

A matched canvas takes an objective's Apply step ahead of `practice-studio`, so the hopper needs canvases written as
practice, not only as discovery. An entry with `"bloom": "apply"` is one: the child was already taught the rule and
uses it in a case the screen does not label. `/canvas-backlog apply` fills the cell the build names as `NEXT APPLY`
(8 per curriculum cell, `target.apply`; subjects in `applyOrder`, math then science). Write to
`entries/apply-<subject>-<band>.json`. An apply entry also counts toward its cell's 20.

It has every field above, plus `knows`: the rule or procedure the child already has, which the canvas never
teaches or states. The build refuses an apply entry without `knows` or with fewer than 4 problems. Hold each one to
these, which code cannot check:

1. **The child chooses the rule.** No operation sign, formula, or caption naming the method is on screen. A
   situation that says "add" is recall, not Apply.
2. **The answer is built in one commit.** One trip, one tap, one load: the child works it out and then acts. A
   control that lets them nudge until it looks right turns practice into trial and error.
3. **The ladder is practice with support removed**, in about this order: a familiar case with the structure in view,
   the same case with the structure gone, a case that looks different (turned, scattered, a different object), a
   case where the neighbouring rule is the tempting wrong one, and a case in a new arrangement or run backwards.
4. **Every problem stands alone.** N problems are N scored attempts; none depends on the one before.
5. **`miss` is a misconception applied with confidence**, the thing a child who half-learned the rule does, not a
   slip. Name where its number comes from.
6. **`draws` says what makes it Apply**: what the nearest activity states or labels that this one leaves to the child.

The eight entries in `entries/apply-math-K-1.json` are the model.

## Looped

`/loop /canvas-backlog` runs one batch of families (or one cell) per turn. Nothing external is being waited on, so the next turn starts at the
shortest delay. Stop the loop when the build prints `NEXT DEMAND: none` and `NEXT: none`, or after a build error that a second attempt does
not clear. When every cell is full and the user wants more: add topics (`topics` in `hopper.json`), or raise
`target.cell` and `target.topic`. Targets on 11-22: 20 per curriculum cell (16 cells) and 6 per topic (40 topics),
which is 560 entries.

Every tenth run, spend the run on `/canvas-backlog sketch` if entries without a sketch remain (the build prints the
count). Write the ten sketches as one JSON map of entry id to SVG in the scratchpad, then
`node qa/canvas/hopper/add-sketches.mjs <map.json>` and build.

## Link older entries

`/canvas-backlog link`: entries written before 11-28 have no `covers`. Take 15 curriculum entries whose subject and
grade have an audit, read that scope's families (`--demand=<scope>:200`), and add `covers` to each: the families or
subskills whose action the entry's `hands` performs, or `[]`. Match on the action, not the topic word.

## Handoff to the build

`/canvas-primitive` takes an entry id. The entry gives it the objective (`idea`), the action (`hands`), the problems
(`ladder`), the miss play (`miss`) and the goal. An apply entry's `bloom` and `knows` become the spec's `practice`, its
ladder steps become each problem's `demand`, and its `miss` is what the explain item's character holds
(`/canvas-primitive` stage 4b). The spec id is the entry id, so the entry's status on the page moves
to spec, checked, pilot and library with no edit here. If the build shows the entry is wrong, change the entry.
