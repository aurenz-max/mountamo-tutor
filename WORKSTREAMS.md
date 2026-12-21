# Workstreams — Portfolio Index

Start here for "what's next?": pull the top open item of an ACTIVE row.
**Queues are authority over this file; this file over memory.** Superseded rows and
their evidence: `git log -p WORKSTREAMS.md` (last long form 393889db, 11-28; before that f9ee7e45, 10-15).

## Rules

This file holds state only. Before finishing, all three must hold:

```bash
wc -c < WORKSTREAMS.md                                            # <= 10000 bytes
awk 'length>400 && /^\|/ {print FNR": "length}' WORKSTREAMS.md    # empty
grep -c '^> ### ' WORKSTREAMS.md                                  # 0
```

A row is one state and one next pull. What was built, bench numbers and commit lists go to
the owning queue, `qa/<lane>/` or the commit message, never here.

## Where we are (2026-11-28)

| Item | State |
|---|---|
| Branch | `ship/2026-08-10-judged-loop`, 6 commits ahead of origin (unpushed), 21 ahead of `main` (52b2675f, 11-16) |
| Direction | New hands-on content is a canvas or a studio plan (CLAUDE.md "Building content"). Native primitive work is maintenance; its lanes are parked below |
| Content | 168 canvas specs; eval ledger: 132 cleared, 16 ready, 13 heal; 135 in the lesson library, 21 in the pilot tier. 22 studio plans |
| Backlogs | Canvas hopper 288 entries; studio hopper 108 seeds |
| Coverage | 6 of 24 subject-grades audited (`la-k`, `la-g1`, `la-g2`, `math-k`, `math-g1`, `social-studies-k`); the other 21 are not counted |
| Gates | `typecheck:lumina` 0 (11-28); full tsc baseline 770 (09-29); tsc to re-measure. Local gate before every push: `npm run gates` (`.githooks/pre-push`); GitHub repeats typecheck and guards |
| Skills | 20 skills since 11-28; older queue files name retired slash commands, now `/<host> <capability>` |

## Active

| # | Lane | Queue · executor | Next pull |
|---|---|---|---|
| 28 | Canvas backlog from audited demand | `my-tutoring-app/qa/canvas/hopper/` (`hopper.html`) · `/canvas-backlog`, `/canvas-primitive` | Math G1: promote the 9 cleared 12-07 (`math-g1/REPORT.md`); remaining G1 ranks wait on CV1; K next is `sticker-chart`. `/loop /canvas-backlog` on NEXT DEMAND. Then the studio `covers` join |
| 29 | Audit the remaining 21 subject-grades | `my-tutoring-app/qa/curriculum-coverage/` · `/curriculum-lumina-audit` | Science K, then Science G1. Math G1 done 12-07 (57/111 at level 2+); its converge, add-mode and repair items are queued in `math-g1/REPORT.md`. LA G1 and G2 done 12-21 (9/65 and 3/62 at level 2+; specialist routes at level 1 until `/eval-test` reads them): `la-g1/REPORT.md`, `la-g2/REPORT.md`, 7 hopper entries in `curriculum-literacy-1-2.json`. Read-only, no model call |
| 31 | Curriculum against the Marble taxonomy (12-11, free script `backend/scripts/curriculum_marble_gap.py`, report `backend/reports/marble-gap-2026-12-11/`) | `/curriculum curriculum-author` | (a) Language arts G1-5: 104 standards no subskill cites (RI 29, RL 25, W 24, SL 13, L 7, RF 6); review `gaps.json`, decide per standard taught-elsewhere or author, writing and speaking first. (b) Kindergarten: 445 standard-code proposals in `kindergarten_codes.json` (matcher 74% top-1, 92% top-3 on G1-5); review, then set `standards_alignment` through drafts. (c) Maths 2.NBT.6, 2.NBT.9, 3.OA.7, 3.MD.5, 5.NF.6 and science 2-PS1-3, 3-LS4-2, 4-PS3-4: cite or author. (d) Science and social studies G5 unpublished. Leads, not verdicts: a subskill holds one code |
| 27 | Canvases replace legacy sims | `my-tutoring-app/qa/canvas/CANVAS_SUBSTITUTION_QUEUE.md` · `/canvas-primitive`, `/canvas-eval` | CS-1 to CS-17 built. Clear through `/canvas-eval` (user audits about 1 in 10), promote, `canvas-manifest-bench` per native, then retire slices |
| 30 | Clear and promote built canvases | `my-tutoring-app/qa/canvas/eval/ledger.json`, `eval/sheet.html` · `/canvas-eval` | Heal the 13 at `heal`; move `ready` to `cleared`; promote the 21 pilot canvases once cleared (135 of 168 are in the library) |
| 15 | Studio plans | `my-tutoring-app/qa/studio/hopper/` · `/studio-backlog`, `/practice-studio` | `/loop /practice-studio` from the hopper. The first decision below comes before more kit work |

## Decisions owed (user)

| Decision | Where |
|---|---|
| Practice studio: keep as a modality beside canvas, or stop kit work and move its objectives to canvases | row 15; sessions of 11-22, 11-23, 11-28 |
| Canvas stylebook: tokens and snippets `/canvas-primitive` reads and `/canvas-eval` checks | `service/agent-kit/canvas/canvasStyle.ts` |
| `lesson-evidence` skill: keep, fold into `/agent-primitive`, or retire (no run since 11-13) | `.claude/skills/lesson-evidence/` |
| Push the branch and fast-forward `main` | "Branch" above |
| Track the eval ledger and the `audit.json` files in git (both are gitignored and exist on one machine) | `.gitignore` `qa/**/*.json` |
| Raise Google's monthly Gemini cap for the EV-20 bench | `my-tutoring-app/qa/evidence-spec/QUEUE.md` |
| Mic-turn cap; canvas kit item 9 (host `checked` message) | `my-tutoring-app/qa/canvas/DI_CANVAS_ROADMAP.md` |

## Parked 11-28: native and agent-kit lanes (resume only by user choice)

Each queue is trusted as of its date. Paid Live runs named in them are the user's.

| # | Lane | Queue | Resume point |
|---|---|---|---|
| 1 | A miss is one contract, both channels | `qa/workspace-rollout/ROLLOUT.md` | R2 B2 biology; Live runs owed on the dialogue credit fix and HA-1 |
| 2 | Ladder tests a pass, then a miss | handoff 19/20, `LIVE_TESTING.md` | T2 observer replay, T3 responsiveness |
| 3 | Levers answer misses | `qa/lever-bench/QUEUE.md` | DI and literacy class Live (paid, user) |
| 4.1 | Open build | `qa/open-build/ROADMAP.md` | OB-4 blueprint; capabilities C1-C5; 3 rulings |
| 4.2 | 3D dioramas | `qa/eval-reports/*-diorama-birth.md` | Site view browser check; `/curriculum curriculum-fit` |
| 6 | Drawers + curator brief | `qa/drawers/ROADMAP.md` | DR-2 quality, DR-3 leak, DR-5 tutor |
| 7 | Prerequisite graph + selection | `qa/pulse/ROADMAP.md` | C16 browser check, C17, C12 joint fit, C20 Pulse canvas browser check, C21 canvas coverage for Pulse picks |
| 8 | Difficulty is code-owned; component mastery | `my-tutoring-app/qa/difficulty-demo/QUEUE.md` | 8.3l played activity, 8.3m-p, 8.3r; 8.2-L Live sitting (user) |
| 9 | Every primitive is a boss card | `qa/boss-migration/PLAN-2026-10-18.md` | User samples; rulings 2, 3, 8-11; then close |
| 10 | Math G2 design review | `my-tutoring-app/qa/curriculum-design-review/math-g2-2026-10-27/QUEUE.md` | Browser check at phone width |
| 11 | Science build worlds | `my-tutoring-app/qa/science-build/ROADMAP.md` | Browser and Live samples; candidates for canvases under row 27 |
| 12 | Deep dive + generated displays | `my-tutoring-app/qa/deep-dive/ROADMAP.md` | DD-14 picture checks, DD-8 levers, DD-1 browser check, DD-20 |
| 13 | Lesson start latency | `my-tutoring-app/qa/objective-agent-bench/RESULT-2026-11-05.md` | LS-1 measure the start; LS-2 stream the manifest |
| 14 | Wonder walk | `my-tutoring-app/qa/eval-reports/wonder-walk-birth.md` | Browser look at a pulled help; one Live sample |
| 16 | Agent primitives: objective in, no eval modes | `/agent-primitive` I9 | Sweep `wonder-walk` out of `MODE_INPUT` |
| 17 | Evidence spec | `my-tutoring-app/qa/evidence-spec/QUEUE.md` | EV-20 bench (cap), EV-17 browser, EV-18 audio session, EV-19 ruling |
| 18, 26 | Agent canvas host; say and show | `my-tutoring-app/qa/canvas/DI_CANVAS_ROADMAP.md` | Pilot votes as student 1004; `/eval-test eval-fix two-ways`; `/review-live-wiring agent-canvas` |
| 19-25 | Curriculum panels and K audits | `my-tutoring-app/qa/curriculum-design-review/*/REPORT.md`, `qa/curriculum-coverage/*/REPORT.md` | Canvas items moved to rows 28 and 30. Native mode and repair items stay in each report |

Closed: 5 parent report (PR-1..4 done 10-08; cleanup PR-D2 is the user's).

## Parked earlier

| Lane | Resume point · queue | As of |
|---|---|---|
| Judged-loop ports, DI for older learners | `qa/di/BACKLOG.md` | 09-12 |
| Misconception loop | live teaching and fading acceptance · `qa/misconception/` | 09-13 |
| Pip surface rollout | 184/212 · `qa/pip-surface/ROLLOUT.md` | 09-24 |
| `reading-repair-studio` | L3 support tiers | 09-13 |
| History suite | birth `source-detective` | 09-03 |
| Science depth · reader-fit sweep | LCS-1 oracle test · item 17 | 08-22 |
| LA-15 tutor detour | D2 shipped · `LIVE_LESSON_ROADMAP.md` | 09-26 |
| One DI agent; retrieve-and-reinvent lesson plans | `qa/objective-agent-bench/RESULT-2026-11-05.md` | 11-05 |
| Misses reach the next lesson | Lesson Builder fill mode · `/student-data-loop` §7 | 09-27 |

Not reopened: themed lessons, Lesson Bench, lesson ordering, IMG-1, agent-composed lessons,
life-lab (sunset 11-15).

Older rulings owed (8.1n, strategy-picker levers, learner-model T1/T3, story-bridge, 19-9a/b,
Pip DECIDE rows, TypeSafe (a)-(d), C9 content, open-build sessions) are listed in the long
form and in their queues; none blocks an active row.

## Recorded once

- `vercel.json` pins no branch; `cloudbuild.yaml` deploys `ai-tutor-backend`, the live
  service is `mountamo-education` (08-18).
- `parent/link-student` has no verification; the parent portal is vestigial (user 08-14).

## Hygiene

- Close the row in the same slice as the work, and update the owning queue too.
- Re-grep IDs right before filing: sessions run in parallel.
- Commit at the mechanism boundary; shared files get their own slice.
