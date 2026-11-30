# Canvas eval: train canvases (2026-11-29)

Four new pilot-tier canvases built for the trains request, run through `/canvas-eval`: sweep (gate + probes), screenshot reads, then up to three rounds of a blind player and an independent judge per canvas.

| Canvas | Tier | Status before → after | What was healed | What to look at when you play it |
|---|---|---|---|---|
| make-up-the-train (K-2) | pilot | ready → **cleared** | Loaded auto rack shows its cars; tank car sight glass; dock tank window drains; corn/coal pour off a flat car; spilt oil is a visible puddle; P3 miss is logs in a box car; six yard cars fit | Whether "hopper" and "auto rack" need the tutor for a 5-year-old |
| mountain-pass (1-2) | pilot | ready → **cleared** | Failed run holds stalled on the slope; P5 caption about cars; city drawn where the good run stops; siding shows the real supply; P4 rebuilt (2 full + 2 empty on the steep hill, take the extra engine off) after a too-hard blind result | P2→P4: "empties are light" vs "empties still count" needs the tutor |
| transload-yard (K-1) | pilot | ready → **cleared** | Delivered containers show their tag in each town (a wrong delivery is visible); tap a lot truck to call it; top container wobbles when a lower one is grabbed; 44px containers; five trucks fit; lot and towns no longer overlap | The truck-lot problem (count, call, load, drive) for a 5-year-old |
| diesel-electric (2-4) | pilot | ready → **cleared** (rounds 4-5 on request) | Equal-size empty places (shape no longer names the part); gearbox decoy; no words on tanks; title "Inside a Locomotive"; cable reel and hose nozzle handles; tray hidden on the cable problem; given parts fixed in place; drops go to the nearest open place and fixed places refuse them | Round 4 cleared; its shoulds (Tap GO wording, nearest motor for cable drops, cable label, P3 gearbox miss) healed and round 5 cleared again: blind 5/5 on first Check, judge ready, fit right. Play P2 (gearbox vs generator) and whether he tries to drag the throttle |

**Counts:** cleared 4 · ready 0 · heal 0 · reject 0 · blocked 0.

**Probe false positives:** off-stage on a scrolling world and on trucks driving away (healed in the canvases rather than suppressed); small-text on painted reporting marks (redrawn as shapes). The attempt to make the small-text probe skip `aria-hidden` decoration was refused by the permission classifier and not pursued; no probe was changed.

**Shared changes made during the build:** `MAX_SPEC_SOURCE` (64,000) for hand-written specs in `compile.ts`, `canvasLesson.ts`, `canvas-check.mjs`, `canvas-eval.mjs` (the live author keeps 24,000); shared art `qa/canvas/train-art.tsx` inlined by `qa/canvas/train-art-inline.mjs`; `canvasStyle.ts` build-world depth rule.

**Judge SHOULDs not done** (recorded in each judge note): shorter asks toward the 18-word K-1 budget; full vs empty coal cars more distinct; an empty auto rack that hints it carries cars; stronger hospital and store pictures; P4 connection ends visible at each motor; diesel (round 5): P4 scene names a parts tray that is hidden, the hose line sits on the amber frame stripe, the motor tile does not look reusable; the hose card covers part of the fuel tank.

**Spend:** no model calls by the canvases or scripts ($0 Gemini). Subagents: 15 blind players and judges, about 1.35M tokens in total.
