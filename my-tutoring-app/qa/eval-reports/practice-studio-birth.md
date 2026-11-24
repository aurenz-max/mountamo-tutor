# practice-studio birth (2026-11-08)

**What:** the first general agent primitive. One catalog entry, one eval mode (`practice`). An author agent assembles each
item for the lesson objective from shared kit capabilities and revises it after seeing it the way a child will.

**User rulings (11-08):** eval mode means a capability the agent can use, not a per-primitive task; one entry, mixed only;
items stream to the child; coexist with knowledge-check, sorting-station and the sequencers, bench later.

## Built

| Piece | File | Owns |
|---|---|---|
| Answer surfaces | `service/agent-kit/surfaces.ts` | choose / categorize / order: structure, scoring, misses, code shortcut checks, difficulty from structure, shown order that never gives the answer |
| Displays | `service/agent-kit/displays.ts` | agent SVG (sanitized), code-drawn bar graph and number line, table, text |
| Look | `service/agent-kit/look.ts` | screenshot in headless Chromium, blind solve from the screenshot, problems in sentences (falls back to words with no browser) |
| Item loop | `service/agent-kit/itemLoop.ts` | one call writes the set; each item looked at and revised in parallel (2 rounds, 140 s); kit-built help (adds a display) and simplify (removes cards, must be easier) levers |
| Primitive | `primitives/visual-primitives/core/practice-studio/` | component, card (TAP_ONE, 3 misses), tap boss, scene |
| Author | `service/core/practice-studio/agent-practice-studio.ts` | the lesson around the kit: objective, grade, scope, remediation focus, tier plan |
| Tester | `components/PracticeStudioTester.tsx` | generate, reviewer view with key and loop record, play offline or Live |

Registered: types, primitiveRegistry, catalog core, coreGenerators, evaluation metrics, activityContract, liveJourneySpec,
backend prior (`practice` 0.5), dev panel, guard lists.

## Verified

- `npm run test:primitive -- practice-studio`: 759/759 plus the journey sweep on both saved payloads.
- Kit tests 18/18 (`surfaces.test.ts`); `typecheck:lumina` 0; full tsc: no errors in new or touched files.
- Real generations (`save_payload.py`): G2 bar graphs (111 s, 4/4 items, 1 item revised twice); G1 Monarch (175 s, 4/4, 5 revisions).
- Browser: the tester in headless Chrome with a saved payload: bar graph and agent SVG cards render; a wrong choice shows its misconception hint.

## Open

1. Item streaming (needs the lesson pipeline to carry a component's data before exhibit-complete).
2. Difficulty: computed band reads a G2 easy put-together as medium; agent "hard" items read medium. Calibrate against user ratings.
3. Monarch request ran past the 180 s probe timeout twice before the 140 s budget fix; re-measure.
4. Miss hints could describe the right option (Monarch item 1); prompt rule added, not yet re-run.
5. No Chromium on a production host: the look falls back to words.
6. Not run: `/eval-test`, Live sample (user).

## 11-23: queue items 1-5 closed in the kit

- 1: `buildSurfaceLevers` refuses a help or simplify whose words or text display state the answer (`statesAnswer`), a help that only adds a text display, and a missing help or simplify. A miss hint that names the right answer is a shortcut.
- 2, 3: `draftNotes` sends refused levers and a computed band off the requested tier back in the revise round. The tier is the lesson's, not the author's label. Neither drops an item.
- 4: the solver gets one retry; `false_fact` blocks; a card, order, sort or point key with no successful solve blocks; `run.look.unread` counts failed solves.
- 5: choose items over a bar graph, picture graph or chart declare `asks {op, of}`; code works out the answer, checks the key card states it, and scores difference and sum as an extra step. A worked-out prompt with no `asks` is blocked.
- Studio plans: the new help rule refused all 12 plan helps (text equations). Each now adds the same model, run, as a drawn worked step.
- Tests: `agent-kit/reviewGaps.test.ts`; kit, studio and deep-dive 342/342; `test:primitive` practice-studio 763 and deep-dive 777; `typecheck:lumina` 0.
- Real run (`practice-studio.practice-review-gaps.json`, G2 bar graphs, $0.07, 138 s): 4/4 kept, but **0 revise rounds**. The first write took 120 s (13K thinking tokens), so the 140 s budget left no time to send anything back: 2 tier misses and 1 refused simplify shipped as notes. All 4 items were `set` (item 7, variety). **Next:** the live loop ships first drafts until the write is faster or the budget longer; studio plans (written offline) avoid the budget entirely.

## 11-23: studio plans serve lessons (the canvas path)

- USER: match plans the way canvases are matched, for parsimony. `practiceCandidates` (`agent-canvas/canvasCandidates.ts`) puts the plans of the lesson grade into the same flash-lite call as the canvases; the curator sees each match as `plan:<id>` (`withCanvasOffers`), and `applyCanvasPicks` makes the pick practice-studio with `config.plan`. A canvas matched to the same objective comes first. The generator only fills a named plan; one that fails its checks falls back to the live author. The first version (a second matcher inside the generator, `planMatch.ts`) is removed.
- Tests: `agent-canvas/planOffers.test.ts`; agent-canvas, practice-studio and manifest tests 229; `test:primitive` practice-studio 763, agent-canvas 772; `typecheck:lumina` 0.
- Real manifest runs (`node scripts/canvas-manifest-bench.mjs --extra=plans`, `qa/canvas/bench/manifest-2026-11-24-00-02.json`): stream-settle and truck-trips offered and placed on their objectives; on lever-lift's objective the `lever-trade` canvas also matched and was placed, as the rule says. Tester: the drawn help shows the lever run at its start (9 against 20, No).
- Open: a plan's tiers are fixed (easy, medium, medium, hard) and ignore `config.difficulty`; code scores step 1 and step 4 medium. Next: more plans (`/practice-studio`) and a studio eval like `/canvas-eval`.

## 11-23: three new plans

- `save-for-it` (G3, two-step money: start + weekly saving, then a weekly spend), `pattern-steps` (G4, a number pattern from a rule: step n = start + add x (n - 1), then the rule run backwards), `rain-graph` (G3, scaled bar graph: draw a bar, how many more read with `asks`, make a gap, find a missing part of a total). Each was picked where no G3-5 canvas exists; predict keys differ on every problem and are worked out by code (`studioPlan.test.ts`).
- Gate: the drawn-help and lever rules passed on first write; the gate caught an unbound `grow` part in `pattern-steps` (fixed: a marker moves with it).
- Kit fix found by playing `rain-graph`: `barStep` marked every graph from 11 to 50 in 5s, so bars at 6 and 8 sat between lines. It now picks the largest step that puts every bar on a line (at most 12 lines). Kit, studio, deep-dive and agent-canvas tests 310; `test:primitive` practice-studio 763, deep-dive 777; `typecheck:lumina` 0.
- Tester (headless, by DOM): every step of all three plans right on the key, a wrong pick shows its authored hint, a wrong set is refused, each session completes. Tower scene labels were white on white (fixed).
- Bench (`--extra=plans`, `qa/canvas/bench/manifest-2026-11-24-01-09.json`): all 3 offered and placed on their own objectives; 5 of 6 plans overall (`lever-lift` loses to the `lever-trade` canvas).

## Queued by `/review-agent-primitive` (11-08)

Executor `/agent-primitive practice-studio`, in this order, unless marked. Evidence is the two saved payloads.

1. Help levers can state the answer (`buildSurfaceLevers` checks neither `says` nor a text display): 4 of 8 helps only add text, and 3 of those give the key or the whole sum. Route the item loop through the kit's lever checks; a text display does not count as drawing more.
2. Refused levers never reach the author: run the lever build inside the revise round.
3. Tier miss does not block: `difficultyOf` is never compared with the aim (4 of 8 off). Send it back in the loop. Score ignores steps: all 3 bar-graph choose items score 2.35.
4. Solver shortcuts and false facts ship as advisory (Monarch items 1 and 4); a failed solve ships with no independent check and `run.look.unread` stays 0.
5. Derived keys on code-drawn displays are not computed (`DERIVED` exempts all 3 bar-graph choose items).
6. Display wiring steps 4-5 (`displayIssues`, `displayText`) are unused; `svg` stays on the menu with no browser; help drawings are never looked at.
7. Session variety rule with a test; a decline path; `*.coverage` fixtures for the catalog's six claimed families.
8. Regenerate both saved payloads (they predate `agentDebug.run`).
9. Voice is a modality (USER 11-08: practice-studio also serves language arts and literacy). Build it in the kit (`surfaces.ts`, `itemLoop.ts`), not in this primitive: a production field per item, one pure spoken module for key and misses, and `spokenBoss` in place of `tapBoss`. Cover the literacy productions from `/agent-primitive` I11 (say the value, make any that fits, say the parts in order), not only say-the-number. A speech-only production needs its own eval mode. Remove "not for answers a learner must say" from the catalog constraints.
10. `/add-live-tutor-tools practice-studio`: the tutor is told to say a hint the scene does not carry; trim `words.special` and scene `constraints`.

Spend: probes $1.12 (11-07) plus two generations; day total $3.12 of the $5 cap at the time of the runs.
