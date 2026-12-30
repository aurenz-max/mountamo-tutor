---
name: canvas-primitive
description: >-
  Author, polish, extend, check and promote a canvas: a small HTML+JS program a child operates (drag, place, connect,
  set, run), hosted by the `agent-canvas` primitive in a sandboxed frame with Check, sounds, the live tutor's scene and
  the evaluation record already wired. Two authors write to one spec and pass one gate: the model in the app (live,
  `authorCanvas`) and Claude Code (this skill). Use to turn a saved canvas run into a spec, to add 3-5 problems to one
  program through its params, to fix a canvas that leaks the answer or gives its own verdict, to write a new canvas for
  an objective no primitive fits, or to decide whether a canvas should become a native primitive. Not for the host
  primitive's tutor wiring (/review-live-wiring), the author loop itself (/agent-primitive), or a native React
  primitive (/primitive).
---

# Canvas primitives

> **Chris's principles** (`PRINCIPLES.md`) bind every canvas: the child acts, no needless Check, never block a tap,
> small steps, fit the real child, speech through the boss modes, one Lumina look, the picture library. Before showing a
> new or changed canvas, put its screenshots beside an approved one (`digger-scoops`, `biscuits-for-the-dog`) and fix
> what does not match.

> **Paid AI runs are the user's.** Live sessions and tutor replays are hook-blocked. `canvas-check` and
> `canvas-payload` call no model. `canvas-author` and the tester's Author button call the model (about $0.05-0.20 a run,
> metered against the daily cap): report the spend.

## What this is (USER 2026-11-10)

A canvas is a program, not content. The host (`agent-canvas`) gives every canvas the same things for free: the prompt,
Check, the verdict, sounds, the tutor's scene, and the evaluation record that reaches the student profile. So a new
interactive experience costs one program file and one spec, not a React component, types, catalog entry, generator,
card, boss and tester.

The value is the harness and the bar, not any one canvas:

- **One spec.** A folder with `program.tsx` and `spec.json` (problems, each with params, ask, goal, proof, miss).
- **One gate.** `scripts/canvas-check.mjs` plays every problem in headless Chromium with real input. No author is
  trusted: the model's run, Claude's edit and a person's edit all pass the same plays.
- **Two authors.** The model writes a canvas live from an objective (discovery, 1-4 min). Claude Code writes or polishes
  one from the same contract (this skill). A saved AI run is the first draft of a spec.
- **One host.** `core/agent-canvas/` renders any spec that passed. Nothing in it names a canvas.

A canvas with no eval-mode ladder is correct (USER 11-10): the mode `canvas` is the capability. Difficulty is carried
by the problems of a spec, in order.

## The program contract

The program is TSX defining `function Display({ params, lumina })`. No imports. React hooks and the display kit are in
scope (`service/gen-display/sdkSource.ts` is the reference: `Panel`, `Stack`, `Row`, `Formula`, `Handle`, `svgPoint`,
`Slider`, `Choice`, `Button`). It runs in `sandbox="allow-scripts"` with no network and no storage.

| The program must | Why |
|---|---|
| Read every value that varies from `params`, with a default | One program serves many problems; the gate fails a param the source never reads |
| Call `lumina.goal(met)` in an effect on every state change | This is the only key. True for every way of succeeding, false otherwise |
| Call `lumina.scene({...})` with plain facts of what is on screen | The tutor reads it. It never holds the verdict, the answer, or a value the child cannot see. When a fact is the count, numeral, word or match the child must work out, list it for the canvas in `canvasTutorFacts.ts` (`TUTOR_HIDES`), so the tutor is told only that the child finds it |
| Call `lumina.answer(value, misrules)` from the first render when the ask has ONE value a child could say | Say and show (USER 11-15): the tutor judges the said answer against it, and Check still judges the canvas. `value` is a number or a few words computed from `params`, the same whatever the child does. `misrules` (0-3) are `{ says, because }`: the wrong value a child holding one wrong rule says, and that rule in a few words. Write a fraction as the text `'3/4'` and a decimal as a number: code knows how each is said (`spokenForms`). When the ask offers words to choose from, pass them third, `lumina.answer('second', misrules, ['first', 'second', 'same'])`: the answer and every misrule are among them and the ask says every one. When any word a rule holds for is right (USER 11-29), pass the rule as the value: `lumina.answer({ any: 'rhymes', with: 'cat' }, misrules)`, `{ any: 'same-sound', at: 'first' | 'last', as: 'sun' }`, `{ any: 'kind', is: 'animal' }`, or a sentence that uses a word, `{ use: 'huge', means: 'very big', example: 'The elephant is huge.' }` (judged on meaning). Code writes the judge's words (`agent-kit/sayAny.ts`) and the gate adds the library words the rule holds for as examples (`sayAnyWords.ts`); a misrule is a word that does not fit, and the gate refuses one that does. `specs/rhyme-house` is the model. A sentence the child tells with named parts (K grammar, 12-30) is `{ tell: 'the dog', has: ['who-does' \| 'describes' \| 'and' \| 'but' \| 'question' \| 'he' \| 'she' \| 'they'], example }`; the page acts the words out as they are said, with `useHeard((text, done) => ...)` (never to meet the goal), and the gate plays that with `{ "do": "hear", "text": "the big dog runs" }`. Do not wait for `useSaid` (the credited words): a credit moves on to the next problem at once, so the page that asked never sees it (12-30). `specs/make-it-happen` is the model. Omit the call when many finished canvases are right or the answer is a placement: the canvas is then shown only. Never write the key in `spec.json`; the gate records what the page reported |
| Call `lumina.say(word)` when a tap should be heard as a word (a picture's name, for a child who cannot read it) | The host asks the live tutor to say that word once (12-11), so every word is in the tutor's voice. Letters only, 40 at most. Never say the answer or a word that sorts the picture for the child: say the name the ask needs heard |
| For letters, sounds and reading, pass the task and not a word as the answer: `lumina.answer({ sound: 'm' })`, `{ sound: 'm', of: 'moon', at?: 'middle' \| 'last' }`, `{ name: 'm' }`, `{ read: 'cat' }`; and have a letter heard with `lumina.say({ sound: 't' })` or `{ name: 't' }` (12-22) | Code writes what the tutor listens for (a held or quick sound, no added "uh"), the usual misses (the name for the sound, the first sound for the last) and the list the blind hearing chooses from (`agent-kit/canvas/canvasLiteracy.ts`). `canvas-check` prints how each said answer is heard; a yes or no, or a choice of three words, needs at least three wrong options to be heard blind, and otherwise only the tutor judges it. `programs/letter-friends.tsx` is the model |
| Use the kit's voice hooks for a canvas worked by speaking (12-12): `useVoiceHeard(voice => ...)` for how the child used their voice (soft, ordinary, loud, as the decisions model heard the turn), `useVoice()` only to draw the voice as it happens, `useHeard((text, done) => ...)` with `heardWord(text, words)` to make the world answer the words said | The frame has no mic. The host passes in the lesson's mic level and transcript, only while a hook is mounted, and shows the child it is listening (`agent-kit/canvas/canvasVoice.ts`). Principle 6 (`PRINCIPLES.md`): speech is judged through the boss modes, never on the page. Heard words may move the world, so the child sees they were heard, but never meet `lumina.goal`; the said answer goes to `lumina.answer` and the tutor judges it. The gate refuses a play where a `hear` step met the goal (`wordsIssues`, `stage.ts`); `specs/tell-puppy` is the model. A voice level never decides anything: it is flattened by the mic's gain control. Every word a child can say also has a picture to tap. The gate plays them with `{ "do": "voice", "level": 0.3, "ms": 2000 }` (about 0.25 is a soft voice, 0.8 a shout) and `{ "do": "hear", "text": "jump" }`; offline, the tester's stand-in buttons do. `specs/soft-voice-big-voice` and `specs/copy-kitty` are the models |
| Draw a character with the kit's `Buddy` and make sounds with `playNote`, `playDrum`, `playSound`, `useBeat` and `steadyTaps` (12-12) | One set of animal friends (moods: happy, sad, sleepy, surprised, scared, cross; moves: jump, spin, dance, wave, nod, shake, sleep, eat, hide) and one sound kit for every canvas, so no program draws its own bear or writes an AudioContext (`styleNotes` flags one). `specs/march-with-the-band` is the model for a beat |
| For young hands, place things with the kit's `useDragDrop` (a near miss lands in the nearest zone within reach; tap a thing, then a zone, for a child who cannot hold a drag; `onDrop` gives the point), draw with `useDraw` and judge the strokes with `shapeOf`, `crossOf` and `encloses`, and stack with `settleStack` (12-12) | Every preschool canvas wrote its own pointer code (193 of 362 specs) with no forgiveness for a near miss. The gate draws a stroke with `{ "do": "draw", "target": "#board", "path": [[0, -60], [60, 0], [0, 60]] }` (page pixels from the target's centre). Models: `specs/lunch-for-friends` (drag and tap), `specs/chalk-shapes` (drawing), `specs/tower-to-the-nest` (stacking) |
| For an open build, where the child MAKES something and many builds are right (a bridge, a house, a wall, a ramp), use the kit's `useBuild` (a bin of parts with or without a limit, a grid board, drag to place, move or give back, tap to turn, a near miss lands), `settleBlocks` (gravity: a piece stays when its middle is over what holds it) and `buildTop` (where a car can roll, which water is still open, how high it reaches) (12-17) | A slot canvas (fixed pieces into fixed places) has one right layout, so the child matches instead of designing. The goal judges what the build DOES, never one layout. Mark the spec `"build": "open"` and give each problem `"also"`: one or more other right builds as step lists; the gate plays each, requires the goal met, and requires each to end on a scene unlike the proof's, so the scene tells the tutor which build the child made. Every board cell carries an unseen `id` (`c<col>-<row>`) so plays can aim at it. `specs/river-bridge` is the model |
| For real machines, show a drawn 3D scene with the kit's `DrawnScene` (`digger-scoops`, `next-train-car`, `load-the-ship`) | `/draw-picture` makes the scene; the program runs its layers. Reuse a scene in `public/drawn-scenes/` before drawing one |
| For one real thing the child turns to see its back, top or underneath, use the kit's `Spin` | `/draw-picture` ("Things a child turns") makes more of them from the picture library |
| For one real thing whose parts or inside the child taps to hear, use the kit's `Views` with `lumina.say({ part, of })` | The things are in `things/views.json`. For a play canvas, add a row to `manifest/preschool-play/partsCanvases.ts` (which also holds every word around the picture) and run `scripts/canvas-parts.mjs`: it writes the specs, and the row puts the canvas in its play day |
| For a live 3D thing that answers the child's hand (a dog that watches the biscuit), use the kit's `Live3D` | One entry file in `qa/drawings/living/canvas/<id>.mjs` exports `mount(canvas, bytes, options)` and `file`; `node scripts/live-canvas.mjs <id>` packs it into `public/live-canvas/`. The program's state holds what counts and the 3D only shows it. Lay a real element over everything the child acts on, so plays and fingers meet the same target, and draw a flat version in `onFail`. `specs/biscuits-for-the-dog` is the model |
| Give every element the child acts on an `id` | Plays address elements by CSS selector; the shell names taps and drops for sound |
| Start with the goal unmet and never show whether the child is right | The host owns the verdict. No green line, no "Correct!", no colour that changes when the goal is met |
| Compute every shown value from state | A literal result is a leak or a bug |
| Stay 720px wide, under 640px tall, 44px touch targets, readable on #0f172a | The stage and the frame |

The host owns: prompt (`ask`), Check, verdict, Try again, Start over, sounds, tutor scene, evaluation submit.

**The look is written once** in `service/agent-kit/canvas/canvasStyle.ts` (USER 11-14): `CANVAS_STYLE` (stage, card,
line and text colours, dashed drop places, emoji objects shown through the kit's `<Drawn>`, a caption that only says how to work the controls, no
button row, no readout of the checked quantity), `CANVAS_MANIPULATIVES` (USER 11-28: how counters, ten frames, base
ten blocks, number lines, clocks, coins, arrays, graphs and fraction shapes are drawn, and that a counted amount is
drawn as that many things, never a number in a box) and `CANVAS_EXAMPLE`. The model reads all three in its prompt; read them before writing or polishing a program, so
both authors draw one world. A convention that is missing is added to that file as prose, never as a component the
program must use. `styleNotes` reports misses as `style:` advisories in `canvas-check` and in the author's
write result. Do not restyle a canvas the user approved to meet it.

Two idioms that bite: draw repeated parts with render functions (`{pile(i)}`), not components declared inside
`Display` (`<Pile/>`), which remount on every render and drop CSS transitions; and size a dot grid to its count
(`repeat(min(n, 5), ...)`), or a small pile sits off-centre.

## The bar (what a canvas must meet to be played by a child)

Code-checked by `canvas-check` (blocking): compiles; runs clean; goal false at rest; scene reported; the proof ends
with the goal met; the miss ends with it unmet; every param key is read by the source; no two problems share a first
screen; each problem has its own ask; a said answer (`lumina.answer`) is one sayable value, reported at rest, unchanged
after the proof and the miss, not said by the ask, with well-formed misrules (`canvasSpoken.ts`, shared with the model
author). A spec with a `rule` (a DI canvas, `qa/canvas/DI_CANVAS_ROADMAP.md`) also needs 5 or more problems, a misrule on at least 3, and no answer three times in a row (`ruleIssues`). The check prints `said or shown: <value>` or `shown only` per problem. Advisory: a scene key that reads as a verdict (`isGoalMet`, `correct`).

Read by the author from the screenshots in `specs/<id>/plays/` (not code-checkable, so do it every time):

1. **Hands in the world.** The child's action is the idea of the objective. Buttons under a picture is a
   multiple-choice question.
2. **No match-the-readout.** If the screen shows the target beside a live copy of the same quantity ("Target 3/4",
   "Current 3/4"), the child can wiggle until they match. Keep the readout on the first problem if it teaches the
   relation; hide it behind a param on later problems, and drop it from the scene when hidden.
3. **No verdict before Check.** Look at the proof screenshot: nothing differs in colour or words from the miss
   screenshot except the child's own work.
4. **The miss is a real misconception.** Each problem's miss is the wrong attempt a child would plausibly make
   (rise and run swapped, sign dropped, the biggest of everything), not a random drag.
5. **Problems are a progression.** 3-5 problems, each changing one structural thing (a whole-number answer, then a
   fraction, then support removed, then a negative). Never the same task with new numbers only.
6. **The ask never says how.** It names the task for this grade and nothing else. The goal text is for the record.
7. **Readable.** Every label can be read in the screenshot, nothing overlaps at the edges of the stage.
8. **Draw what the simpler activity cannot.** Name the nearest simpler activity (three addends: a number bond; slope:
   rise over run read off a grid). The canvas must draw what makes this objective different from it, or it is the
   simpler activity with more steps. Two Ways (11-10) only felt right once each way was drawn as a grouping tree and
   the end showed two trees with one total.
9. **Each quantity once, one phase at a time.** Never draw the same pile, number or equation in two places (a picture
   plus a work area plus a text record of it). A task with steps shows only the current step; a finished step
   shrinks to a small marker; side-by-side comparison comes at the end.
11. **Check judges the build, not the test run (USER 11-18).** When the canvas has a test button (Pull, Push, Run),
    `lumina.goal` is computed from what the child built, so a child sure of the build can Check without testing and
    be right. Never make the goal depend on the test having been tapped. A limit on tests (`pulls: 1`) still counts:
    a build made after the last test was spent is not met.
10. **A control shows only when it can act.** A keypad while the child is choosing, or a button that does nothing in
    this step, is dimmed or hidden.

## The stages

### 1. Get a first draft

- **From the model (discovery):** dev panel "Canvas (agent)" → Author, or
  `node scripts/canvas-author.mjs --topic="..." --grade="grade 4" --objective="..."`. The run saves to
  `qa/canvas/<stamp>-<slug>.json`. The user plays it in the tester and says which ones are worth a spec.
- **From Claude (no model call):** write `qa/canvas/specs/<id>/program.tsx` and `spec.json` directly against the
  contract above and `canvasStyle.ts`. Read one existing spec's program first for the kit idioms.

### 2. Make the spec

```bash
cd "<abs>/my-tutoring-app" && node scripts/canvas-check.mjs --from=<saved run name> --id=<spec id>
```

This writes `qa/canvas/specs/<id>/program.tsx` (the saved source) and `spec.json` with the run's one problem.

### 3. Polish the program against the bar

Read `program.tsx` whole and the rest and proof screenshots. Fix what the bar names: remove the program's own verdict,
move hard-coded values into `params`, add the param that removes a support, take the verdict and hidden values out of
the scene. Record each change in `spec.json` `polish[]` in one line. Do not restyle a canvas the user approved.

### 4. Add problems

Add 2-4 problems to `spec.json`. Each needs `params`, its own `ask` and `goal`, a `proof` and a `miss`
(`PlayStep[]`: `click`/`drag` with a CSS `target` and `to` or `dx`/`dy` in page pixels, `set` with a kit control's
`label` and `value`, `press`, `wait`). Negative `dy` is up. Add `"shot": "<name>"` to the step that ends each
phase of the proof; the check saves `<n>-proof-<name>.png` so the screens between rest and the end are read too
(advisory when a proof has more than 6 steps and none). Aim drags from the run's reported scene, not by guessing:
the check prints the scene a failed proof ended in.

**A session arc that works (USER 11-28, from the studio plans):** set up the model on an easy case; then a case where
the child says the answer before acting (`lumina.answer`, with the wrong rules a child holds as misrules); then the
same case acted out on the canvas; then a harder case that moves the unknown or removes a support. Use it when it
fits the objective; bar 5 (one structural change per problem) still rules.

**A ladder of small canvases (USER 12-22: "don't put too much range into 1 canvas").** When a skill has a large leap in
it, write several canvases, not one long one:

- Name the canvas's one new idea in the first line of `polish`, and what earlier canvas taught everything else it asks
  for. For letters, sounds and reading that list is code: add the canvas to `LITERACY_NEEDS`
  (`service/manifest/preschool-play/literacySteps.ts`), and the test keeps it on a later play day than what it needs.
- The same holds for ideas outside letters (USER 12-26, PRINCIPLES.md 4 and 5): a colour's name, the biggest of three,
  top and bottom, how many, giving a number, one for each, more or fewer, a fair share. Each has its teaching canvas in
  `service/manifest/preschool-play/playIdeas.ts`, and `playIdeas.test.ts` fails a play canvas whose ask uses one before
  the day that teaches it (a hands canvas on day 5 asked for "two spots" before giving a number was taught). It also
  holds the move each canvas declares to the steps its proof takes, and every ask to Bedtime Bear's length: nine words
  at age 3, twelve at age 4. Bedtime Bear (`specs/bedtime-bear`) is the bar for day 1: one hand action, nothing to
  read, three things to choose from, targets of 80 px or more.
- A preschooler never sees the Panel's `title` and `caption`: a play day's page hides them (`displayDocument`'s
  `bare`). Every word that matters is in the spoken ask or drawn.
- Two new things in one problem is a split, not a harder problem. At this age three letters, three words or one kind of
  pencil stroke is a whole canvas.
- The help lever is the next smaller step (hear it slower, a picture for the letter), never a longer explanation.
- Canvases of one ladder share one program in `qa/canvas/programs/<name>.tsx`; each spec names it with
  `"program": "../../programs/<name>.tsx"`, and a change to it re-checks every spec that does.
- A play day shows 4 problems of a canvas, problems 1 to 4 on a first meeting. Put the one that matters most among them.
- Print only letters and words an earlier day taught (`playSessions.test.ts` reads every one). A word the child cannot
  read yet turns the canvas into guessing.
- Move the right answer's place from canvas to canvas as well as from problem to problem: 22 canvases of the first ladder
  all went right, middle, left. And play the help by ear: a help that says the word which decides the picture is the answer.

Code or the author picks the values, never a schema model: a model-picked value can be unreachable on the canvas, and
only a play proves it is not. Flash is for wording when a problem needs a story.

### 4b. Practice capabilities (USER 11-23; each optional, so an older spec is unchanged)

A canvas can carry an objective's Apply step, with what `practice-studio` had. All three are written in `spec.json`,
played by the gate, and ruled by `service/agent-kit/canvas/canvasPractice.ts`. `specs/party-chairs` and
`specs/egg-orders` are the models.

- **Difficulty.** Add `"demand": { "support": "shown | partial | none", "case": "familiar | varied | tempting | reversed" }`
  to a problem. `support` is how much of the structure the rule works on is drawn; `case` is whether this is the taught
  case, one that looks different, one where a neighbouring rule fits the screen, or the task run backwards. Code
  scores those two facts and the actions of the proof it ran, and writes `difficulty: { band, score, reasons }` on the
  problem. Never write a score. The check prints `[medium 1.8]` per problem; the record carries it per problem
  (`AgentCanvasMetrics.problemDifficulty`).
- **Levers.** Add `"levers": [{ "kind": "help" | "simplify", "when", "says", "params": { <only the params that change> } }]`
  to a problem: at most 2 helps and 1 simplify. A help is the same problem with a support turned on (a param the
  program already reads); the gate refuses one whose first screen is unchanged, whose said answer differs, or that the
  problem's own proof and miss no longer hold on. A simplify is a simpler problem of the same program: give it its own
  `ask`, `demand`, `proof` and `miss`; the gate refuses one that is not lower by the computed difficulty. `says` never
  names the answer. Screens: `plays/<n>-help-1-rest.png`, `<n>-simplify-2-rest.png`.
- **Explain.** A problem with `"teach": { "character", "holds", "idea", "presses" }` (the kit's teach surface) is said to
  a character who holds the wrong idea, with the canvas on screen and no Check. It needs no proof or miss. `holds` is
  the canvas's own miss; `idea` is one proposition in 4-16 words that the ask, the presses and the first screen do not
  say. A lesson shows it after the built problems.
- **Apply practice.** `"practice": { "bloom": "apply", "knows": "<the rule already taught; the canvas never states it>" }`
  on the spec (a hopper entry's `bloom` and `knows`). The gate then requires 4 or more built problems, a demand on
  each, a problem with support `none`, a `tempting` or `reversed` case, a problem harder than the first, and a help
  lever on every problem with support `none`. `knows` and the bands reach the index, and the curator's line says the
  canvas is practice of that rule. The rest of the Apply bar is read from the screenshots: `/canvas-backlog`, "Apply
  practice entries".

### 4c. A misconception canvas (USER 2026-12-11; optional)

A canvas built in advance to find and fix one named misconception from the registry
(`my-tutoring-app/src/components/lumina/service/misconceptions/`). A lesson offers it to a child whose record holds that id.

- `serves.targets`: 1 or 2 registry ids. One is the norm; two only when one world separates both.
- A problem's `missId`: its recorded `miss` attempt is exactly the move that idea produces, and no other common error produces
  the same end state. Code compares the child's scene after a wrong Check with that problem's `missScene`, so the scene must
  hold the facts that tell this wrong build from any other.
- Order: the first tagged problem finds the idea (the child holding it makes that move unprompted; nothing on screen warns
  them). The middle problems make the idea fail visibly in the world. The last problem is the recheck: new values, no
  support, tagged, so a first-try pass is evidence the idea is gone.
- The gate blocks an id that is not registered, a target with fewer than 2 tagged problems, more than 5 built problems (a
  lesson shows 5, so a sixth would cut the recheck), an untagged last problem, and a tagged problem with no scene after its
  wrong attempt.
- Serving and evidence (code, no model call): `targetedOffers` in `service/core/agent-canvas/canvasCandidates.ts` offers the
  canvas when the child's record holds a target that can occur on the lesson's subskill; the host reads each Check with
  `namedEvidence` (`agent-canvas/namedMisconception.ts`). Check the whole path with `node scripts/misconception-canvas-probe.mjs`.
- First example: `qa/canvas/specs/digit-value` (`place.digit-face-value`).

### 5. Check

```bash
cd "<abs>/my-tutoring-app" && node scripts/canvas-check.mjs --spec=<spec id>
```

Free, needs Chromium (`LUMINA_CHROME_PATH` or the default playwright build). It writes three screenshots per problem
(rest, proof, miss) plus one per `shot` step, and, when everything passes, `qa/canvas/<id>.json`. Read the screenshots against the bar before calling it done. A
blocked check is fixed in the spec or the program, never by loosening the script.

Then run `/canvas-eval <id>`: it adds the function and look probes (tap-all and random-play shortcuts, small or
overlapping words, touch targets, a success colour only the proof shows), records your screenshot read, and puts the
canvas on the contact sheet the user plays from. Its blind player (a fresh subagent that never sees the spec or the
key) also answers every said question (`lumina.answer`) from the ask and the first screen, and code checks that
answer against the key the gate recorded: a wrong answer, a second right answer or an answer the screen states fails
the canvas back to heal (`/canvas-eval`, "The blind answer"). Write the ask so a stranger reaches the key.

### 6. The user plays it

The dev panel "Canvas (agent)" saved list opens `<id>` as a lesson in the real host, with the live tutor and the
evaluation record. `node scripts/canvas-payload.mjs --name=<id>` writes a journey payload. The user's play is the
promotion gate. A tutor replay on it is the user's to run.

### 7. Promote (decide, do not default)

| Signal | Route |
|---|---|
| The user approved it and it meets the bar | Promote it to the lesson library (step 8) |
| It is served often, or needs an open value space with a code-computed key, named misses, levers, or kit chrome | Build it natively with `/primitive`; the spec is the design input and its proofs and misses are the acceptance tests |
| Several canvases draw the same picture | Add that picture to the kit's displays (`/agent-primitive`), not a third copy |

### 8. Put it in the lesson library

Add `serves` to `spec.json`: `{ "grades": ["7", "8"], "subject": "MATHEMATICS", "action": ["build"], "mechanism": "slope as rise over run", "summary": "<what the learner does and the skill it shows>" }`.
`subject` is one of MATHEMATICS, LANGUAGE_ARTS, SCIENCE, SOCIAL_STUDIES. `action` is one or two of build, experiment,
place, sort, order, count, measure, predict, choose: what the child does. `mechanism` is the idea the world models, in
2-8 words. They are facts about the canvas, never a curriculum id. The gate refuses a `serves` without them;
`canvas-check.mjs --reindex` copies an edited `serves` into the tier entry and both indexes without a browser.
The summary and tags are what selection reads. Before the manifest call, `canvasCandidates.ts` filters the pool by grade in code
and one flash-lite call matches summaries to the lesson's objectives (at most 2 per objective). Each match is shown to
the curator as its own catalog entry, `canvas:<id>`, in place of the generic `agent-canvas` line; the curator's pick
becomes `agent-canvas` with `config.canvasId`, and the generator serves that canvas without choosing again. Write the
summary as the skill the child practises, not the topic: a topic-only summary matches neighbours.

Two tiers, both written only by `canvas-check`. **Both reach every lesson (USER 2026-12-29):** "the approval system is
becoming more of a roadblock... If you need more gates, do them after canvas creation but not a blocker for ones already
made." A vote only breaks a tie between two canvases that fit equally well. Any new check belongs where a canvas is made
(`canvas-check`), never between an existing canvas and a lesson. An objective also sees the grade below its own, used
only when nothing at its grade fits, and the finder reads the pool in parallel groups of 60, so a bigger library adds
calls, not wait. The finder is the only way a lesson gets a canvas: the manifest, Pulse, the plain host and the beta
tutor's own pick (`menuFor`, from what the finder matched) all go through `practiceCandidates`.

- **Pilot** (`library/pilot/`): every passing spec with `serves`, not voted yet. The pilot student (1004;
  `LUMINA_CANVAS_PILOT_STUDENTS`) is asked to vote when they finish one: thumbs up runs `--promote`
  through `/api/lumina/canvas/vote` (dev server only); thumbs down records reasons in `qa/canvas/votes.jsonl` and holds
  the canvas, out of every lesson, until `canvas-check` passes the spec again. Read `votes.jsonl` before polishing a held canvas.
- **Library** (`library/`): voted canvases. Promote by the vote, or by hand after the user has played it:

```bash
cd "<abs>/my-tutoring-app" && node scripts/canvas-check.mjs --spec=<spec id> --promote
```

`scripts/canvas-manifest-bench.mjs --ids=<spec ids>` (and `--extra=negative`) runs retrieval and the real manifest on
the objectives the canvases were built for and reports offered and placed. A lesson then gets the canvas in about a second with no browser: the generator builds one shared page and
up to five problems in the spec's order. No curriculum row names a canvas and no manifest rule is added.

Before promoting, check the catalog for a specialist primitive on the same skill. The manifest prefers a specialist
(two real manifests for a slope lesson chose `slope-triangle` and `coordinate-graph`, not the canvas), so a canvas
earns its place on objectives no primitive covers.

Verify the serve: `/api/lumina/eval-test?componentId=agent-canvas&evalMode=canvas&topic=...&grade=...&intent=...`
returns the lesson for a matching objective and an error naming the library for one that does not match.

## What is built, and what is next

| Piece | State |
|---|---|
| Host primitive, frame, sounds, tutor scene, evaluation record | Built (`core/agent-canvas/`, `agent-kit/canvas/CanvasFrame.tsx`) |
| AI author with its own plays | Built (`agent-kit/canvas/canvasAuthor.ts`) |
| Spec folder, the shared gate, several problems on one program | Built 11-10 (`scripts/canvas-check.mjs`, `canvasLesson` `problems`) |
| Pilot spec | `qa/canvas/specs/slope-two-points/` (4 problems; user play owed) |
| Library served to lessons: the generator picks a library canvas for the objective (one flash-lite call) and builds the lesson with no browser; live authoring only with `LUMINA_CANVAS_LIVE=1` | Built 11-10 (`service/core/agent-canvas/agent-canvas.ts`, `library/`) |
| Catalog description generated from the library | Built 11-10 (`catalog/core.ts` reads `CANVAS_LIBRARY`) |
| One page shared by all problems of a lesson | Built 11-10 (`AgentCanvasData.page`, `canvasPage`) |
| A pool larger than a lesson shows, so two lessons differ | NOT built: a lesson shows the first five problems in order |
| The page builder reads React and KaTeX from `node_modules` at run time | Works on the dev host; not checked on a production build |
| The AI author writing several problems itself (`add_problems`) | NOT built; the check is ready for it |
| A blind look at the screen after the wrong attempt | NOT built; the author reads the miss screenshot by hand (bar 2 and 3) |
| Levers, per-problem difficulty, explain items, Apply practice specs | Built 11-23 (stage 4b, `canvasPractice.ts`); 2 specs use them, tutor play owed. The AI author writes none of them yet |
| The child's voice in a canvas (loudness and heard words), Buddy, the sound and beat kit | Built 12-12 (`gen-display/sdkSource.ts`, `agent-kit/canvas/canvasVoice.ts`, `core/agent-canvas/LessonVoiceBridge.tsx`); 3 demo specs pass the gate. The loudness scale was set from the lesson's mic constants, not a child at a mic: a real play owed |
| Drag and drop for young hands, finger drawing with shape reading, stacking blocks; the gate's `draw` step | Built 12-12 (`gen-display/sdkSource.ts`, `kitShapes.test.ts`); 3 demo specs pass the gate |
| Pulse choosing a canvas by its problems' difficulty | NOT built: the bands are in the index and the record; nothing selects on them. A lesson passes `config.difficulty`, which only matters past 5 built problems |

## Anti-patterns

- **Trusting the author.** A spec whose problems were not played both ways by `canvas-check` is not a spec.
- **A canvas per value.** Slope 3/4 and slope 2 are two problems of one program, not two canvases.
- **Storing the page.** The spec stores the program and the problems; the page is rebuilt from source
  (`canvasLesson`), so every canvas picks up fixes to the page shell.
- **Rails in the host.** No per-canvas branch, menu or check in `AgentCanvas.tsx`, the card or the boss.
- **A canvas where a model-filled primitive exists.** A specialist whose content a model writes per topic, or one
  with an item space and a code-computed key, beats a canvas. A hand-written sim does not (USER 11-22, substitution
  queue R3): build the canvas. The backlog (`/canvas-backlog`, `qa/canvas/hopper/`) lists ideas whatever the catalog
  holds, with what exists named in each entry's `nearest`.
- **Calling it verified from the check alone.** The check proves the goal logic on the plays given. The bar's seven
  reads and the user's play are separate.

## Report

End with a table: one row per problem (params, what changed structurally, proof and miss in words, pass or fail), the
polish list, what the user should play (`<id>` in the tester), and any model spend.
