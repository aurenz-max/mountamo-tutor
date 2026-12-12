# Preschool play test, 2026-12-12

The 70 ladder canvases (`qa/canvas/ladder/`) played the way a three- or four-year-old plays them. Spend: $0 (no model call).

## The tests

- `node scripts/preschool-play.mjs [--spec=a,b] [--shard=k/4] [--no-toddler]`: per problem, 24 random plays
  (taps, drags onto named places, scribbles, then Check at a random moment), the proof replayed with a wobbly finger
  (16 px and 28 px sideways wander and off-mark landing, traces lifted part way), and the proof replayed with real touch
  events. About 35 minutes for the ladder in four shards.
- `node scripts/preschool-sound.mjs [--spec=a,b]`: taps each sounding thing, records the program's Web Audio offline,
  and measures it as made and through a 400 Hz high-pass that stands in for a tablet speaker.

## What they found, and the fixes

| Canvas | Found | Fix |
|---|---|---|
| ring-around | Random scribbles met the goal on up to 9 of 10 plays; a line above and a line below the duck counted as a ring | The goal is now that the rope shuts the animal in (flood fill, gaps up to about 40 px forgiven). Random play now meets it 0-19% |
| letter-trails | A stroke finished only within 3 units of its end; a finger lifted just short left it open and every later stroke stuck. 16 px wobble passed 25-75% | Finishes within 20 units. 16 px wobble passes 100% |
| trace-the-road | The car counted as home only within 6 units of the end | Within 24 units it rolls into the house. 16 and 28 px wobble pass 100% |
| two-halves (age 3) | The grab area was narrower than the half on screen | 144 px wide. Wobble passes 100% |
| simon-bear | The drum was about 15 dB under the bell on a tablet speaker | Added an upper part the speaker carries (-21 dB → -11 dB) |
| echo-drums | The bear's pattern peaked over full scale (crackle) | Rebalanced, same loudness on a speaker. Beat (650 ms, about 92 a minute) unchanged: in the range four-year-olds keep time at |
| loud-and-soft | The soft drum on the last problem was a beep, not a drum; the soft bell was -24 dB on a speaker; the flute picture (Emoji 15) is blank on older tablets | Each picture has its own sound and loudness changes only the volume; soft is about 12 dB under loud; flute → bell |
| first-sound-basket | The seal picture reads as a walrus or sea lion, and is Emoji 13 | Snake |
| sink-or-float | Said a crayon floats; most wax crayons sink | A wooden pencil (floats); the crayon entry now sinks |
| bedtime-bear | "What does Bear put on?" fits the swimsuit as well as the pyjamas | "What does Bear wear to bed?" |

All ten pass `canvas-check` and `npm run gates`.

## Checked and left alone

- Real touch: every problem on all 70 canvases does with touch what it does with the mouse, and no touch drag scrolls the page.
- Random play above 50% happens only on first problems that are the warm-up for the hand action itself
  (ball-in-the-box, press-the-button, string-the-beads, trace-the-road, bone-for-each-dog). There the random drag that
  lands is the action. Three-picture picks sit near the one-in-three chance; the lesson records first tries, so chance
  shows up as a low first-try rate.
- Words the canvases say (`lumina.say`) are picture names and Simon's "Bear says drum"; syllable counts in clap-the-word
  are right (apple 2, banana 3, hippo 2, ladybug 3, caterpillar 4).

## Open, for Chris

- Emoji 13 pictures that Windows 10 draws as empty boxes: 🪥 toothbrush (what-is-it-for), 🪵 log (rhyme-pairs,
  sink-or-float), 🪨 rock and 🪙 coin (sink-or-float, which-is-heavier), 🪶 feather (which-is-heavier). Fine on a
  current iPad, Android or Windows 11. They need drawn pictures if the child plays on Windows 10.
- The sound test measures level, not how it sounds. Someone should listen once on the real tablet.
