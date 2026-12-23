---
name: subskill-parts
description: >-
  Break curriculum subskills (or play games' skills) into the few small parts a child can have or lack one at a time,
  so "how is she doing with this?" has a real answer: list, situations, steps, or honestly none; the parts it shares
  with other subskills; and the wrong answers that tell you something. Do a few by hand, Sonnet subagents do the rest,
  then review every one. Use to break down a subject, a unit, a sample or named subskills. Not for writing or
  publishing curriculum (/curriculum curriculum-author), prerequisite edges (/curriculum curriculum-graph), or
  building a canvas (/canvas-primitive).
---

# Subskill parts

**Arguments:** `/subskill-parts <subskill ids or words>` (by hand) · `/subskill-parts <subject> <grade> [unit]` · `/subskill-parts sample <n>`

A score says "70% on letter sounds". Parts say "she has s, a, t and n, but mixes up i and a" (USER 2026-12-22).
The first run did 50 subskills: 36 of 44 random ones broke down, 8 did not, and 6 of the 36 needed redoing. A second
run of 16, with this guide, had 14 break down; 5 needed changes in review.

Results live in `my-tutoring-app/qa/subskill-parts/parts.json`. Nothing in the app reads it yet, and this skill never
edits the curriculum. No step calls the model. Sonnet subagents use the session's own tokens: about 55,000 for each
batch of 12, measured on the first run.

## 1. Choose what to break down

Do not break down a whole subject because it is there. Take the subskills the games and lessons already practise.

| Wanted | Input for `draw` |
|---|---|
| Published curriculum | `curl -s "http://127.0.0.1:8000/api/curriculum/curriculum/<SUBJECT_ID>?grade=<g>" -o <run>/in.json` with the backend up. Without it: the dated copies in `my-tutoring-app/qa/curriculum-coverage/` (`live-curriculum.json` is K language arts, `math-k/live-curriculum.json` is K math). Say which was used |
| Play games (no preschool curriculum is published) | a list of `{"subject","id":"play:<canvas>","text"}` from `playCanvases.ts` |
| Named subskills | the same list shape |

`<run>` is a scratch folder outside the repo.

## 2. Do the first few yourself

Read `references/guide.md`. It holds the rules, the shared names and six worked examples, and it is all a subagent
sees. For a subject or age the examples do not cover (Grade 3 fractions, handwriting), break down two or three by hand
first, at least one that may not break down, and pass them to the subagents in a second file. One to three subskills
in all: do them by hand, skip step 3, and still review.

## 3. Sonnet does the rest

```bash
P=.claude/skills/subskill-parts/scripts/parts.mjs
node $P draw --input=<run>/in.json --n=44 --agents=4 --seed=<number> --out=<run>
```

`draw` skips what `parts.json` already has and writes `batch1.json` and so on. With two or more agents, each batch
also carries one subskill from the next batch, so two agents do it without knowing. `--unit=<words>` keeps one unit;
`--n=all` takes everything. At most 4 agents at a time and about 12 subskills each.

Start one `general-purpose` agent per batch with `model: sonnet`, all in one message. The prompt:

> Break the early-childhood subskills in `<run>/batch<N>.json` into their small parts. Read
> `<repo>/.claude/skills/subskill-parts/references/guide.md` first. Write a JSON array to `<run>/out<N>.json`, in the
> same order, each object with exactly the keys the examples have; copy `id` from the batch. Think as an experienced
> teacher of that age would. Do not copy an example's structure onto a subskill it does not suit, and use `whole` when
> it is the honest answer. Read no other files, use no web, change nothing else. Reply in under 100 words: which were
> hardest and why.

## 4. Review every one

```bash
node $P check --dir=<run>
```

It fails on a broken file and prints what needs eyes: the subskills done twice, side by side, and shared names that are
not in the guide. Then read every entry yourself, against these. Each was a real mistake in the first run:

| Looks fine, but | Example | Do |
|---|---|---|
| A part is a harder version of another | "orders 3 events", "orders 4 or more events" | drop it |
| Having one gives away the other | hour hand, minute hand | one part; `whole` if nothing else is left |
| The parts are groups to sort into | safety, education, recreation | ask what she knows about each thing; usually `whole` or `cases` |
| The parts are materials or formats | picture graph, bar graph | use the abilities |
| One idea cut into scenes | a fence round one chick, three, one by a pond | keep the scenes only if a child really has one and lacks another |
| A miss is counted here but belongs elsewhere | reads "pan" as "pin" under a word skill | move it to `borrows` |
| A list the subskill never gave | which prepositions, which sight words | keep it if the set is small and standard, and say so in `problem` |
| Forced | any part you could not write a one-line check for | `whole` |

Where two agents disagree, choose one shape and give the reason in `note`. In the first run they agreed on only two of
four, so an unreviewed batch is not finished. Fix entries in the `out` files and set `"review"` on every one: `"kept"`
or `"changed"`. If one mistake turns up three times, add it to the guide as a rule.

```bash
node $P save --dir=<run>
```

`save` refuses while an entry has no `review`, a subskill done twice still has two different answers, or a shared name
is unknown. Add a new shared name to the guide's table only when at least two subskills use it; otherwise reword it to
one that is there, or leave it out.

## 5. Report

Lead with how many broke down and how many did not. Then how many Sonnet got wrong, which shared parts came up most, and
which subskills are really activities or two skills in one. Those last ones are findings for the curriculum: file them
with `/curriculum curriculum-author` named as the executor, and do not edit the curriculum here. Show the user five or
six breakdowns in full and ask whether they match what they see when the child plays. The parts come from judgment; play corrects them.
