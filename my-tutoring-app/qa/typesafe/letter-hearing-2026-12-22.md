# Hearing one letter sound on OpenAI: 2026-12-22

One letter item gives GPT-6.3 Astra 54 options. The old call (`hear`) had it write a probability for all 54. The new call
(`hearPick`) sends a shorter list and asks for the two likeliest. Same model, low effort.

Clips: Windows computer voices (Zira, David), adult. Not children. No result here says how well it hears a child.

## Before and after, the same 44 clips, one run each

| | before | after |
|---|---|---|
| heard right | 31/44 | 33/44 |
| right sounds heard right at the 0.5 gate | 15/22 | 16/22 |
| heard as another letter's plain sound at the gate | 4 | 3 |
| right sound that would be named a miss on the item | 5 | 1 |
| cost per check | $0.026 (4 clips) | $0.0064 (52 clips) |
| time, median | 4.8 s | 2.0 s |

- Accuracy did not clearly change: three clips got better and one got worse, in single runs.
- Cost and time did change. The app gives up on a hearing after 6 s, so the old call was close to the limit.
- "Named a miss" fell mostly because of a code rule, not better hearing: n/m, f/h and f/s are not named as a miss for each other
  (`heardAlike`), and a miss from the new call needs 0.6 instead of 0.5. The pairs and the 0.6 were chosen from these same clips.
- The old "no wrong credit" count only checked each clip against its own item. A clip of "nnn" heard as m would read as right
  on an m item. The bench now counts this (`heardAsAnotherSound`). The hearing does not give credit in the app; the tutor does.

## Letters it was not tuned on: weak

a, i, p and t, two voices, one short clip each, 8 clips. Both calls got the same 2 right (a and t, David) and the same 6 wrong.
These are among the first letters taught, so this is the main gap. The voices may be part of it: nobody has listened to these clips.

A right sound that would be named a miss: 4 of 8 with the old call; 6 with the new one at 0.5, and 4 at 0.6. Over all 52 clips
that is 9 before and 5 after.

## Tried on the 12 hardest clips (one run each)

| | right | cost |
|---|---|---|
| short call | 4 | $0.0089 |
| short call, loudness evened (kept) | 6 | $0.0088 |
| and a description of how each sound is made | 5 | $0.0096 |
| gpt-audio-1.5, loudness evened | 6 | $0.0021 |

The kept version then also dropped the option list from the answer schema, which took the cost to $0.0064.

- gpt-audio-1.5 on all 44: 26 right and 8 heard as another letter's sound, "ess" as the s sound among them. Not used.
- Playing the clip three times, or medium effort: 0 of the 6 clips still wrong got better.
- Realtime mini was not tested: the cloud container cannot open its connection.

Some clips are poor tests. In a spectrogram "eff" has two syllables in both voices (the voice seems to spell it), and David's short r
runs into a vowel.

Spend: $1.25 in all. Repeat: `node scripts/decisions-hear-bench.mjs --runs 1 --models gpt-6.3-astra --only letter --unseen` (about $0.33).
