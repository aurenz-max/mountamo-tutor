---
name: draw-picture
description: >-
  Draw a picture for Lumina's picture library as SVG, offline and with no image model: build the thing as a small 3D model
  from its real measurements, let the kit work out perspective, light, shadows and glass, look at it, fix it, and put it in
  the catalog that lessons search. Also draws the moving form (an excavator's arm lifts) as an SVG that animates by itself.
  Use to add a drawing, fix or restyle one, make one move, or fill gaps from the words lessons asked for. Also people and faces, which the image model draws. Not for photos
  (backend/scripts/make_pictures.py) or for a canvas a child works (/canvas-primitive).
---

# Draw a picture

> Chris's principles 7 and 8 (`PRINCIPLES.md`) are this skill's bar: the kind of picture is chosen by what is taught,
> one scene never mixes flat and modelled, and every activity that shows the thing should use the drawing.

Free, apart from the last check (under 0.1 cents a drawing). The look (Chris, 2026-12-23) is the one the image model is asked for in
`service/pictures/look.ts`: a precise drawing of the real thing in its real colours that glows on a night background. The kit does the
look (`kit/night.mjs`): each piece gets a bright line of its own hue, light gathers where a surface turns away, and a halo runs round
the whole thing. A `model.mjs` gives only true shapes and plain daylight colours, never lines or glow. The scenes and scenery that
activities stand in are still in daylight until each activity is redrawn.

| Piece | Path |
|---|---|
| One drawing | `my-tutoring-app/qa/drawings/specs/<id>/` (`model.mjs`, `spec.json`) |
| Solid pieces, materials, light, SVG writer | `my-tutoring-app/qa/drawings/kit/` |
| Draw, check and keep | `my-tutoring-app/scripts/drawing-make.mjs` |
| The library | `backend/assets/pictures-drawn/` (`index.json` and the SVGs; written by the script only) |
| Search and choose | `backend/app/services/picture_choice.py`, `backend/scripts/find_pictures.py` |

## Steps

1. **See if it is there.** `python scripts/find_pictures.py <words>` from `backend/`. It covers photos too.
2. **Get the facts.** Look up real dimensions and the parts someone who loves the thing would check. Build in metres at true
   proportions. This is what keeps a drawing from looking generic.
3. **Write `model.mjs`.** Export `view` (camera) and `build()`, which returns a `Model`. x runs left to right, y is up, z
   comes toward the child. A vehicle faces left. Show a front quarter from a little above. Copy the nearest existing spec.
4. **Look.** `node scripts/drawing-make.mjs <id>` (`--still` skips the moving form and is much quicker), then open `qa/drawings/previews/<id>.png`. Compare it with what you know of
   the real thing, part by part, and fix it. Three or four rounds is normal.
5. **Write `spec.json`.** `words` are what the picture truly is: exact lookup uses them, so a locomotive is not a "freight
   train". `subject`, `about` and `shows` are what the search and the choosing model read.
6. **Keep it.** `node scripts/drawing-make.mjs <id> --keep`, then `node scripts/drawing-things.mjs`, which makes the light
   copy that canvases and activities show in place of the emoji. `things.test.ts` fails without it. If the drawing shows
   several of the thing, add its id to `GROUP` in that script, so it never stands for one in a counting activity.

**Scenery** (the trees, barn, fence, clouds, nest and plate that the painted places are furnished with) is modelled the same way,
in `qa/drawings/scenery/models.mjs`, so a drawing and the place it stands in share one light. `node scripts/scenery-make.mjs`,
then `node scripts/place-art.mjs`. Never put an outlined flat shape beside a drawing: model it, or shade it with `Art.fill`.

7. **Have it named blind.** `python scripts/check_drawings.py` shows the drawing to a model that is not told the word. A wrong
   name means redraw. One stage of an animal's life (`specs/froglet`) has `"kind": "life stage"`, and the model is told only that it sees a stage. Main's backend tests need every drawing to have its name confirmed: run
   `pytest tests/test_picture_choice.py` from `backend/`, because the pre-push gates leave it out. Its "look at" remarks are hints: it is often wrong about parts, so check each against the real thing.
   **Free way (Chris, 2026-12-30: draw natively, spend no API compute):** in a Claude Code session, copy the `-small.png` previews to a
   folder under numbers instead of ids, and have a fresh subagent that sees only that folder name each one. Write its name into `named`
   in `index.json` when it is right, then redraw and ask a new subagent when it is wrong.
8. **See it small.** On a card it is about 200 px wide. It has to read at once for a 3-year-old.

## The kit

- `ext` pushes a flat outline along an axis; `round` rounds its corners; `bevel` cuts the rims. Always bevel metal and paint:
  the lit edge is most of what makes it look solid.
- `box`, `rod`, `ball`, `lathe` (turned shapes: an apple, a cone), `hose`, and `paint` for seams, vents, stripes and wear.
- `part(name, fn)` names what a canvas can recolour, hide or point at. Use the real name ("boom", "bucket").
- Materials are in `materials.mjs`. `crystal(colour)` is Lumina's glass, for shapes and counters. Real things keep their real
  paint and metal. `dust` settles low on machines that work outdoors.
- Pieces are painted far to near. The order is worked out from flat walls between pieces, so **do not let pieces run through each
  other**: put a pin's heads on the plates, not a bar through them. Where one must sit in another, give it a `tag` and the
  outer piece `over: '<tag>'` (or a list of tags).
- `shapes.mjs` is for soft and turned things: `smooth` rounds an outline, `vessel` makes a cup or pan with a hollow inside,
  `cushion` a pillow shape, `tube` a sleeve or handle, `mesh` any skin with its own colours, and `decal` a sharp-edged mark laid on
  a curved skin. A skin's colours are blurred, so anything with a crisp edge needs a `decal` or its own mesh.
- `export const ground = false` leaves out the shadow on the floor, for things in the air or sky (a kite, the sun).
- A black patch means the spot is inside another piece.

## Movement

Export `motion = { seconds, frames, build: (t) => Model }`, t from 0 to 1, with the same pieces in the same order at every `t`.
The last frame must look like the first. The machine does its real job from start to finish: the excavator digs, lifts, tips
and goes back. A piece may move and turn any way in space; the kit redraws it when its light or outline has changed enough.
`turn` (degrees, default 9) and `slip` (pixels, default 2.2) say how soon. Lower is truer and bigger. A flat thing that turns like a wheel facing you, or only
falls and slides, needs drawing only once: `turn: 360, slip: 500`, and `even: true` when it also shrinks (`specs/snow-cloud`, `specs/snowflake`). Shared parts, among them
wheels, track shoes, hydraulic rams, cabs, earth and rock, are in `kit/parts.mjs`. Options on a piece:

| Option | Use |
|---|---|
| `loop: n` | A short movement repeated n times, such as track shoes, sleepers or wheel bolts. It must end where the next identical piece began: holes set two lugs apart move two lugs a round, not one. A piece that turns is drawn twice, so its light flows into its neighbour's |
| `when: [a, b]` | There only from time a to time b; past the end when a > b |
| `loose: true` | A tumbling lump. It shades nothing, and may turn further before it is redrawn |
| `blink: 0` or `1` | A lamp lit half the time |
| `on: '<tag>'` | Fixed to the piece with that tag and painted straight after it: windows, vents, trim |

When a drawing that is in the library starts to move, keep its still the same: marks that only the movement needs (dark spots on a pulley's
wheel, ripples beside a ferry) go in when `t` is given. Something that goes round behind and in front is two pieces with `when`, one painted
before the thing and one after it (`specs/tornado`, `specs/lighthouse`). An angle that jumps back to its start needs `loop` or `when`, or the piece
swings back in the last step.

Look at it at five or six moments, not only at the start: a piece in the wrong order often shows in the middle of a movement
(`model.time` is the moment the still shows). Then look just before and just after every loop starts again, for each loop in the
file: nothing may jump there. (A tractor shipped with holes that jumped back; stills at four moments had not shown it.)
**Light enough to play.** A moving picture that holds too much slows the whole page, Pip too. `kit/weight.mjs` has the limits (keyframes, shapes, blurs), and a
test holds the library to them. First ask whether the kit redraws what it could carry. If the shape itself changes all the time (flames, a tornado),
`drawing-make.mjs` films it by itself as an animated WebP (`kit/film.mjs`; needs Chromium, and Python with Pillow as `python` or `LUMINA_PYTHON`). A living thing cannot be filmed yet.
`node scripts/drawing-moments.mjs <ids>` shows several drawings at four moments each. An activity shows the still while the child has a question to answer. A lesson's main picture moves by itself and a found answer moves as the
reward (`things/moving.ts` has the rules). Put `"calm": true` in `spec.json` when the movement says nothing about the thing (a turning star), so it moves
only as a reward. After `--keep`, run `node scripts/drawing-moving.mjs`, or `moves.test.tsx` fails. It holds still when the device asks for less motion, and for `file.svg#still`.

## Changes that play once

A seed grows into a flower, an egg hatches, ice melts. These are not in the picture library: each is one file, `qa/drawings/changes/<id>.mjs`,
which exports `motion` with `once: true` (or a `creature` whose `motion` has it, or `draw()` for an SVG of its own), `says` (one sentence)
and `steps` (`[share of the time, what is happening]`). The last frame stays and is also the still. `when: [a, 1]` means "from a to the
end". In a solid model, pieces that are not there yet need `when`, because every piece must exist at every `t`; a living body may gain and
lose pieces. `node scripts/drawing-changes.mjs <id>` makes the files (`public/changes`) and the list (`things/changes.json`). Then say in
`things/changes.ts` which topics it belongs to. `LuminaChange` shows it. It gives away the order of the steps, so it goes with an
explanation or after the child has the order right, never beside the question.

## Parts and inside

Lumina shows a thing in up to three views (`service/pictures/look.ts`): `whole`, `parts` (one colour for each part) and `inside`
(a faint shell, the working parts lit). Add the other two where seeing them teaches something: a machine, a plant, a body part.
A spoon has no inside. Export `views` from model.mjs; the fields are at the top of `kit/views.mjs`, and `specs/excavator` is the example.

- All views use the drawing's own model and camera, so a lesson can fade between them. Never move the camera for one.
- For `inside`, build the real working parts at their real size and place, and join them: a hose ends at what it feeds.
  When a part is moved so that it shows, say so in a comment.
  `kit/workings.mjs` has engines, gearboxes, shafts, axles, pumps, motors, tanks, batteries, pipes and seats to place.
- A living body (`creature`) gets its views from `kit/living-views.mjs`: `of` names tubes and sheets of its body, and `inside.build(body)`
  adds bones and soft parts from `kit/bodies.mjs` (spine, ribs, skull, legs, bird, fish and insect insides). `specs/bear` is the example.
  Keep an inside gentle, like a diagram: bones, a heart, a tummy, never blood or a wound.
  Where a shoulder only just breaks the skin, the leg colour shows as a stray patch: cut it with `legsUpTo(height)`, as `specs/pig` does.
- The inside can work too: give `inside` a `motion` (`specs/toaster` for a machine, `specs/heart-organ` for a body). It starts as the still inside stands. When named
  parts leave their place, add `travels: true`, so their names wait until the child stops it. Look at `qa/drawings/previews/<id>-inside-moving.svg`. `drawing-make.mjs <id>
  --views --keep`, `drawing-views.mjs` and `drawing-moving.mjs` put it in the app.
  `kit/workings.mjs` has `flow` (pale beads of oil, water or electricity along a pipe or wire) and `stepOf` (how far a wheel with n equal marks has
  turned). A plain round thing does not show that it turns: give it bolts or holes. Do not `loop` a long piece that turns while seen from its end, or a flat
  one seen edge-on: its drawing cannot follow, and stray lines show. A loop goes in eight steps, and more than about 15 degrees a step makes a wheel wobble. When a piece in a case is hidden at some moments, name the case in its `over`
  (`specs/washing-machine`). A key or other helper that has no name stays pale (`specs/lock`).
- `kit/plants.mjs` has seeds, stones, cores, tubes and roots for fruit and plants; `specs/apple` is the example.
- Hues: blue, amber, purple, cyan, orange, pink, a different one for neighbours. Green and red mean right and wrong.
- Leave `at` and `put` out: `kit/names.mjs` looks at the drawn view and puts each dot inside its colour and each name where it
  covers nothing. Look at the result, and set them by hand only where it chose badly. Amber and orange are hard to tell apart there.
- `kit/insides.mjs` has the pieces that many insides share: `coil` (a spring), `layers` (a round thing cut through its middle) and
  `split` (one skin cut into parts of its own, as the snow on `specs/mountain`).
- Give every name a `tells`: one plain sentence of 3 to 9 words a four-year-old understands ("It scoops up the dirt."), true of that very thing. In a play day the child
  taps the part, it lights up, and the tutor says the name and that sentence. The places to touch come from the model by themselves.
- To make its play-day canvas, add a row to `manifest/preschool-play/partsCanvases.ts` (the thing, what a child calls it, the parts to find, the day it comes in on)
  and to `qa/canvas/ladder/ladder.json`, then run `node scripts/canvas-parts.mjs` and `node scripts/canvas-check.mjs --spec=<call>-parts`. The words are in that file too.
- A lesson finds the thing by the words in its spec. Give `views.topics` when a word is too wide ("plant" is also a power plant); put a phrase that means
  something else ("baseball bat") in `OTHER` in `things/views.ts`.
- To change only the views of a drawing the library has, add `--views`. After `drawing-make.mjs <id> --keep`, run `node scripts/drawing-views.mjs`. A "How it works" lesson about the thing then
  shows the views by itself (`LuminaThreeViews`; `things/views.ts` finds the thing in the topic).
- After `drawing-views.mjs`, run `node scripts/drawing-parts.mjs`. It makes one picture of every named part, for activities about a part
  (`:excavator/bucket` goes wherever `:excavator` does; `LuminaPartInPlace` lights the part on the whole thing). It redoes only the drawings that
  changed. Add `--look` with the ids and check `qa/drawings/previews/<id>-cut.png`: a machine's part is drawn alone, and a body's part, or one too small
  or plain to know by itself, stays lit in its place.

## Scenes a child works

`qa/drawings/scenes/<id>/scene.mjs` holds layers that share one camera, each with its own `motion`. `node
scripts/drawing-scene.mjs <id> --keep` writes them to `public/drawn-scenes/<id>.json`. A canvas shows them with the kit's
`DrawnScene` (`gen-display/sdkSource.ts`): the program sets each layer's moment, place and hidden parts, so the child's hand runs
the machine. The sandboxed frame has no network, so the host fetches the file and hands it in. `load-the-truck` is in the canvas
`digger-scoops` (Digger Day) and `rail-yard` in `next-train-car` (Train Day), `harbour` in `load-the-ship` (Ship Day: one container layer used many times, carried up with `dy`, its `shadow` hidden while it hangs). Give things that are counted room between them.

## Machines a canvas moves

A canvas never draws its own truck or digger. `qa/drawings/machines/parts.mjs` takes the library's models apart (excavator, dump truck, crane truck,
pickup, car) and adds a road roller, box truck, tow truck, van and long flatbed, all from one near-side camera. `node scripts/machine-parts.mjs`
writes them to `public/drawn-scenes/machines-<group>.json`. The kit's `Machine` puts one piece at a joint and can turn or stretch it; `Digger` is the
whole excavator, whose arm bends to the `reach` point it is given (`gen-display/sdkSource.ts`). `which-truck` uses most of them. Add a missing
machine to `parts.mjs`, not to the program.

## Things a child turns

A drawing's model can be turned by hand and seen from every side, as live SVG: `node scripts/drawing-spin.mjs <id>` (from
`my-tutoring-app`), then open `qa/drawings/previews/<id>-spin.png`, which shows eight sides. `--keep` writes `public/drawn-spins/<id>.json`; add the id
to the `Spin` line of `SDK_REFERENCE` (`gen-display/sdkSource.ts`), or the test fails. A canvas shows it with the kit's `Spin`, which also
says what side faces the child. `qa/drawings/kit/spin.mjs` turns the model into skins of triangles and works out their paint order and
light once; `gen-display/spinSource.ts` draws them at each turn.

- Most drawings were made for one side. Look at the far side first. A symmetrical vehicle can take its near side's detail on both
  (`bothSides`, as in `qa/drawings/spins/fire-truck.mjs`). A file in `qa/drawings/spins/` replaces the spec only for turning.
- "Painted out of order" must stay under 1%. Over that, a far piece shows through a near one.
- Things that face the child, not left, need `front: 0` (`qa/drawings/spins/robot.mjs`).
- Keep a file under 340 KB zipped. More pieces mean a slower turn. The excavator is the heaviest, so `qa/drawings/spins/excavator.mjs` leaves out
  bevels, pieces and wheel teeth too small to see; copy that for other machines. No tablet has been tried.
- Small things can stand around it and be truly hidden by it. Export `spin = { slots: { far: { at, size, turn } } }` from the file in
  `qa/drawings/spins/`: each slot keeps its place in the paint order. The kit's `Spin` puts another model there (`riders`), rings it (`marks`),
  and says what was tapped (`onTap`) and how much of each shows at rest (`onRest`). The `Spin` line of `SDK_REFERENCE` lists the
  places. No lesson uses it now: the first one was hide and seek, which taught no curriculum skill, and was taken out (Chris, 2026-12-23).

## Living scenes

A place you move through, with a sun, weather and animals that live in it, is drawn live with WebGL 2 from the same models
(`kit/mesh3d.mjs` keeps their bones, paint and shading). `node scripts/living-scene.mjs farm [ids...]` (from `my-tutoring-app`)
turns the models listed in `qa/drawings/living/farm/assets.mjs` into `public/living-scenes/farm.meshes`; naming ids remakes only
those. After fixing an animal that is in the farm, remake it there too. `engine.js` draws any scene, `farm.js` is the farm (its
land, layout, animals' day and camera), and `farm.html` is its page: Lumina's dev tools, Living Farm. Walls and fences an animal must walk
round go in `farm.js`'s grid (`shut`). Look at every change by day, at night and in rain.

## What to draw next

`node scripts/drawing-words.mjs` (from `my-tutoring-app`) lists the preschool and kindergarten words with no drawing yet, most used first.
The list is `qa/drawings/words.json`. A drawing also has to be called by its own word when it is named blind, or sound lessons skip it.

## Limits

An SVG may hold only its own shapes (no script, link or picture) and at most 220 KB zipped, or 700 KB when it moves. The kit suits built and turned
things. Do not force an animal out of boxes; use the method below.

## Animals

`kit/flesh.mjs` builds the body and `kit/living.mjs` draws it, under the same light. Copy `specs/horse` (legs, hair), `specs/eagle`
(feathers), `specs/hen` (feathers laid on a body), `specs/sheep` (wool) or `specs/trout` (skin pattern, fins). `kit/legs.mjs` gives any
animal on hooves or paws (`paw: true`, see `specs/dog`) its four legs and its walk from a few joints and bone lengths; `order` and
`down` make a trot or a gallop (`specs/horse-gallop`). An elephant's pillar legs are in its own spec. For fur, darken
one material smoothly with `gain` (`specs/cat`); a second colour with a hard edge looks painted on. `model.mjs` exports one `creature`; the commands and checks above stay the same.

- **Bones first.** Look up the real joint heights and lengths, in metres. `tube` lays flesh along a bone, with a height and a width at
  each station; add a tube for each muscle that shows. Tubes melt together over `k`, so a leg that swings stays joined.
- `eye`, `lock` (hair), `sheet` (a feather or fin) and `loft` (a hoof, an ear) lie on top. `cut` takes away, for a nostril.
- `paint(name, u, up, side, p, body, upper)` colours each spot. Give a material and how light it is; draw a mark on the skin as
  `[skin, ['spot']]`. Keep real colours dark: the lamp lifts them.
- **Move it as the animal moves.** `build(t)` poses the body at any moment and has to end where it began. Take the order of the feet, how
  long each is down, and what folds with what from the real gait. Slow a fast beat down and say so in `moves`.
- **Which side is the top.** In `paint`, `up` is above on a tube that runs toward the head (right to left) and below on one that
  runs toward the tail. If a pale belly comes out on the back, flip it. Using the height `p[1]` avoids the question.
- **Fur is one skin.** Change how light the coat is (`['coat', 1.2]`) and fade it over a tenth of a metre. A second colour with a
  hard edge looks painted on, and it shows most where the head meets the neck. Loose `lock` tufts look like spikes: build a mane
  from soft tubes that melt together (see `specs/lion`).
- **Eyes need clear skin.** Place them with `outside` after the brow and face tubes, and look at the face up close.
- **An animal that has no `t` yet** can move without being posed anew: `moved(body, (p, name) => ...)` in `kit/critters.mjs` puts every piece
  through one function (`specs/puppy` wags, `specs/hamster` nibbles, `specs/lizard` bends as it runs). It must leave every point alone at `still`,
  so the library's picture, and the name it was given when shown blind, stay as they are.
- A moving animal is traced again at every moment, 20 to 24 of them, so any turn is lit correctly. If the file is
  over the limit: a larger `step` on hair, `join` on fine skin tones, fewer marks. `--keep` takes one to two minutes an animal.

## People

The kit cannot draw a face: a child it built looked like a wooden doll (2026-12-24). So people, faces and gestures are pictures from the
image model in the same look, cut out and kept as transparent WebP beside the SVGs (`source.kind` is `made`).

| Piece | Path |
|---|---|
| What is asked for, four to a sheet | `my-tutoring-app/qa/drawings/people/cast.mjs` |
| Words and emoji of each | `my-tutoring-app/qa/drawings/people/people.mjs` |
| Draw a sheet (about 6 cents, under the daily cap) | `node qa/drawings/people/make.mjs <folder> <sheet>` |
| Cut out and keep | `node qa/drawings/people/keep.mjs <folder> <ids> --keep`, then `node scripts/drawing-things.mjs` and `check_drawings.py <ids>` |

- **Make one move.** `python scripts/move_people.py <id>` from `backend/` lifts an arm or a hand off the still, bends it at its joint and films it
  (free, no model call). Add the figure to `FIGURES`: the outline of the limb, its joints, how far it swings. Look at
  `qa/drawings/previews/<id>-moving.jpg` close up, then `--keep` and `node scripts/drawing-moving.mjs`. It suits a limb that is clear of the body and only swings.
  Leave it still when the movement would show something the picture hides: clapping hands need the whole far palm, and a filled-in one looked like a smudge.
  Running and swimming change the whole body, so they stay still too.
- The sheets are in the project's files under `look-all/people`. `test-child` and `test-builder` set the style: start every new sheet from them.
- One cast: the same person is always the same drawing. Every feeling is on one child's face, so only the feeling differs.
- Say each adult's age, or they come out as teenagers. Say which arm goes with which leg.

## Living animals

A dog, a cat and an elephant also exist as live 3D, not SVG: they look at the child's finger, enjoy being stroked, take food and show how they
feel. They need WebGL 2; the drawing in the library stays the still picture, and the fallback.

| Piece | Path |
|---|---|
| Show one in the app | `<LivingAnimal animal="dog" />` (`src/components/lumina/components/LivingAnimal.tsx`) |
| Load, touch, sound, frame rate | `public/live-animals/live.js` |
| Springs, gaze, blinking, stroking, food | `public/live-animals/alive.js` |
| Drawing: fur, light, shadow, eyes | `public/live-animals/player.js` |
| One animal: bones, colours, habits | `public/live-animals/<id>.js` (dog and cat share `body.js` for legs) |
| Its skin | `public/live-animals/<id>.bin`, written only by `node scripts/live-animal-bake.mjs <id>` |

- The bones are the same tubes as in `kit/flesh.mjs`. `pose(P)` turns a set of numbers into bones; `mind.act` sets the numbers, always through
  `a.spring`, so nothing jumps.
- **Grow the skin again** after a change to the tubes, to `REST`, to `paint` or to `look.cell` and `look.detail`. `REST` holds the ears, mouth and
  trunk away from the body, because parts that touch there stay joined. A test fails when the skin and the bones no longer match.
- Slow devices get thinner fur first, then a less sharp picture. It stops off the screen and calms down for reduced motion.
- A canvas runs in a frame with no network, so it uses the kit's `Live3D` in place of `LivingAnimal` (`/canvas-primitive`); `qa/drawings/living/canvas/dog-kitchen.mjs`
  is the model. After a change to any file in `public/live-animals/`, run `node scripts/live-canvas.mjs dog-kitchen` again; a test fails until you do.
