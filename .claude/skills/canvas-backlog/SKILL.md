---
name: canvas-backlog
description: >-
  Grow the canvas hopper: the backlog of canvas ideas that /canvas-primitive builds from. One run fills one cell
  (a subject and grade band, or one "learn about X" interest topic) with 6-10 design seeds, each with a sketch of
  the first screen, and rebuilds the HTML page the user reads. Writes no program, no spec and runs no gate. Made to be
  looped (`/loop /canvas-backlog`) until every cell is at its target, with a goal in the hundreds. Use to add backlog
  entries, add an interest topic, or backfill sketches. Not for building a canvas (/canvas-primitive), checking one
  (/canvas-eval), or deciding which native sims retire (the substitution queue).
---

# Canvas backlog

Free: no model call, no browser, no dev server. One file in, one page out.

| Piece | Path (under `my-tutoring-app/qa/canvas/hopper/`) |
|---|---|
| Config: rules, subjects, grade bands, modalities, interest topics, targets | `hopper.json` |
| Entries, one file per cell or batch | `entries/*.json` (each a JSON array) |
| Validator, coverage and page builder | `build.mjs` |
| The page the user reads | `hopper.html` (generated; never edit by hand) |

**Arguments:** `/canvas-backlog` fills the cell `build.mjs` names as NEXT · `/canvas-backlog science:2-3` or
`/canvas-backlog volcanoes` fills that cell · `/canvas-backlog topic "<name>"` adds an interest topic to `hopper.json`
and fills it · `/canvas-backlog sketch` adds sketches to 10 entries that have none.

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

### 1. Pick the cell

```bash
cd "<abs>/my-tutoring-app" && node qa/canvas/hopper/build.mjs
```

It prints `NEXT: <cell>`: the lane (curriculum or interest) with the lower fill, then its emptiest cell. Use the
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
| `homes` | optional: a published subskill id read from a source above, or the standard in words |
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

Three lines: the cell and how many entries were added (ids), the totals line the build printed, and the NEXT cell.
No table, no file dump. Nothing is committed unless the user asks (`/ship`).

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

`/loop /canvas-backlog` runs one cell per turn. Nothing external is being waited on, so the next turn starts at the
shortest delay. Stop the loop when the build prints `NEXT: none`, or after a build error that a second attempt does
not clear. When every cell is full and the user wants more: add topics (`topics` in `hopper.json`), or raise
`target.cell` and `target.topic`. Targets on 11-22: 20 per curriculum cell (16 cells) and 6 per topic (40 topics),
which is 560 entries.

Every tenth run, spend the run on `/canvas-backlog sketch` if entries without a sketch remain (the build prints the
count). Write the ten sketches as one JSON map of entry id to SVG in the scratchpad, then
`node qa/canvas/hopper/add-sketches.mjs <map.json>` and build.

## Handoff to the build

`/canvas-primitive` takes an entry id. The entry gives it the objective (`idea`), the action (`hands`), the problems
(`ladder`), the miss play (`miss`) and the goal. An apply entry's `bloom` and `knows` become the spec's `practice`, its
ladder steps become each problem's `demand`, and its `miss` is what the explain item's character holds
(`/canvas-primitive` stage 4b). The spec id is the entry id, so the entry's status on the page moves
to spec, checked, pilot and library with no edit here. If the build shows the entry is wrong, change the entry.
