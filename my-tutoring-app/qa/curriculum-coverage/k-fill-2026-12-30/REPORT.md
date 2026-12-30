# Kindergarten gaps filled with existing canvases, 2026-12-30

Batches 1 (math) and 2 (social studies) of the K audit (`../k-all-2026-12-30/REPORT.md`). Each skill is judged by the
audit's own rule: it counts only when working the canvas is doing the skill at kindergarten level. Same judge, by
reading files and the check's screenshots. No app AI calls, $0. Row by row: `audit.json` (the audit with the new verdicts;
a changed row keeps its old verdict under `before`, a skill sent back carries `sentBack`).

## Score against the baseline

| Subject | Skills | Canvas teaches it, before | after | Canvas, partly, after | Any activity teaches it, before | after |
|---|---|---|---|---|---|---|
| Math | 166 | 55 (33%) | 88 (53%) | 50 | 119 (72%) | 127 (77%) |
| Social studies | 159 | 48 (30%) | 54 (34%) | 50 | 58 (36%) | 64 (40%) |
| Language arts | 191 | 72 (38%) | 72 | 51 | 131 | 131 |
| Science | 88 | 21 (24%) | 21 | 47 | 36 | 36 |
| **All** | 604 | 196 (32%) | 235 (39%) | 198 | 344 (57%) | 358 (59%) |

39 skills now taught by a canvas, 2 more partly. 23 skills of these batches were sent back for a new canvas.

## How: a new canvas on an existing program

A lesson shows at most five problems of a canvas, in order, so a problem added to the end of an old canvas never
reaches a lesson about the new skill. Each new skill set is its own spec with its own summary, sharing the old
canvas's program (moved to `qa/canvas/programs/`, so the gate re-checks every spec that uses it). New behaviour is a
param that is off by default: every old canvas has the same problems and passes its check again, and preschool play days
(block-ruler, lion-wants-more, number-train) show what they showed. All 20 new canvases are in the pilot tier.

| New canvas | Program | Skills |
|---|---|---|
| vote-graph-questions | class-vote | MEAS001-02-C, 03-E, 09-C |
| tally-the-vote | class-vote | MEAS001-02-E, 03-C, 03-F, 09-A |
| chart-to-crate | sticker-chart | MEAS001-09-B, 09-D, 09-F |
| weather-shop-chart | sticker-chart | SS002-04-F |
| measure-and-record | block-ruler | MEAS001-04-B, 04-C, 05-B, 05-E |
| full-empty-more | cups-to-fill | MEAS001-08-A, 08-B, 08-C, 08-D (08-E partly) |
| hour-clocks | station-clocks | TIME001-03-A, 03-E, 03-F |
| clock-day | clock-shop | TIME001-03-D, 03-G, 01-C |
| stones-to-100 | stepping-stones | COUNT001-01-G |
| count-big-and-small | spread-out | COUNT001-02-C |
| teen-split | ten-and-some | COUNT001-05-E |
| more-to-ten | lion-wants-more | COUNT001-03-C |
| order-to-ten | number-train | COUNT001-03-D |
| finish-the-pattern | bead-string | PTRN001-01-C, 01-F, GEOM001-02-G |
| make-a-pattern | bead-string | PTRN001-01-D (01-G partly: the explaining is spoken) |
| seasons-change | year-wheel | SS003-02-G |
| school-year | year-wheel | SS004-03-G |
| goods-on-the-street | good-or-service | SS002-02-A |
| classroom-nature-map | map-maker | SS003-03-E |
| school-then-and-now | then-and-now | SS004-02-H |

## Sent back for a new canvas (the idea does not fit an existing one)

Math:
- MEAS001-01-B, 04-A: compare two things on a chosen attribute with the word; longer-snake and which-is-heavier each fix one attribute.
- MEAS001-01-C, 01-E: sort or order by weight or capacity.
- COUNT001-01-A: count a set, including the empty set, and pick its numeral (birthday-candles goes numeral to set).
- COUNT001-02-E: count back from 10 by taking objects away one at a time.
- COUNT001-04-F: build an order from ordinal clues (race-ribbons labels a given line).
- COUNT001-05-F: a teen number as an equation card (14 = 10 + 4).
- OPS001-01-D, 02-B: find a different pair each time and keep a record (parts-and-whole gives the split).
- OPS001-03-E: a missing number in a shown equation.

Social studies:
- SS001-01-G, SS001-03-C: who-helps needs a police officer and a crossing guard, and the picture library has no police
  officer. Draw one with /draw-picture; then these are new who-helps params, not a new canvas.
- SS002-03-F: paying a person for a job (coin-basket only buys things).
- SS002-04-A, 04-B, 04-E: lemons running out, a demand sort, a vote about a scarce toy.
- SS001-02-I: exit signs and a fire-drill route.
- SS001-05-A, SS003-02-H, SS001-01-E: community problems, use and protect a resource, whose job a chore is.
- SS003-02-F: activities and transport by weather (dress-for-the-day has only clothes).
- SS001-05-H: making a rule or a schedule.

## Not checked

Nothing here was played by a child or with the live tutor. Every new canvas passed `canvas-check` (each problem played
both ways in a browser) and the screenshots were read against the canvas bar; `/canvas-eval`'s blind player was not run.
The production finder was not run on these skills (no API spend); calibrating it against this audit is the next step.
