---
name: canvas-eval
description: >-
  QA sweep for canvases (the agent-canvas specs in qa/canvas/specs/): run the gate, probe every problem in a real
  browser for function and look (overflow, small or overlapping or dim words, small touch targets, a success colour or
  word only the proof shows, tapping every control or random play meeting the goal), read the screenshots against the
  canvas bar, heal what fails in the spec or program and re-run, and hand the user a contact sheet of the canvases
  ready to play. Free: no model call. Use when canvases pile up faster than the user can play them, after any batch of
  /canvas-primitive work, or to re-check the pilot tier. Not for authoring a new canvas (/canvas-primitive), the
  host's tutor wiring (/review-live-wiring), or a native primitive (/eval-test).
---

# Canvas eval

> **Chris's principles** (`PRINCIPLES.md`) are part of the bar. Read the screenshots for principle 7 (one Lumina look:
> no flat shapes beside modelled drawings, no toy machines, no emoji where a drawing exists) beside an approved canvas
> (`digger-scoops`, `biscuits-for-the-dog`), and for principles 2 to 5 (no needless Check, no blocked tap, one new idea
> and hand skill, fits a pre-reader). A miss is a heal, not an advisory.

**Arguments:** `/canvas-eval` (every spec changed since its last sweep) · `/canvas-eval <id>[,<id>]` · `/canvas-eval pilot` · `/canvas-eval all`

The user's play is the promotion gate, and it is the scarce step. This skill's job is to make sure every canvas that
reaches the user works, reads right and looks like the others, so the user's time goes on whether it teaches, not on
finding a drag that does nothing. A canvas leaves this skill in one of three states: **ready** (the user should play
it), **reject** (it cannot meet the bar without a redesign; say why), or still **heal** with the reason it stopped.

Everything here is free. No step calls a model; the reads are yours, from screenshots.

## The tools

All from `my-tutoring-app/` with an absolute `cd`.

| Command | What it does |
|---|---|
| `node scripts/canvas-eval.mjs [--spec=a,b \| --all \| --pilot]` | Gate (`canvas-check.mjs`, unchanged, which also refreshes the tier entry on a pass) + probes per problem. Default: specs whose program+spec hash changed. ~45 s a canvas: run more than 3 in the background |
| `node scripts/canvas-eval.mjs --play=<id> --problem=N --steps='[...]'` | One play: goal, scene, element boxes, a screenshot at `qa/canvas/eval/runs/<id>-play.png`. Use it to aim drags and to try a second correct solution |
| `node scripts/canvas-eval.mjs --read=<id> --verdict=ready\|heal\|reject --notes="..."` | Record your screenshot read. Refused if the canvas changed since its sweep |
| `node scripts/canvas-eval.mjs --heal=<id> --notes="..."` | Record a heal, one line per change |
| `node scripts/canvas-eval.mjs --blind=<id> --problem=N [--steps='[...]'] [--check]` | Blind play: prints only the ask, the words on screen, what can be touched and a screenshot, plus `say` when the problem has a said question (`lumina.answer`): its choices, or what kind of answer. Never the goal, scene, proof, program, answer or misrules. `--check` adds the verdict the child would get |
| `node scripts/canvas-eval.mjs --blind-result=<id> --json='{...}'` (or `--file=<path>`) | Record a blind player's report. Code checks each `said` against the key the gate recorded and prints why a said answer fails |
| `node scripts/canvas-eval.mjs --judge=<id> --verdict=ready\|heal\|reject --fit=right\|hard\|too-hard --notes="..."` | Record the independent judge's read |
| `node scripts/canvas-eval.mjs --promote-cleared [--yes]` | List the cleared canvases not yet in the library; with `--yes`, promote them |
| `node scripts/canvas-eval.mjs --sheet` | Rebuild `qa/canvas/eval/sheet.html` |

Output: `qa/canvas/eval/ledger.json` (one row per canvas: hash, tier, gate, finding counts, top findings, read,
heals, status), `qa/canvas/eval/runs/<id>.json` (every finding and shortcut result per problem), `sheet.html`.

A canvas the user voted down after its last edit is `held`: the sweep probes it but does not run the gate, because a
gate pass releases it into the pilot again. Heal its vote reasons (step 5) first; the edit lifts the hold.

Status is computed, never typed: `blocked` (gate fails or a blocking probe) → `heal` (a major probe finding, or your
read said heal) → `read` (probes clean, screenshots not read for this hash) → `ready` / `reject` (your read) →
`cleared` (a blind player solved every problem and an independent judge read it ready and not too hard, both on this
hash). A blind fail or a judge heal sends a `ready` canvas back to `heal`. Any edit to program or spec changes the
hash and the canvas falls back to the probes and needs a new read, blind play and judge, except `serves` (USER 11-23):
the hash leaves it out, because it is lesson metadata the child never sees, so tagging a cleared canvas keeps it cleared.
A canvas without `serves` cannot be promoted; tag it at the grade it was tested at.

## Who tests (USER 2026-11-22)

The user's play was the promotion gate and it did not scale: 155 canvases read ready, 7 promoted, no vote recorded.
The user's feedback from plays is mostly usability and age fit ("this is very hard" for the grade). So the play is
replaced by three checks that look for that, and the user audits a sample:

1. **Age-fit probes** (code, in every sweep): phases and kinds of move in the known solution (ten copies of one drag are one phase), words in the ask, kinds
   of control on the first screen, and whether the proof still passes when every drag lands off its mark. Budgets by
   the youngest grade served: `AGE_BUDGET` in `canvasProbes.ts`.
2. **A blind player** (a fresh subagent per canvas): sees only what `--blind` prints. It plays each problem as a
   child of the youngest grade served, with at most 3 Checks, and reports solved, actions, wrong tries, fit and what
   that child would struggle with. Where a problem has a said question, it first answers that question blind (below).
3. **An independent judge** (a fresh subagent that did not write or heal the canvas): reads the spec, the program,
   the screenshots, the probe findings and the blind report against the bar in `/canvas-primitive`, and gives a
   verdict and an age fit.

`cleared` canvases are promoted with `--promote-cleared --yes`. The user plays about 1 in 10 cleared canvases, every
canvas with a new kind of interaction, and any the judge and the blind player disagree on. A canvas the user votes
down after it was cleared is a miss by this framework: add or tune a probe or a budget so that fault is caught for
every canvas (`feedback_close-findings-at-class`), and say which in the report. The author never judges its own canvas.

## The probes (code, `service/agent-kit/canvas/canvasProbes.ts`)

| Probe | Severity | What it means |
|---|---|---|
| gate | blocking | `canvas-check` failed: compile, rest, proof, miss, params read, distinct first screens, asks |
| compile, monkey-errors | blocking | The program throws under some input a child can give |
| verdict-words | blocking | The proof's end says correct / well done / try again and the miss's does not |
| tap-all | major | Tapping every control once meets the goal |
| monkey | major at ≥ 50% of 8 runs, minor below | Random taps and drags meet the goal; a minor hit means read how wide the goal's tolerance is |
| verdict-colour | major | A green only the proof's end draws: check the proof screenshot for a success colour |
| overflow | major | Wider than the 720px stage |
| height | minor over 640px, major over 760px | The frame grows to fit, so a tall stage scrolls the lesson |
| small-text | major under 11px, minor under 11.5px | 12px written in a viewBox slightly wider than the stage draws at 11.9px, which is fine |
| overlap, off-stage | major | Words covering words, things past the stage edge |
| touch-target | major under 32px, minor under 44px | Something the child taps or grabs is too small |
| control-overlap | minor, at rest | Two controls' boxes cover each other, so a tap can land on the wrong one. Fine for a pile of identical units or two wire ends on one terminal; a fault for two different buttons (pizza-share's −/+ before its heal) |
| no-controls | major | Nothing at rest has a pointer/grab cursor, a button or an input |
| stage-colour | minor | The first painted rect outside `<defs>` is not `#0f172a`. A world that fills the picture (a field, a room, a map) is fine: say so in the read |
| dim-text | minor | Words under 3:1 contrast on what is drawn behind them (the topmost filled SVG shape under the word, or the nearest HTML background) |
| age-phases, age-moves | minor (not calibrated: three approved K-1 canvases go over; the judge weighs it) | The known solution switches kinds of move more often, or uses more kinds of move, than a child of the youngest grade served can hold. Split the problem, cut a step, or raise the grades in `serves` |
| age-ask | same | The ask is too many words for the band. Shorten it; never move the how into the caption |
| age-controls | same | Too many kinds of control on the first screen. Hide what this problem does not use |
| age-precision | minor | A drag that onto a named place that lands 12-20px off its mark (by band) fails. Widen the drop zone or snap to the nearest place |

A probe is a fact, not a verdict. A major finding can be wrong for a canvas (a monkey hit on a 2-choice toggle the
ladder later removes; a verdict colour that is the child's own emerald wire). Then say so in the read's notes and
record `--verdict=ready`; do not change the probe for one canvas. If the same false positive shows on three or more
canvases, fix the probe in `canvasProbes.ts` (that is the class, `feedback_close-findings-at-class`).

## The loop

### 1. Sweep

Run the script for the argument's specs. For more than 3, background it and work the first finished rows while it
runs (the ledger is written after each canvas).

### Batches (`all`, `pilot`, or more than ~8 canvases)

Reading every screenshot of 50 canvases does not fit one context. Split the canvases into batches of about 11 and give
each to a subagent (5 in parallel worked on 11-15). Each brief: read this skill and the bar, the batch's ids with
status and tier, the commands, and the hard rules (library canvases get no restyle; never edit the scripts, probes,
`stage.ts`, `library/` or `votes.jsonl`; no model calls; no commits; touch only the batch's spec folders, since other
sessions share the checkout). Ask for a table back plus the probe false positives it saw. Then:

- Check the heals yourself: open the proof and miss screenshots of every canvas a subagent rewrote, and read any goal
  it changed (tightened or loosened) against the objective.
- Fix at the class any probe false positive that two or more batches report, then re-probe everything with
  `--all --no-gate` (reads survive, because a probe change does not change a canvas's hash).

### 2. Triage

Read `ledger.json`. Work order: `blocked`, then `heal`, then `read`. Library canvases (tier `library`) were approved
by the user: heal function and leaks only, never restyle, and tell the user what changed.

### 3. Read the screenshots (every `read` row)

Open `qa/canvas/specs/<id>/plays/` — `<n>-rest`, `<n>-proof`, `<n>-miss` and any `<n>-proof-<shot>` — and read
`spec.json` and `program.tsx`. Judge against the **bar in `/canvas-primitive`** (hands in the world, no
match-the-readout, no verdict before Check, the miss is a real misconception, a progression, the ask never says how,
readable, draws what the simpler activity cannot, each quantity once, a control shows only when it can act), plus:

- **It works the way a child would try.** Read the `lumina.goal` expression. If the objective allows more than one
  correct answer (any order, any equivalent grouping, either end of the line), try one other correct path with
  `--play`. A goal that is true only for the proof's exact path is a heal.
- **The look is the house look.** Compare with two `ready` or `library` canvases on the sheet: stage colour, card
  surfaces, dashed drop places, word sizes, accent use, one Panel with title and one how-to-operate caption, no button
  row, no Reset. Drift is a heal (except on a library canvas). `canvasStyle.ts` is the written look.
- **The scene is honest.** `qa/canvas/<id>.json` holds each problem's rest, proof and miss scene. No verdict, no
  answer, no value the child cannot see.

Record the verdict with `--read` and one line of notes per problem that needed a look. `ready` only when nothing on
the bar fails.

### 3b. Blind play (every `ready` row)

Start one fresh subagent per canvas, several in parallel. The brief gives the id, the number of problems, the
youngest grade served and its age, the `--blind` command with the step format, and these rules: read nothing under
`qa/canvas/specs/`, `qa/canvas/*.json`, `qa/canvas/eval/runs/`, the ledger or `src/`; play as a thoughtful child of
that age would from the ask and the picture; at most 3 Checks a problem; no brute force, and say so when a solve came
from trial and error. It returns JSON: `{ problems: [{ n, solved, actions, wrongTries, fit, said, alsoRight, givenAway, note }], notes }`,
`fit` one of `easy | right | hard | too-hard` for the youngest grade. Record it with `--blind-result`. The blind
player passes when every problem is solved, none is `too-hard`, and every said answer checks (below).

**The blind answer (USER 2026-12-18, from Speedrun's blind solver).** A problem whose page reports `lumina.answer`
has a question the child can answer out loud, often from choices. Code already checks the key is well formed and that
the ask does not say it; nothing checked that someone who never saw the key arrives at it. The blind player is that
someone, so this costs no extra subagent and no API call. Add to the brief, word for word:

> When the `--blind` output of a problem has `say`, answer that question first, from the ask and the rest screenshot
> alone, before any step: as the child would, out loud. Write it as `said` (one of `say.choices` when it lists
> choices; otherwise the number or the few words). Then write `alsoRight`: every other answer you think is also right
> as the ask is worded (empty when only one is). Then write `givenAway`: what in the ask or on the first screen states
> the answer outright, so the child need not think (empty when nothing does; a picture the child must count, compare
> or read is the task, not a giveaway). Do not change `said` after you play: the canvas is allowed to show the answer
> once the child acts.

Never put the answer, the misrules, `spec.json` or the gate's record in the brief. `--blind-result` reads the key
from `qa/canvas/<id>.json` (or the tier entry), checks `said` in any form a child says it ("three fourths" for 3/4,
6/8 for 3/4, "Second." for second), and fails the blind play when `said` is missing, is a misrule's wrong answer (it
names the misrule), or is any other wrong answer, when `alsoRight` holds an answer the key does not accept (the
question reads two ways), or when `givenAway` is not empty. An open answer (any word that rhymes) is checked against
the library's examples only; another word, and a sentence judged on meaning, are `not-compared` and the judge reads
them. The sheet shows each said answer and its verdict.

A failed said answer is a heal in the ask or the picture: reword an ask that reads two ways, make the asked
quantity visible, remove a label that states the result. Never edit the key to match the blind answer: the program
computes it, and a key changed to fit one wrong reading is a wrong key.

A blind player is an adult model, so `solved` is weak evidence that a child can do it and strong evidence when it
fails. Read its notes for what it had to work out: an unlabelled control, a step the screen does not suggest, a wrong
try that cannot be undone. Those are heals even on a pass.

### 3c. Judge (every row with a blind result)

Start a fresh subagent that has not written, read or healed this canvas. Give it the spec folder, the screenshots,
`qa/canvas/eval/runs/<id>.json`, the blind report and the bar in `/canvas-primitive`. It answers three things: does
each bar item hold, is each problem a fair stretch for the youngest grade served (reading, steps to hold, knowledge
the screen does not give, aim, waiting, recovery from a wrong try), and what one change would help most. It returns a
verdict (`ready | heal | reject`), a fit (`right | hard | too-hard`) and notes; record them with `--judge`.

For a ladder of small canvases, give the judge the list of what each canvas needs (`LITERACY_NEEDS` in
`service/manifest/preschool-play/literacySteps.ts`) and ask one more thing: does any problem ask for two new things at
once, or for something no listed canvas taught? A yes is a split or a missing step, not a reworded ask.

When the fit is `hard` or `too-hard` and the canvas is otherwise sound, the usual heal is in the spec, not the
program: raise `serves.grades`, shorten the ask, or split a many-step problem in two.

### What the first run showed (11-22, three canvases)

- All three had been read ready by their author. Blind play and the judge found a goal that refused a correct build,
  a false simulation result, a dead control, a wrong try that looked like a tie, and grades set a year too low. None
  was visible to the gate or the probes.
- A judge's suggestion is still a change to the canvas: the gate decides. One "accept more than one spoonful" made the
  wrong attempt pass and random play solve the problem 6 of 8 times, and was reverted.
- Every heal changes the hash, so each canvas took 2-3 rounds. A round is one blind player and one judge, about
  185K subagent tokens and 3-10 minutes. Ask the judge to mark each change `must` or `should`; heal the musts, record
  the shoulds in the judge notes, and stop at 3 rounds.
- Brief the blind player and the judge for the youngest grade in `serves` after any grade change, and tell the judge a
  tutor is present and the lesson has Start over, or it marks every hard last problem as a fault.
- A blind player reads still screenshots. It cannot see motion (who finished first, grains settling), so a canvas whose
  feedback is motion needs a held frame or a wait step, and the judge reads the program for timing.

### 4. Heal (every `blocked` and `heal` row)

Fix the cause in `program.tsx` or `spec.json`, add one line per change to `spec.json` `polish[]`, record it with
`--heal`, and re-sweep that id (`--spec=<id>`). Then read again. At most **3 rounds** per canvas; after that record
`--verdict=reject` (or leave it `heal`) with the reason and queue it.

| Finding | Usual fix |
|---|---|
| gate: the proof ends unmet | Re-aim the proof from `--play`'s boxes and the failed scene; if the goal is right and the play is right, the program has a bug |
| gate: the miss meets the goal | The goal accepts a wrong answer: tighten the goal expression, never weaken the miss |
| gate: param never read | Read it in the program with a default, or drop it from the problem |
| gate: two problems share a first screen | A param changes nothing the child sees: make it show, or change the problem's structure |
| tap-all, monkey | The goal checks a state too easy to stumble into: require the quantity, not "something placed"; remove a toggle that flips the answer; or add a distractor the random path also takes |
| verdict-colour, verdict-words | Remove the colour or words that depend on the goal; the host's Check owns the verdict |
| small-text, overlap, off-stage, overflow, height | Change font sizes, positions or the viewBox; size grids to their count |
| touch-target | Enlarge the hit area (a transparent rect or circle under the shape), not the picture |
| stage-colour, house-look drift | Follow `canvasStyle.ts` (not on a library canvas) |
| the read: a goal true for one path only | Write the goal as the property of the objective (the total, the relation), not the proof's moves |

`spec.json` is git-ignored (`qa/**/*.json`), as are the ledger and runs; `program.tsx` and the tier entries in
`library/` are tracked. A heal reaches lessons through the tier entry the gate rewrites on a pass, so re-sweep with the
gate after every heal.

Never loosen `canvas-check.mjs` or a probe to pass one canvas. Never edit a `library/` or `library/pilot/` entry by
hand; `canvas-check` writes them. A heal that changes what the canvas teaches (a new task, a different action) is not a
heal: stop, report it, and route it to `/canvas-primitive`.

### 5. Hand to the user

`node scripts/canvas-eval.mjs --sheet`, then send `qa/canvas/eval/sheet.html` with SendUserFile (`display: render`).
The sheet groups every canvas by status with its screens, findings, blind result and judge notes. Promote the Cleared
group (`--promote-cleared --yes`) and name the audit sample for the user: about 1 in 10 cleared canvases, each new
kind of interaction, and each disagreement. The user plays those from the dev
panel "Canvas (agent)" saved list and votes in a lesson (thumbs up promotes through `/api/lumina/canvas/vote`). Read
`qa/canvas/votes.jsonl` at the start of the next run: a thumbs-down reason is a heal for that canvas, and a reason
that repeats across canvases is a probe or a bar item to add.

## Report

Save to `my-tutoring-app/qa/canvas/eval/report-<YYYY-MM-DD>.md` and end with:

1. A table: one row per canvas swept: id, tier, status before → after, what was healed (one line), what the user
   should look at when they play it.
2. Counts: ready / heal / reject / blocked.
3. Probe false positives seen and whether any was fixed at the class.
4. Spend: $0 (this skill calls no model). If you ran `canvas-author` for a rebuild, its spend.

## Anti-patterns

- **Calling it ready from the probes.** Probes catch what code can see. The bar's reads are yours on every hash.
- **Healing the gate.** A failing canvas is fixed in its spec or program.
- **Restyling an approved canvas.** Library canvases get function and leak fixes only.
- **Redesign under the name of heal.** A new action or task is `/canvas-primitive` work and a new play by the user.
- **Re-running unchanged canvases.** The default run skips them; `--all` is for a probe change.
