# Canvas eval 2026-11-16: canvas substitution (CS-1, CS-3)

Four new canvases for `qa/canvas/CANVAS_SUBSTITUTION_QUEUE.md`, covering what the dump-truck and excavator job boards
teach and the existing canvases did not. All written by Claude Code, no model call.

| id | tier | status | healed | look at when playing |
|---|---|---|---|---|
| heavy-load | none | read → ready | sky trimmed, block marks moved next to their words | P1-2: the scale needle against the marked limit can be matched by loading until it reaches the mark (a support, gone from P3). P3-5: nothing reacts to an overloaded truck before Check |
| full-bucket | none | read → ready | P3 gained a fifth dig spot (random digs filled the truck 3 of 8) | Soil depths are countable, so this is planning by counting; there is no dig-depth control as the job board had. A dig at an empty spot still uses fuel |
| pipe-below | none | read → ready | bucket raised off the flags | A column dug one layer too deep cannot be undone without Start over. P4: does the child read "flag 4" as "dig 4"? (that is the miss) |
| stuck-joint | none | heal → ready | P5 replaced (ring hung behind the tracks); P5 given a fourth standing spot (random taps passed the ring 4 of 8) | A joint steps one way and turns back at the end of its travel: can a child steer it? P1-2 have no stuck joint and teach the controls |

Counts: 4 ready, 0 heal, 0 reject, 0 blocked.

Probe findings left: `monkey` minors only (1-3 of 8) on full-bucket P1-3, stuck-joint P3-5 and heavy-load P3. Each
goal is one exact state among few, and the probe counts a random play that passes through it. No false positive to
fix at the class.

Second correct path: stuck-joint P3-4 rings sit where two arm mixes meet; the stuck joint removes one. heavy-load,
full-bucket and pipe-below goals are counts, so tap order does not matter.

None has `serves`. Add it after the user's play.

Spend: $0.
