# Lumina principles (Chris's standing feedback)

Chris gives feedback on one activity, canvas, picture or lesson at a time. Each piece of feedback is a principle: it
applies to every activity, canvas, native primitive, picture, play day and tutor behaviour it fits, not only the
example he named (USER 2026-12-26: "it takes it one single direction but does not generalize").

This file is the one list. `CLAUDE.md` carries one line per principle; this file holds his words, where each applies,
how it is enforced and how far the sweep has got. Skills link here instead of restating a principle.

## How to use this file

- **Before building or polishing anything a child sees,** read the principles that apply to it and meet them. A new
  canvas, primitive or picture that breaks one is not done.
- **When Chris gives feedback,** fix the example he named, then: find the principle here (or add one, with his words
  and the date), list every other place it applies under "Applies to", and either sweep them in the same work or file
  the sweep in "Sweep" with its executor skill. Saying "fixed" about the example alone is not finished.
- **When a principle can be checked by code,** put the check in a gate (`canvas-check`, `styleNotes`, a guard test)
  and name it under "Enforced by". A rule that is only written down drifts.
- **Measure with `my-tutoring-app/scripts/principles-scan.mjs`** (free) before and after a sweep; add a pattern there when a
  principle gains one.
- **Sweep status is state, not history.** Keep each "Sweep" line to what is still open and what owns it.

## The principles

### 1. The child acts; watching alone teaches little

> "when the student sees but doesn't act they don't get much value from it" (12-18). Life Cycle Sequencer: "is the
> current primitive the best way to generalize teaching these biology concepts?" (12-26)

- **Rule:** every screen gives the child something to do that is the idea itself. A picture, film or explanation leads
  into an act (place, build, choose, say) within the same activity. An activity whose only task is ordering or picking
  written cards is a candidate for a canvas where the child's choices change the world.
- **Applies to:** media player, concept cards, flashcards, How It Works, profiles (machine, organism, species),
  sequencers, timelines, vocabulary explorers, every AI-filled primitive whose task is recall of text it shows.
- **Enforced by:** canvas bar 1 "Hands in the world" (`/canvas-primitive`); nothing for native primitives yet.
- **Sweep:** media player done (PR 221, film hides while the child answers). Life cycle moved to canvases (Tadpole to
  Frog, Babies Grow Up). Open: list the native primitives whose only act is reading and card-picking, and decide for each
  "becomes a canvas", "add an act" or "keep as fallback" (`/curriculum-lumina-audit` style table, then `/canvas-backlog`).

### 2. No needless Check button

> "quite obnoxious we need to click Check every time" (12-15); "'press check to see if you are correct' not a fan of how
> we always need to do this on canvas primitives" (12-19)

- **Rule:** when the child's action finishes the task (the last piece placed, the right count reached, a choice
  tapped), the activity judges itself and moves on. A Check button stays only where the child decides when they are
  done (an open build, typed or drawn work they may still change), and even there it is a big, obvious "I'm done".
  Wrong tries are never judged automatically.
- **Applies to:** every canvas (all ages), and every native primitive, preschool first.
- **Enforced by:** `AgentCanvas` `autoCheck` (default on; preschool hides the button); for native primitives the shared
  hook `hooks/useCheckWhenDone.ts` (a one-tap answer checks at once; a finished build that is right checks itself after
  0.6 s; a wrong one waits for Check), and the journey sweep (`journeySweep.test.tsx`), which fails when a scripted play
  presses a Check that is gone. Counted by
  `scripts/principles-scan.mjs` (principle 2).
- **Sweep:** canvases done (PR 27). Native primitives, 12-26: every item that is one tapped choice now checks itself
  with no button in Race Track, Energy of Reactions, Gas Laws, Sound Waves, pH, Reaction Lab, Mixing and Dissolving,
  Equation Balancer, Mission Planner, Rocket Builder, Orbit Mechanics, Telescope, Planetary Explorer, Light and Shadow,
  Calendar, Spatial Path, Vocabulary, Timeline, How It Works, Construction Sequence, Propulsion, Flight Forces, Vehicle
  Comparison, Transport Challenge, Equation Workspace, Equation Builder (number and true/false), Media Player (readers
  too), Comparison Panel, Formula Card, Feature Exhibit, multiple choice and true/false problems, and the deep-dive and
  passage-studio question blocks. Builds in Vocabulary, Timeline, How It Works, Construction, Flight, Vehicle and
  Equation Balancer check themselves when right. Open (scan now counts
  `action="check"` too: `--list=2`): one-tap modes still behind a Check in Time Sequencer, Coin Counter, Pattern
  Builder, Histogram, Angle Workshop, Fraction Bar, Story Map, Context Clues, World Globe and the physics claim steps
  (Buoyancy, Volcano, Circuit, Marble Run); then builds with a code key that could check themselves when right (Number
  Line, Hundreds Chart, Base Ten, Ten Frame family, Shape Builder). Typed, drawn and open work keeps its button.

### 3. Never block a tap

> "we cant click the button, it feels like its blocking progress? can you fix to always allow a click?" (12-13)

- **Rule:** anything the child can answer with is tappable at any time, including while the tutor is talking or a
  judge is thinking. A slow or failed judge never holds the lesson; the tap counts on its own.
- **Applies to:** knowledge check (fixed, PR 25), every native primitive with choices, canvases, play-day navigation,
  voice canvases (every word a child can say also has a picture to tap).
- **Enforced by:** canvas contract (voice canvases need a tap path). Next challenge and Try again on every workspace
  (`LiveRuntimeSurface`) are never disabled while the tutor talks; pressing one cuts the tutor off. `checkFetch` aborts
  any answer check after 20 s (`CHECK_TIMEOUT_MS`), so a slow judge cannot hold the lesson. The scan's rule 3 also
  matches `isAudioPlaying` and `tutorAudible`.
- **Sweep:** done 12-26: the Next/Try again block (the one Chris hit), Reading Repair's "I'm done checking" during a
  tip. Left on purpose: Letter Workshop, Practice Problem and Theme Statement disable Check only while their own judge
  reads the same work (bounded now), and Reading Repair's mic waits for a spoken tip to end (it would record the
  tutor). Open: controls disabled on `loading` that the scan does not catch.

### 4. Scaffold in small steps

> "first click, then click and hold, then click, hold drag. it should be like filling a bar. scaffolding is the key here"
> (12-14); "you did the one area i suggested but you didnt take the design theme into account? please consider what this
> ladder means for all other lessons" (12-14); "this canvas could likely produce 5-10 different smaller step canvases"
> (12-21); "dont put too much range into 1 canvas" (12-22)

- **Rule:** one new idea per canvas, and one new hand skill at a time (tap, hold, hold and move, drag to a big place,
  drag and aim, draw). A large leap becomes several canvases on a ladder. The help lever is the next smaller step.
- **Applies to:** every preschool and kindergarten canvas, every literacy and maths ladder, native primitives' support
  tiers, and the order of play days.
- **Enforced by:** "A ladder of small canvases" in `/canvas-primitive`; `LITERACY_NEEDS` and `playSessions.test.ts`;
  the "Hands and lines" row of `qa/canvas/ladder/PRESCHOOL_LADDER.md`.
- **Sweep:** preschool hands ladder and literacy ladder built. Open: check that every play-day canvas asks only for hand
  skills an earlier day taught (the same rule `LITERACY_NEEDS` applies to letters), and that maths and science ladders
  follow the one-idea rule.

### 5. Fit the real child

> "bedtime bear is exactly the right level of complexity for day 1" (12-13); "sonnet assumed too much capability of the
> student" (12-22)

- **Rule:** design for a 3, 4 or 5 year old who cannot read yet and is still learning the mouse or the tablet. Print
  only words an earlier day taught; every word that matters is heard or drawn. Bedtime Bear is the bar for day 1.
- **Applies to:** every canvas and primitive served below grade 1, every tutor line, every spec handed to a model.
- **Enforced by:** `playSessions.test.ts` (taught letters and words), `/eval-test reader-fit`.
- **Sweep:** open: hand Bedtime Bear to every canvas author as the day-1 reference, and when a model writes a spec or
  canvas, state the child's reading and hand skills in the prompt.

### 6. Judge through the established pathway

> "did we use the tutor + decisions api or did we use some hardcoded audio parser?" (12-13); "i feel like we need to
> trust the established pathway here" (12-13); "make sure you test each boss mode, not just each canvas" (12-22)

- **Rule:** spoken answers are judged by the live tutor and the decisions model through the boss modes, never by a
  canvas's own volume thresholds or word matching. Testing proves a boss mode once, well; it does not re-test every
  canvas that uses it.
- **Applies to:** every voice canvas, every native primitive that hears the child, letter and sound canvases.
- **Enforced by:** `lumina.answer` and the literacy answer forms (`canvasLiteracy.ts`); boss framework
  (`/review-live-wiring`).
- **Sweep:** Soft Voice, Big Voice moved to the decisions model (PR 26). Open: `principles-scan.mjs --list=6` finds only
  Soft Voice, Big Voice still reading the mic level on the page; confirm it only shows the level and never decides.

### 7. One Lumina look, chosen by what is being taught

> "too cartoonish? some of my sons favorite examples are realistic trains and excavators" (12-22); "notice how you have
> blended flat 2d scene with 3d renders... either make the scene look faux-3d with 3d renders or enhanced 2d" (12-23);
> "these look cursed... the fake shadows" (12-23); "sometimes you need photorealistic, sometimes you need like an
> architectural drawing, and sometimes you want it to be animated. We don't have a coherent theme" (12-23); "theme
> doesnt look 100% lumina yet?" (12-26, Tadpole to Frog)

- **Rule:** one look across Lumina (the night look in `service/pictures/look.ts` and `/draw-picture`), with the kind of
  picture chosen by the teaching goal: the real thing for machines, animals and places a child loves; a technical or
  cut-away view for how something works; a character only for stories. One scene never mixes flat shapes with modelled
  drawings. No emoji where a drawing exists. Real things are drawn from real measurements, never as toys.
- **Applies to:** every canvas (new ones included), every native primitive's pictures, picture library, generated
  images, scenery, play-day screens.
- **Enforced by:** `CANVAS_STYLE` and `styleNotes` (advisory); `/draw-picture` blind naming.
- **Sweep:** library restyled, 277 activities moved, toy machines replaced (PR 206), whole-body children (PR 205), day
  sky (PR 203). Open: a new canvas can still reach Chris off-look (Tadpole to Frog, 12-26), so every new or changed
  canvas is compared with an approved one (Digger Scoops, Biscuits for the Dog) before it is shown. 194
  native primitive files contain emoji (`principles-scan.mjs --list=7`); audit which are pictures of things and swap
  those for library drawings.

### 8. Use the picture library wherever a picture appears

> "custom assets well-integrated into lumina are massively better than default emoji images" (12-23); "make both
> canvas + primitives use this content" (12-23); "Find other primitives that benefit from the media library?" (12-26)

- **Rule:** any activity that shows a thing shows the library's drawing of it, moving where movement helps and still
  where the child is counting or choosing. A generated image is made only when no drawing fits, and is kept.
- **Applies to:** every native primitive with pictures, knowledge check, media player, profiles, sorters, food webs.
- **Enforced by:** `things.test.ts` for canvases. Nothing for native primitives.
- **Sweep:** canvases, media player (PR 221) and knowledge check for excavators (PR 220) done. Open, in order: knowledge
  check for every topic the library covers, Machine/Organism/Species profiles, Classification Sorter, Food Web Builder.

### 9. Records say what really happened

> "we log in the backend 'agent canvas' instead of what the canvas actually was, fix that?" (12-13)

- **Rule:** every saved result names the real activity, the real child and the real curriculum link. Never a generic
  name, never credit matched by similar wording.
- **Applies to:** canvases, play days, native primitives, the learner profile and the child agent.
- **Enforced by:** PR 28 (canvas names), PR 215 (child id), PR 217 and 218 (real links for letter names and sounds).
- **Sweep:** open: links for the other play-day subjects (owned by the child-agent thread).

### 10. Pip sounds like Cookie for Bear

> "voice still too low-beat? lean in on shimmer, re-run tests with different instructions copying 'Cookie for Bear'
> instructions" (12-23); the opening "can you tell me about how the robot looks?" (12-22)

- **Rule:** upbeat, short turns, the activity starts at once; no talking about itself, no open "tell me about" openers.
- **Applies to:** every tutor instruction set (`backend/app/services/tutor_instructions.py`), every canvas and
  primitive's tutor card.
- **Sweep:** open: compare every card's opening with Cookie for Bear's and shorten the ones that differ.

## How the work runs (process principles)

- **Go wide once a direction is approved.** "i think you are dreaming too small... not just like 4 at a time" (12-24);
  "be bolder" (12-26). Pilot one, show Chris, then sweep everything it fits across several threads in parallel. The
  pilot-then-sweep rule in `CLAUDE.md` still holds: show the pilot before spreading (the 70 canvases of fake-shadow
  props, 12-23).
- **Decide what you can.** "Did you need to ask me that, or can you just handle these types of questions?" (12-12). Ask
  Chris only about his goals and about steps that cannot be undone.
- **Keep threads busy.** Idle threads with open work are a failure (12-12, 12-21, 12-22).
- **Cheapest model that does the job.** "thats an expensive frontier model lol go down a tier or two" (12-23). Opus 5.6
  only in threads where drawing or animation is the work; Opus 5.5 otherwise (12-26).
- **Keep coverage whole.** "make sure you have reviewed /curriculum skill... so that we dont inadvertently remove full
  alphabet coverage" (12-21). A retire or split keeps every subskill served.
