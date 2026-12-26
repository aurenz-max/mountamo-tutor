# Principle 1 sweep: activities where the child only reads or picks cards

PRINCIPLES.md principle 1: every screen gives the child something to do that is the idea itself. This file decides,
for every native primitive whose only act is reading, flipping or picking written cards, what happens to it. Made
2026-12-26 from a read of all 280 catalog entries (affordances, evaluation, boss wiring, descriptions) and the
components named below. Measured by `node scripts/principles-scan.mjs --list=1` (catalog entries that record no act).

Three outcomes:

- **Gains an act.** The native stays and gets an act built by code from what its generator already writes, so no
  model or schema change: the child answers, places or sizes before the content shows the answer, and the answer is
  recorded. Executor: `/primitive` (the pilot below is the pattern).
- **Becomes a canvas.** The idea is a world the child can change (a process, a body, a cycle, a scale). Canvases take
  the main topics; the native stays as the fallback for topics no canvas has yet (the life-cycle-sequencer ruling,
  12-26). Executor: `/canvas-backlog` seeds, then `/canvas-primitive`.
- **Stays.** It already has an act that is the idea, or it is an opener that a lesson must follow with an act on the
  same idea (lesson rule below).

## Pilot: flashcard deck (done 2026-12-26)

Before: the child flipped a card and pressed "I know it" or "Study again". The record (there was none) could only have
said what the child claimed.

Now: each card asks before it turns over. A reader sees the word and taps its meaning from three; a pre-reader hears
the meaning with the word taken out ("It says moo.") and taps its picture from three library pictures. The other
choices are other cards of the deck, built by code (`primitives/flashcardRecall.ts`). A right answer moves on by itself
(principle 2); a miss shows the meaning, waits for the child, and comes back once at the end. Choices never lock while
the tutor talks (principle 3). The deck now submits an evaluation: cards right the first time, cards missed, cards
right on return (principle 9). Tests: `FlashcardDeck.reader-fit.test.tsx`, `flashcardRecall.test.ts`. Driven in
Chromium at `/lumina/lab/flashcards` (grade 3) and `?pre` (kindergarten); screenshots in the project files
(`passive-activities/flashcards-answer-first.jpg`).

The same pattern (answer first, choices from the primitive's own content, record what was chosen) is what "gains an
act" means for the rows below.

## Decisions

| Native | What the child does now | Decision | The act, or the canvases |
|---|---|---|---|
| `flashcard-deck` | flip, self-mark | **Gains an act: DONE** | Answer before the card turns (pilot above) |
| `concept-card-grid` | flip 3-4 cards | **Gains an act: BUILT 12-26, needs a browser check** | After the cards: code shows each card's curiosity note or a component with the title blanked; the child taps the card it belongs to. Same helper as the pilot |
| `annotated-example` | step through a worked example | **Gains an act: BUILT 12-26, needs a browser check** | Faded example: the last step (then the last two) stays hidden until the child picks it from the example's own steps. A two-step example (nothing to fade) keeps its step questions, now recorded; with none, code asks for the result of its last move (`withLastMoveQuestion`, lab `?two`) |
| `species-profile`, `machine-profile` | read a profile | **Gains an act: BUILT** (needs Chris's look) | Size it up: drag the animal or machine to its real size beside a child, from the profile's own height or length (`primitives/profile-acts/sizeItUp.ts`); record the guess before the true size shows. Labs `/lumina/lab/species-profile`, `/lumina/lab/machine-profile` (`?pre`) |
| `organism-card` | read a card | **Gains an act: BUILT** (needs Chris's look) | Put it home: drag the organism to its habitat, then its food, from three, keyed by the card's own habitat and diet fields (`primitives/profile-acts/putItHome.ts`). Lab `/lumina/lab/organism-card` (`?pre`) |
| `body-system-explorer` | toggle layers, read organ cards | **Becomes canvases** | `food-tube`, `two-loops`, `nerve-path`, `breath-jar` (hopper, human-body). Native stays for systems no canvas has |
| `bio-process-animator` | play stages, answer checkpoint questions on the text | **Becomes canvases** | `leaf-kitchen` built (photosynthesis, 12-26, pilot tier); other processes keep the native until a canvas exists |
| `life-cycle-sequencer` | order stage cards | **Becomes canvases** (ruled 12-26) | `butterfly-life`, `frog-life` built; `babies-grow-up` built (compares two kinds of cycle, CS-30; waits on Chris); seed `two-babies-grow` dropped as a near copy of it |
| `propulsion-timeline` | scrub eras, read milestones, order them | **Becomes a canvas** | `letter-across-time` built (pick the fastest way that exists in each era; 12-26, pilot tier) |
| `evolution-timeline` | scroll and read deep time | **Becomes a canvas** | `deep-time-rope` (hopper, dinosaurs) |
| `scale-comparator` | compare sizes on a zoom | **Becomes a canvas** | `planet-lineup` (built) |
| `time-sequencer` (daily events modes) | order event cards | **Becomes canvases** | `my-day-strip`, `bedtime-bear` (built); the clock-face schedule modes stay native |
| `day-night-seasons` | spin a hand-written model | **Becomes canvases** (CS-15) | `spin-earth`, `tilt-seasons` (built) |
| `image-comparison` | drag a before/after slider | **Stays as an opener** | Lesson rule below |
| `generative-table`, `formula-card`, `image-panel` | read | **Stays as an opener** | Lesson rule below |
| `scale-spectrum` | read items already placed on a continuum | **Gains an act: BUILT** | The child drags (or taps then taps the bar) each item onto the spectrum before its spot shows; the true spot and the explanation open on drop, and the placements are recorded. Lab `/lumina/lab/scale-spectrum` |
| `take-home-activity` | screen-free, for a grown-up | **Stays** | The act happens off screen; audience is the grown-up |
| `graph-board` | plot points | **Stays** (grades 9-12) | Plotting is the act; add an evaluation when a lesson needs a record |
| `reading-repair-studio` | correct reading errors | **Stays** | Has an act; judged by the tutor since PR 235 |
| `drawer-*` (18) | change one thing and watch the world answer | **Stays** | Ungraded by design: the tap changes the world (cause chain, chance run, cycle wheel). They open from a block that has its own act |
| `fact-file`, `vocabulary-explorer`, `how-it-works`, `timeline-explorer`, `foundation-explorer`, `comparison-panel`, `feature-exhibit`, `bio-compare-contrast` | read, then a check | **Stays** | The content closes and a check built by code from it follows, and it is recorded. These are the fallback for topics with no canvas |
| `fast-fact`, `knowledge-check` | answer | **Stays** | Recall and assessment are the act |
| `media-player` | watch, then answer | **Stays** (PR 221) | The film hides while the child answers |
| `construction-sequence-planner`, `timeline-builder` | order cards, then the build or axis shows the result | **Stays** | The order is built and fails at the first wrong job; the child sees the consequence |

## Lesson rule (openers)

A block that only shows (`image-panel`, `image-comparison`, `generative-table`, `formula-card`, profiles until their act
lands) is followed in the same lesson by a block where the child acts on the same idea. Done 12-26: `recordsAct` in
`service/manifest/catalog/affordances.ts` tags such blocks "shows only" for the curator, the curator prompt's block
order rule states the rule, and Lesson Bench check Q10 cites a show-only block with no act after it in its objective.

## Next

1. Chris looks at the pilot (`/lumina/lab/flashcards` and `?pre` on his dev server, or the screenshots).
2. Then, in parallel: the five "gains an act" rows (`/primitive`), the three new seeds (`/canvas-primitive`), and the
   lesson rule (`/lesson-evidence`).
