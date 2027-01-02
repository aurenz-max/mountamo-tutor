# Lumina principles (Chris's standing feedback)

Chris gives feedback on one activity, canvas, picture or lesson at a time. Each piece of feedback is a principle: it
applies to every activity, canvas, native primitive, picture, play day and tutor behaviour it fits, not only the
example he named (USER 2026-12-26: "it takes it one single direction but does not generalize").

This file is the one list for single activities, canvases, pictures and Pip's lines. `CLAUDE.md` carries one line per
principle; this file holds his words, where each applies, how it is enforced and how far the sweep has got. Skills link
here instead of restating a principle. The session as a whole (the tutor drives, one stage, real taps, building piece
by piece) and how to design a change are in `DESIGN_PRINCIPLES.md`.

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
- **Enforced by:** canvas bar 1 "Hands in the world" (`/canvas-primitive`). Counted by `scripts/principles-scan.mjs`
  (principle 1: catalog entries that record no act).
- **Sweep:** every read-or-pick native decided in `my-tutoring-app/qa/principles/the-child-acts.md` (12-26). Done:
  media player (PR 221), life cycle moved to canvases, and seven natives where the child now acts before the answer
  shows (driven in Chromium on their `/lumina/lab/` pages, 12-26): flashcard deck (answer before the card turns),
  concept cards ("which card?" round), annotated example (faded last step), species and machine profiles (size it up),
  organism card (put it home), scale spectrum (place each item). `principles-scan.mjs --list=1`: 33 before, 25 after
  (18 are drawers, ungraded by design). Lesson rule done 12-26: the catalog tags every block that records no act
  "shows only", the curator prompt says such a block is followed in the same objective by an act on the idea, and
  Lesson Bench check Q10 fails a lesson that breaks it. Two-step worked examples done 12-26: their step questions are
  now recorded, and one with no question gets one from its last move, built by code (lab `?two`). Open: build the
  seeds `leaf-kitchen`, `letter-across-time`, `two-babies-grow` (`/canvas-primitive`, needs drawing work).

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
  passage-studio question blocks; 12-26 second pass: Time Sequencer, Coin Counter, Pattern Builder, Fraction Bar,
  Histogram, Angle Workshop (relationships), Story Map (conflict type), Context Clues (clue type, printed meanings),
  and the claim and call steps in Buoyancy Harbor, Volcano Island and Circuit Workbench. Builds, sets and orders that
  check themselves when right: Vocabulary, Timeline, How It Works, Construction, Flight, Vehicle, Equation Balancer,
  Time Sequencer orders, Coin Counter make-amount, Pattern Builder rows, Fraction Bar shading, Story Map, Context Clues
  find, World Globe neighbours, Buoyancy rule sort, Volcano layers, Circuit "make it light". Left on purpose: Marble
  Run and the other free experiments ("I'm done!" while the child is still trying pegs or parts), Angle Workshop
  make_angle (a dragged ray would check itself mid-drag and give the angle away). Open (`--list=2`, 102 left, most
  typed or open): builds with a code key that could check themselves when right (Number Line, Hundreds Chart, Base
  Ten, Ten Frame family, Shape Builder). Typed, drawn and open work keeps its button.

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
- **Out loud is never the only way (12-27):** "let me click knowledge assessment please true false, not just say it".
  Wherever a step is answered aloud and the screen prints the choices, the printed choices are buttons too, checked in
  code. Done 12-27: knowledge check (True/False, word banks), decodable reader, text structure, genre explorer, word
  workout, habitat diorama, cause and effect, states of matter, periodic table compare (once the pair is ringed), word
  problem setup, compare objects, ordinal line (not while tap_marks is counting), era explorer. Left: era explorer
  lens_id (a lens tap opens it to read).
- **Sweep:** done 12-26: the Next/Try again block (the one Chris hit). Left on purpose: Letter Workshop, Practice
  Problem and Theme Statement disable Check only while their own judge reads the same work (bounded now). Open:
  controls disabled on `loading` that the scan does not catch.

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
  `playDays.test.ts` (hand moves and number steps in order); `playIdeas.test.ts` (no idea before the day that teaches it:
  colour names, biggest of three, top and bottom, how many, giving a number, one for each, more or fewer, a fair share;
  and every canvas's declared move is at least what its proof does); the "Hands and lines" row of
  `qa/canvas/ladder/PRESCHOOL_LADDER.md`.
- **Sweep:** play days done (12-26): all 161 days and 379 canvases checked; 7 ideas asked too early fixed on 6 canvases (Ladybug Spots, Wake the
  Puppy, Tell Puppy, Quick Look, Puddle Jump, Share the Grapes) and 3 move labels corrected. Open: the ideas list covers
  what an ask's words show; a canvas whose picture alone needs an idea is named by hand in `CANVAS_IDEAS`. Maths and
  science ladders above kindergarten still need the one-idea check (`/canvas-eval`).

### 5. Fit the real child

> "bedtime bear is exactly the right level of complexity for day 1" (12-13); "sonnet assumed too much capability of the
> student" (12-22)

- **Rule:** design for a 3, 4 or 5 year old who cannot read yet and is still learning the mouse or the tablet. Print
  only words an earlier day taught; every word that matters is heard or drawn. Bedtime Bear is the bar for day 1.
- **Applies to:** every canvas and primitive served below grade 1, every tutor line, every spec handed to a model.
- **Enforced by:** `playSessions.test.ts` (taught letters and words), `playIdeas.test.ts` (asks of nine words at age 3,
  twelve at age 4; a play day's page has no printed title or caption: `displayDocument` `bare`), `/eval-test reader-fit`.
  `qa/canvas/ladder/fit-screens.mjs` measures the screens (printed words, things to touch, smallest target).
  In the beta, the learner profile (`service/learner/profile.ts`: grade, the "My activity" letter tallies, curriculum
  reading mastery) and the print check (`service/learner/printCheck.ts`) leave out any piece that asks a child who cannot
  read yet to read print; `printCheck.test.ts` lists the activities that still do, and the list only shrinks (12-29).
- **Sweep:** play days done (12-26): printed titles and captions hidden for every preschool canvas, 36 long asks cut,
  every age 3 target measured at 70 px or more; Bedtime Bear's bar is written into `/canvas-primitive` for Claude Code
  authors. Open: the live author (`canvasAuthor.ts`, model-written canvases) does not yet get the child's reading and
  hand skills in its prompt.

### 6. Judge through the established pathway

> "did we use the tutor + decisions api or did we use some hardcoded audio parser?" (12-13); "i feel like we need to
> trust the established pathway here" (12-13); "make sure you test each boss mode, not just each canvas" (12-22)

- **Rule:** spoken answers are judged by the live tutor and the decisions model through the boss modes, never by a
  canvas's own volume thresholds or word matching. Testing proves a boss mode once, well; it does not re-test every
  canvas that uses it.
- **Applies to:** every voice canvas, every native primitive that hears the child, letter and sound canvases.
- **Enforced by:** `lumina.answer` and the literacy answer forms (`canvasLiteracy.ts`); boss framework
  (`/review-live-wiring`); the canvas gate refuses a play where heard words met the goal (`wordsIssues` in
  `agent-kit/canvas/stage.ts`, both authors). Heard words may move a canvas's world; they never meet `lumina.goal`.
- **Sweep:** done 12-26. Soft Voice, Big Voice moved to the decisions model (PR 26) and only draws the mic level.
  Tell Puppy, Copy Kitty and Count Out Loud no longer credit words they matched themselves; the tutor judges the said
  answer, and Tell Puppy and Copy Kitty list three wrong answers per problem so the decisions model hears them blind
  too. Reading Repair Studio, which compared two model transcripts with the print on the page, is retired: its
  read-check-fix practice is read-aloud-studio's `repair` mode (Read and Check), where the tutor judges every read and
  never names the wrong word. The Azure word judge (`useSpokenWordCapture`, `useVoiceAnswer`) is used only by the voice
  benches, by no primitive. Open: nothing known; `principles-scan.mjs --list=6` and the canvas gate catch new cases.

- **The judge of a sound hears the sound** (2027-01-02): "we need to go back to the boss mode where the tutor responds, decisions API hears
  her response, then moves forward, and we instruct the model to listen for the sound". In the beta a text model judged the transcript:
  "Mm." for mmm, "Er." for rrr and nothing for fff were all "Not quite", and OpenAI's speech detector skipped most hissed sounds. Applies to
  every spoken question with a key. `isSpokenSound` (boss.ts) marks the sounds (di-letter-sounds, letter-sound-link, cvc-speller, canvases
  with a `letterSound`). Enforced by `boss.test.ts` and `backend/tests/test_openai_live.py`. Open: Pip's voice model does not
  reliably tell lone sounds apart (real-voice test, 2027-01-02: "fff" credited for sun, a right "fff" not made out three times). What she cannot
  make out is never a miss (`PIP_NOT_SURE`), and her lines for a wrong try are the app's own, so they never hold the answer.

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
  canvas is compared with an approved one (Digger Scoops, Biscuits for the Dog) before it is shown.
  Native primitives: most emoji already go through `LuminaDrawn` (the 194 raw hits were mostly badge icons and data
  that is drawn downstream). Swapped 12-26: Pattern Builder's model, Wonder Walk's basket, Vehicle Design Studio's
  test run, Engine Explorer, the town map's place pins, the Earth and Moon slider labels; then every other file the
  scan found. Mode badges, titles, buttons and the end-of-activity summary draw their pictures through the kit's
  `LuminaIcon` (each picture is ours when the library has it, else the emoji); toasts and canvas text dropped the
  emoji. `principles-scan.mjs --list=7` is at 0 and is the check for new code.

### 8. Use the picture library wherever a picture appears

> "custom assets well-integrated into lumina are massively better than default emoji images" (12-23); "make both
> canvas + primitives use this content" (12-23); "Find other primitives that benefit from the media library?" (12-26);
> "it grabbed our picture library for arm and wheel, but i think we actually would like the capability to extract a piece
> from our excavator instead?" (12-28);
> "deep dive - migrate away from this, it looks like slop, image library only please" (12-28, of an author's drawing that
> mixed a backhoe and an excavator)

- **Rule:** any activity that shows a thing shows the library's drawing of it, moving where movement helps and still
  where the child is counting or choosing. A generated image is made only when no drawing fits, and is kept.
  The order (Chris 12-29: "the backup for picture library is generated images that get stored into our GCS bucket"): our
  drawing; else the thing's stored picture, made once by the backend in the background, kept in the bucket and found by its
  name next time (`utils/pictures.ts` `usePictureSet`, `useStoredPicture`); never a picture the lesson writer drew itself.
  The lesson never waits for one to be made. Parts are labelled or lit only on our own drawings.
  A part of a thing is shown with that thing's own part (the excavator's bucket, not a water bucket), and with where it
  belongs on the whole thing when the child has looked at it.
- **Applies to:** every native primitive with pictures, knowledge check, media player, profiles, sorters, food webs.
- **Enforced by:** `things.test.ts` for canvases; `things/pictures.guard.test.ts` (in `npm run gates`): an activity
  that asks the image model must look in the library first, or be listed there with its reason, and since 12-28 every
  server generator that asks is listed too. Deep dive and wonder walk no longer ask at all: a deep dive's author picks
  drawings from a menu of the library (`deep-dive-agent/library.ts`, `NO_MADE_PICTURES` in `blocks.ts`,
  `library.test.ts`), and a wonder walk scene is its words' drawings; the guard's "keeps the stored-picture backup" test
  holds that both still show the stored picture of a thing we have not drawn. Measured by
  `principles-scan.mjs` (principle 8). The library step for a named thing is `LuminaSubjectPicture` (one thing) or
  `useNamedDrawings` (things shown together, all or none), matched by the drawing's whole name (`drawnThingNamed`).
  Parts: `things/partPictures.test.ts` holds a picture for every named part, made from the drawing as it is now;
  `cardFaces.test.ts` holds that a card about a part shows it, `lessonPart.test.ts` that a label does, and `realParts.test.ts` that a quiz
  offers only real parts.
- **Sweep:** done 12-28: deep dive for pre-readers (Pip's walk on the library drawing, `deep-dive-agent/walk.ts`).
  12-29: deep dive for every grade (hero, figure and labelled diagram are library drawings, pins placed by code from the
  view's labels; no image model, no author SVG; a topic the library lacks, such as the water cycle or a history topic,
  gets its stored picture: the deep dive writer names the thing, `pictureWord`) and wonder walk's which-one scenes (the scene
  words' drawings, else their stored pictures; no one-off painted scene). Shared path 12-29: a word with two meanings and no
  emoji is no longer locked for a week, and why a word was refused is kept in the picture folder's `state.json`. Done before: canvases, media player (PR 221), knowledge check part questions for 29 things (machines, animals,
  plants, volcano, house, lighthouse; PR 220 and 12-26), Machine, Organism and Species profiles, Compare and
  Contrast, Comparison Panel, Classification Sorter and Food Web Builder (12-26). Open: Image Panel places labels on a
  made picture; the library views carry part positions, so a thing with views can use them (`/primitive`). Food webs
  and sorters show drawings only when every living thing has one: grass, hawk, berries and bacteria are the common
  gaps (`/draw-picture`). Parts (12-28): concept cards take them from the lesson's thing; every activity that asks by name
  shows one for "excavator bucket". A label that says only the
  part ("Bucket", "Cab") is the lesson's own machine's: `lessonPart` in `things/things.ts`, told the lesson's things by `ExhibitProvider`, so every lookup
  by name has it, and `drawnSet(emoji, labels)` for pictures chosen by emoji (sorting station, knowledge check, fact file, self checks). Quiz questions and the
  foundation explorer offer only the real parts (`service/pictures/realParts.ts`, 12-29), and code replaces a quiz question that does not. Open: the fact
  file and the media player are not told the parts (the same rule left the fact file with too few questions), so an undrawn choice there still keeps
  every choice on emoji (`/primitive`). The other 9 activities in the guard's list make scenes, not one thing.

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
- **Enforced by:** `OPEN_ACTIVITY` (`tutor_instructions.py`) writes the first turn of every activity that has no
  script of its own, at session start and at every switch; `openings.guard.test.ts` (in the local gate) refuses
  catalog text or a tutor card that asks for a greeting, a welcome or a "tell me about" opener.
- **Sweep:** done 12-26: the session-start and switch turns asked Pip to "greet the student warmly and let them know
  you're here to help"; nine catalog lines asked for a greeting or a welcome. Canvas asks already open the Cookie for
  Bear way ("X wants Y. Do Z."; none asks "tell me about"). Open: a Live session to hear the new first turn (Chris
  runs it), and the 51 preschool canvas asks over 12 words if a session shows them too long.

### 11. Teach like a teacher: teach, check, apply; never narrate

> "the live tutor goes on and on and on... she focuses a lot on the scaffolding of the lesson and the transitions but she
> doesnt open the door for self-discovery... i had to do this part myself 'which side is the factory and which is the
> warehouse'" (12-27); "a student who cant read 'read the content' is clearly part of the pedagogy and not just 'frame then
> ask' if the content itself is important... we're getting to the heart of how a real teacher would teach content" (12-27)

- **Rule:** one cycle for every screen with something to learn. Teach: one key idea at a time in Pip's own short words,
  naming the part of the picture, until every key idea is covered (never read word for word, never skip what matters).
  Check: right after each piece, one question the child answers by looking, pointing, tapping or a word or two; right gets
  one line of why, wrong gets the piece taught again another way. Apply: the activity's own task or check is where the
  child shows mastery, with Pip helping only when stuck. Never more than two short sentences before the child's turn; no
  activity names, transition talk or recaps. Pip reads words out only when the child asks ("Read to me") or reading is the
  task. A child who reads reads the piece; Pip asks.
- **Applies to:** every tutor instruction set, the shared doctrine (`adapterContract.ts`), every tutor card, catalog
  tutoring text and cue a primitive sends.
- **Enforced by:** `TEACHING` rules 3 to 5 and `OPEN_ACTIVITY` (`tutor_instructions.py`), `frameThenAsk.guard.test.ts` (in
  the local gate). Measure a session with `node scripts/tutor-talk.mjs <session.jsonl>` (free); baseline 12-27: Pip 53% of
  the session, one child turn.
- **Sweep:** done 12-27: shared rules, doctrine, deep dive sections and key facts, opening screen, how-it-works, comparison
  panel, foundation explorer. Open: concept card grid and media player checks (the guard's not-yet-swept list), flashcard
  deck, quiz items written for readers ("Read the definition box", blanks read as "hmm"), and the hand-written cues of other
  primitives (the shared rule already tells Pip to teach in pieces when a cue says read word for word). Chris runs a Live
  lesson (trash trucks) to hear it.

### 12. Something real on the board at once

> "we should be able to pretty quickly get some content up on the screen, why is that not happening?" (12-28)

- **Rule:** while a lesson is being made, the child sees and taps something of the lesson's own (our drawing with its
  parts, things to count), and Pip teaches from it. Never a bare spinner. Quick pieces first; a slow, model-written
  one is only built ahead, and a piece that fails is replaced, not waited for.
- **Applies to:** the beta tutor, and every place a child waits for generated content.
- **Enforced by:** `service/director/beta/board.test.ts`; `SLOW_TO_BUILD` in `beta/pieces.ts`.
- **Sweep:** beta tutor done 12-28. Open: today's lesson mode and the interactive session still open on a loading
  screen (owner: lesson-director work, `components/director/`).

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
