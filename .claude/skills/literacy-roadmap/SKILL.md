---
name: literacy-roadmap
description: >-
  Work the literacy roadmap one slice per run: take the first open row of qa/canvas/LITERACY_ROADMAP.md (build a
  hopper canvas, run /canvas-eval, assemble a retire or split packet, remove native modes Chris has played and
  approved, or grow the hopper for an unaudited grade), ship it through the gates to main, and update the row. Made to
  be looped (`/loop /literacy-roadmap`). Not for one canvas outside the queue (/canvas-primitive) or the queue's
  priorities themselves (edit LITERACY_ROADMAP.md, or ask Chris).
---

# Literacy roadmap loop

The queue is `my-tutoring-app/qa/canvas/LITERACY_ROADMAP.md`. The reasons behind it are in
`my-tutoring-app/qa/canvas/LITERACY_CANVAS_CATALOG.md` (verdicts, alphabet check, what is built). One run does one
row. A loop of runs works the queue top to bottom and stops when nothing is left that it may do alone.

## One run

1. **Sync and pick.** `git fetch origin main`. Read the queue on `origin/main` (another run may have moved it). Take
   the first row that is `open` and whose `after` rows are all `done`. A row marked `doing` for more than a day counts
   as open. If no row qualifies, go to **Stop**.
2. **Claim it.** Branch `claude/literacy-roadmap-<row>` from `origin/main`. Set the row to `doing <branch>` in the
   first commit, so a parallel run skips it.
3. **Do the row** by its section (below), with the named skill. Read that skill first; its rules hold.
4. **Gate.** `npm run gates` from `my-tutoring-app/` (also the pre-push hook; `git config core.hooksPath .githooks`
   once per clone). Every new or changed canvas spec also passes `node scripts/canvas-check.mjs --spec=<id>` (in a
   cloud container set `LUMINA_CHROME_PATH=/usr/bin/google-chrome`). A play-day change also passes
   `npm test -- src/components/lumina/service/manifest/preschool-play`. Never `--no-verify`.
5. **Ship.** Set the row to `done <date> PR <n>` (or `waiting Chris`), add a line to the queue's Log and, for a built
   canvas, a sentence to the catalog's Built section. Push, open a PR to `main` (body: what the child does, the
   checks and their counts), wait for the GitHub check `Lumina typecheck + guard tests`, then merge it
   (`gh api -X PUT repos/aurenz-max/mountamo-tutor/pulls/<n>/merge -f merge_method=squash`). The project lets loop
   runs merge to main once the gates pass.
6. **Keep Chris's tutor folder current.** After a merge to main, merge main into the branch Chris's tutor folder
   (`C:\Users\xbox3\claude web tutor`) uses, when this session can reach it. Never run the loop inside that folder:
   it is his dev server's working tree. If the folder can't be reached, say so in the report.
7. **Report** in 3 to 5 lines: the row, what a child now does, the checks, the PR, the next row. Put model spend in
   it if any step called a model (`node scripts/gemini-spend.mjs`).

## By section

- **1. Build (`/canvas-primitive`).** Build from the hopper entry: 4 or 5 problems, `serves` set, ask never says the
  answer, a miss that ends with the goal unmet. A PK canvas also gets a `SESSION_NEW` line in
  `service/manifest/preschool-play/playSessions.ts` and an entry in `playCanvases.ts` (a session holds at most 3
  canvases; pick a day with room). Look at the `plays/*-rest.png` screenshots before shipping: nothing off-screen or
  overlapping.
- **2. Check (`/canvas-eval`).** Free. Heal and re-run what fails. The contact sheet becomes the play list in the
  report and in the row.
- **3 and 4. Retire and split.** First visit, the packet: confirm `serves` covers the native's grades (name dropped
  grades in the row), `/canvas-eval` cleared, run `node scripts/canvas-manifest-bench.mjs` on the native's
  objectives (it calls Gemini; it stops on a `LUMINA_BUDGET` error). Write the results and the canvases Chris should
  play into the row, set it to `waiting Chris`, ship the queue change, and move on to the next row in the same run.
  Second visit, only once the row records Chris's play and yes: remove the moving modes (retire: catalog, registry,
  generator, component and tester row in one slice; split: the modes, their eval-mode registrations and IRT priors),
  run the native's `/eval-test oracle-test` if it still has modes, then gate and ship. Read `/primitive` for what a
  removal touches.
- **5. Grade 1-3 builds (`/canvas-primitive`).** As section 1. Grade 2 and up has no literacy canvas yet, so each
  one also checks the reading load: a grade 2 child reads the words on screen, a K child does not.
- **6. Hopper growth (`/curriculum-lumina-audit`, then `/canvas-backlog`).** Writes entries and the hopper page, no
  canvas. Add the new entries to section 5 of the queue in grade order.

## Stop

End the loop (tell Chris the loop has stopped and why) when:

- every remaining row is `done`, `skip` or `waiting Chris`: list the `waiting Chris` rows and what he plays for each;
- a `LUMINA_BUDGET` error: report today's spend and stop, never route around it;
- the same row failed its gates on two runs in a row: set it to `skip <what fails>` and report it;
- Chris reports his sound dropping during browser checks on his PC: stop PC browser checks (project rule).

## Rules that bite here

- Literacy canvases have no microphone judging, no word library and no model-written words: a mode that needs those
  stays native (hopper rule 4). Spoken modes are never removed by this loop.
- Full alphabet: before removing any letter mode, confirm every letter of the curriculum groups (s a t i p n; c k e
  h r m d; g o u l f b; j z w v y x q) is still served by a canvas (the catalog's alphabet check).
- Agents never run Live sessions or tutor replays. Canvas checks, `/canvas-eval` and benches are fine.
- Every Chromium launch uses `TEST_BROWSER_ARGS` from `agent-kit/testBrowser.mjs`.
