# Kindergarten audit: every skill against Lumina's canvases and activities, 2026-12-30

Scope: all 604 published kindergarten subskills in the audited snapshot (`qa/curriculum-coverage/k-subskills.json`): math 166, language arts 191, science 88, social studies 159. The method is /curriculum-lumina-audit. Each skill was read on one side, and the 677 canvases a lesson can reach plus the 249 catalog activities on the other, and a judge decided whether working the thing is doing the skill at kindergarten level. Four agents did the judging, one per subject, with one shared rule, by reading files. **No app AI calls, $0.** Nothing was played or generated, so this is level 1 and 2 evidence. Row by row: `audit.json` (`canvas`, `activity`, `reachable`, `gap`, `why`).

This is the baseline for calibrating the production canvas finder.

## Score

| Subject | Skills | Canvas teaches it | Canvas, partly | Any activity teaches it | Any activity, partly | Nothing |
|---|---|---|---|---|---|---|
| Math | 166 | 55 (33%) | 77 | 119 (72%) | 45 | 2 |
| Language arts | 191 | 72 (38%) | 51 | 131 (69%) | 53 | 7 |
| Science | 88 | 21 (24%) | 47 | 36 (41%) | 38 | 14 |
| Social studies | 159 | 48 (30%) | 56 | 58 (36%) | 64 | 37 |
| **All** | 604 | 196 (32%) | 231 | 344 (57%) | 200 | 60 |

"Any activity" counts native activities too. Most of the gap between the two columns is spoken literacy and math activities (rhyme, phonemes, spoken facts), which canvases can't do.

## Fixed in this change: canvases that teach a skill but were hidden

Before this change, 182 of the 196 canvas fits could be reached by a kindergarten lesson. Now all 196 can.

- **Tagged for older grades only, now also K:** `sheep-pens` (closed shapes, sorting by corners), `moving-day` (measuring with blocks to see what fits), `smaller-unit-more`, `blend-tiles` (blends and digraphs), `end-marks` (end punctuation), `shadow-materials` (see-through materials and shadows), `design-a-critter` and `fit-for-here` (body parts and what they are for).
- **Summary didn't name the skill, now it does:** `sand-timer-race` (predict before the sand runs out), `robot-talk` (blending syllables), `hide-by-color` (camouflage), `bunnys-day` (body needs).
- **Partial fits, still hidden and not retagged:** most of their problems are above K, so they need easier problems, not a new tag. `station-clocks` and `clock-shop` (half hours), `ring-the-tens`, `count-on`, `snack-jar`, `ed-press`, `join-the-clauses`, `sentence-telescope`, and the grade 1 to 5 science ones (`sound-bridge`, `energy-arrows`, `moon-nights` and others).

## What is missing, by cause

- **A new canvas would teach it (223 skills, about 155 families):** listed below as batches.
- **Needs a native activity or a new mode (125):** mostly spoken production (rhyme, sounds, oral sentences, explaining). Most already have an activity that does part of it, and these are convergence work, not canvases.
- **Not a screen task (59):** classroom talk, role-play, peers, the child's own family, free drawing. Most are social studies (44).
- **Unclear curriculum text (3):** LA004-01-L, LA005-04-F, LA006-02-H.

## First canvas batches, highest value first

Ranked by skills covered for the work. New problems on a canvas that already exists come first, because they are cheap and already checked.

1. **Math, new problems on existing canvases (about 40 skills).** Data and graphs: tallies, "how many" and "fewest" reads, predicting first (`class-vote`, `sticker-chart`). Length: estimate first, record the count, body units (`block-ruler`). Capacity: empty or full, ordering 3, predicting first (`cups-to-fill`). Whole-hour clock problems (`station-clocks`, `clock-shop`, then tag them K). Counting: to 100 with a wrong stone (`stepping-stones`), 0 to 10 including 0, conservation with mixed sizes (`spread-out`). Patterns: shape and size patterns and making your own (`party-flags`, `bead-string`).
2. **Social studies, new problems on existing canvases (about 15).** Community helpers with police and principal (`who-helps`), scarcity (`market-stall`), seasons for people and animals (`year-wheel`), paying for a service (`coin-basket`), plus `safe-walk`, `then-and-now`, `map-maker`, `good-or-service` and `care-for-it`.
3. **Science, new programs (about 25).** A picture sort by body covering, movement, or sky and Earth: one program with different picture sets reaches up to 7 skills. Also predict, test and record a design (3), things that need energy or not (2), a first food chain (2), a weather symbol chart (2), and health routines (2). Single skills with strong briefs: friction, push and pull, chain reactions, muffling a sound, ice to water to steam.
4. **Social studies, new programs (about 20).** Compare two cultures (4), match a culture's homes, food and clothes (3), dress and house people for snow, desert or island (3), natural or made in a scene (3), producers and consumers (2), safe or unsafe, rules and laws.
5. **Math, new programs (about 15).** A sort on two attributes at once (3), a week calendar (3), comparing numerals to 10 with `<` and `>` (4), every pair of numbers that makes 5, a missing number in an equation.
6. **Language arts grammar and print (about 30), but check convergence first.** Noun and verb sorts (4), pronoun picks (4), building a sentence from word cards (4), plurals (3), adjectives, and/but, now and yesterday, book cover and text features (5), capital letter tracing (4). The audit skill says K literacy usually belongs in a specialist primitive with an open word space and voice, not many canvases. Decide that before building. Text features and capital tracing are fine as canvases either way.

## The finder against this baseline

On the 33 skills of the 12-30 sample review, the finder returned the audit's canvas for 12 of the 14 skills the audit says a canvas teaches. One miss was `fit-for-here`, hidden by grade and fixed here. It offered a canvas where the audit found none 2 times: counting around a clock got `count-out-loud`, and adding within 5 got the preschool five-seat bus.

**PR 321 (the stricter question about grade-below canvases), judged by this audit:** it would drop `ducks-in-the-pond` for counting to 100 and `who-pulls` for pronouns, and the audit agrees neither teaches the skill. The audit says `which-is-heavier` teaches the weight skill, and the PR's prompt names it as the example that passes. It does nothing for `count-out-loud`, which is tagged K, so the question never sees it. That one is a finder judging error at its own grade.
