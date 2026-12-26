# The picture library

Checked pictures of real things, kept and reused by every activity. Decided with Chris on 2026-12-22.

1. A lesson needs a picture of something. The library is looked in first.
2. If it is not there, it is made through OpenAI, checked, and kept.
3. The next lesson that needs it finds it. A thing used again gets another picture, up to four, and the one shown least comes first.

## Where pictures are

| Folder | What | Written by |
|---|---|---|
| `backend/assets/pictures` | photographs that ship with the app | `scripts/make_pictures.py`, or copied from the folder below |
| `backend/assets/pictures-drawn` | SVGs drawn by us, and people as WebP | by hand |
| `~/.lumina/pictures`, or `LUMINA_PICTURES_DIR` | photographs made on demand | `app/services/picture_maker.py` |

Each has an `index.json`. The last is outside the checkout, so the dev server and the Windows app on one computer share it and no branch change loses it. Its `state.json` holds how often each picture was shown, the words that could not be made, and what was spent each day. Nothing in it says who asked.

## The look

There is no house style. Three were tried (outlined, painted, clay) and Chris turned all three down as too cartoonish: the pictures his son loves are of real trains and excavators. So each picture has a spec, and the spec decides how it looks.

- **Real things look real.** Machines, animals, food, tools and places are photographs or look like them.
- **Exact things are drawn by code.** Clocks, rulers, number lines, shapes and graphs never come from an image model.
- **People are undecided.** Made photographs of children are not used. Until Chris chooses, action words such as "jump" keep what they have today.
- **Drawn characters are undecided.** A story character may be drawn, with a look of its own in its spec.

## Writing a spec

On demand, GPT-6 Luna writes the spec under these same rules (`SPEC_RULES`). Specs written by hand are in `backend/scripts/picture_specs/`. What makes a picture look generic is a spec that only names the thing. Say which one it is and what it is doing.

| Field | What to write | From the dump truck |
|---|---|---|
| `subject` | the exact type, size, colour and material | a heavy three-axle road dump truck with a red cab and a bare grey steel box |
| `moment` | one real thing happening, which shows what it is for | the box is raised and gravel is sliding out of the back |
| `view` | which side the camera sees | its left rear quarter, the whole truck in the frame |
| `parts` | 2 to 8 facts someone who knows the thing would check, each one visible from that view | a tailgate hinged at its top edge, swung open at the bottom |
| `setting` | a plain place where it really works | a road-building site of flat packed dirt |

- `words` are the words it may stand for. `emoji` lists the emoji activities use for it today.
- `two_meanings: true` goes on every picture whose word means two things. "bat" is found only when the emoji says which bat.
- `look: "photo"` is a scene of its own. Add `cutout: true` for the same thing cut out, to count, drag or put on a canvas.
- `look: "object"` is a small everyday thing, cut out. Six share a sheet, so each costs a sixth as much.
- `lesson` is what an activity needs to ask about the thing: its `category`, a `clue` that never says the word, and a `stand_in` emoji. Every picture of one thing has the same.
- No people, except an operator inside a machine. No brand names, logos or writing, and nothing about any child.

The camera, light and wear rules shared by every photo are in `picture_maker.py`: a camera about a metre up, plain daylight, dust and scuffs where use leaves them.

## The check

Every picture is checked by GPT-6 Luna before it is kept.

1. **Named without being told.** The checker says what it sees, and one of its names has to be the word.
2. **Part by part.** It says what it sees at each of the spec's `parts` and marks it right, wrong or out of sight.
3. **Made badly.** Not like a photograph, readable writing, a face on an object, a person, or a part that could not work.

A picture that fails is checked once more, because the check sometimes misreads a good one, and is then made again once. On 13 trial pictures it turned down all four cartoon excavators and both trucks held against the other truck's spec. It also turned down three good photographs over scenery running out of the frame, and later cut-outs of two machines that were fine; the wording was changed for both. It is a filter and not a judge of facts: a person should look over each batch.

## How an activity gets one

1. The activity calls `useActivityPictures(activity, open, all)` (`utils/pictures.ts`) with the open item's words and every item's words, and draws each with `LuminaPicture`. In a lesson on a word's sounds it marks each word `exact`: a cup photo that looks like a drinking glass would teach the wrong first sound, so it is left out.
2. `POST /api/pictures/find` looks up each word, and its emoji where the word has two meanings. Only an exact word or a listed other name matches. There is no "closest" match, because the picture is often the question.
3. The files come from `/api/pictures/file/...`. Each name is a hash of its file, so browsers keep them for good.
4. A word with no picture is made and kept: `find` says it is wanted, and the page sends it to `POST /api/pictures/make` without waiting. That request stays open until the picture is kept, because Cloud Run gives no CPU to work that goes on after an answer. A word we have drawn is not: no photograph is bought for it, unless a lesson is about that very thing and the other pictures in it are photographs. The answer says it is being made, and the activity asks again when a later item opens.

A lesson writer asks before the activity exists: `POST /api/pictures/for-lesson` with the topic. It answers with the few things the topic is about, each with its picture, and waits up to a minute for ones being made. "Excavators at work" gave excavator, bulldozer and dump truck. "Counting to ten" gave none, and the lesson used its usual words.

Before anything is made for a lesson, what is stored is looked through twice. An exact word wins. For what is left, `PictureChoice` (`services/picture_choice.py`) gives gpt-6-luna the closest stored records and asks which one shows the thing; "nothing fits" is a normal answer, and only then is a photo made. `python scripts/find_pictures.py` lists and searches both folders free, and with `--need` runs the same choice.

What a child sees follows three rules. Pictures show only when every card in the set has one, since one photo among three emoji is a hint, and photographs are never mixed with drawings. An item never changes once it has been seen. After 0.9 seconds without an answer, the emoji stay.

A drawing with a `moving` form stays still while the child has to choose, count, sort or drag. It moves:

- by itself, when it is the one main picture of a lesson that shows or explains the thing (`moves="by-itself"` on `LuminaPicture` and `LuminaDrawn`; the whole and inside views of `LuminaThreeViews` do so on their own);
- once the child has the answer (`moves`), as the reward.

One picture moves at a time, a tap stops it, and all hold still when the device asks for less motion. A drawing marked `"calm": true` in its `spec.json` (a star, a cake) moves only as a reward. `things/moving.json` (`scripts/drawing-moving.mjs`) says where each moving file lies over its still, so nothing jumps when one takes the other's place. A thing's inside can move too (`insideMoving`): the heart beats, the lungs breathe, the toaster pops.

What is never made: people, feelings, actions, brands and characters, anything frightening, and exact things that code draws. A word with a capital letter is never sent out, because it may be a name. A word that was refused or failed its check is left alone for a week.

`PictureVocabulary` is the first activity on it.

## Shared between computers

Set `LUMINA_PICTURES_BUCKET` in the backend settings to a Google Cloud Storage bucket, and pictures made on demand are shared through it (`services/picture_cloud.py`). The folder stays the working copy, so lessons go on when the bucket cannot be reached. What ships with the app is not copied there.

- A computer syncs when a lesson asks for pictures and ten minutes have passed, and always just before and after it makes one. What another computer already made is not bought again.
- The daily limit and the refused words are shared too. Without that, a hosted backend would forget what it spent each time it restarted.
- A hosted backend (Cloud Run) keeps the list and fetches a file when a page asks for it.
- Times shown stay on each computer.
- The backend signs in with the Firebase admin key if it is there, or else as the account it runs under. That account needs `roles/storage.objectUser` on the bucket. The bucket stays private: pages get files from the backend.
- To take a picture away everywhere, mark it and do not delete it: `gcloud storage objects update gs://BUCKET/files/HASH.webp --update-custom-metadata=removed=yes`

## Pictures drawn for a lesson

A scene such as "leaders sign a paper in 1776" is asked for by a description, not a word, so it is not in the library above. `drawPicture` (`my-tutoring-app/src/components/lumina/service/pictures/drawPicture.ts`) draws all of these, and each is kept under a hash of its full request: `scenes/<key>.jpg` in the bucket, and in `scenes/` of the folder on disk. The same request, such as a saved lesson opened again, gets the kept picture. A lesson written anew words its requests differently and pays for new ones.

- `POST /api/pictures/scene/find` and `/scene/keep` answer only the generation server, by `LUMINA_GENERATION_SIGNING_KEY`. Without that key, a sign-in or the backend, pictures are drawn and not kept.
- What was asked is not stored, only its hash. Pictures the live tutor asks for are never kept: they are checked after drawing and may be wrong.
- To have one drawn again, mark it `removed=yes` as above.

## Drawings

`assets/pictures-drawn/` holds SVG drawings made here, not by a model at run time. People, faces and gestures are the exception: they are WebP pictures from the image model (`my-tutoring-app/qa/drawings/people`). Each is a small 3D model in `my-tutoring-app/qa/drawings/specs/<id>/`, turned into SVG by `scripts/drawing-make.mjs`. Animals are built from bones and muscles instead of solid pieces, and a moving one is redrawn at every moment. They share the photo record's shape, have ids ending in `-drawing`, and add two forms: `drawing` (still, the default) and `moving`. A set of cards is all drawings or all photographs, and takes turns when both cover it. How to draw one: `.claude/skills/draw-picture/SKILL.md`.

## Cost

Measured on 2026-12-22, at full price:

| | Each |
|---|---|
| Photo | 4.3 cents |
| Photo and its cut-out | 9 cents |
| Everyday object, six to a sheet | 0.6 cents |
| Checking | under 0.1 cents |

On demand a photo took 40 to 50 seconds from word to kept, with four made at once in the same time. `LUMINA_PICTURES_DAILY_USD` in the backend settings is the most a day may cost: 2 dollars unless changed, about 40 photos, and 0 turns making off. It needs `OPENAI_API_KEY` there too; without one, lessons use what is stored. The limit is read when an order starts, so orders running side by side can pass it by a few cents.

## Drawings as things in an activity

A canvas or an activity shows a drawing in place of an emoji: something to count, sort or drag. The library's SVGs are too heavy for that (324 KB in the middle), so `scripts/drawing-things.mjs` makes a light copy of each: 400 pixels, trimmed, no floor shadow, 4 MB for all of them. They are in `my-tutoring-app/public/things/`, listed in `components/lumina/things/things.json` under the library's own ids and found by emoji.

- **Canvases:** the kit's `<Drawn>` in place of an svg `<text>`. The frame has no network, so the page asks the host and the host sends the pictures in. `scripts/canvas-drawn.mjs <id>` rewrites a canvas; run `canvas-check` and look at it afterwards.
- **Native activities:** `drawnSet` for everything on screen together, then `LuminaDrawn`, or `LuminaDrawnSvg` inside an svg. `LuminaPlace` paints a place behind them (`placeFor` picks one from the emoji), from the canvases' own art kit (`service/gen-display/artSource.ts`; run `scripts/place-art.mjs` after changing it).

Rules, so a drawing never gives an answer away:

- Either everything on a screen is a drawing or nothing is. One drawing among emoji stands out.
- Two emoji on one screen never share a drawing (🐶 and 🐕).
- A drawing of several (dice, coins) never stands for one thing.
- An activity about colour keeps its emoji, since a drawing's colours are its own. So does any canvas that names a thing by its colour: "red car" shows a red emoji, and our car is blue. The gate does not catch this.
- A painted place holds nothing the child could count as one of the things.

A real animal needs about 44 pixels to be told apart. A face emoji that plays a character stays a character (`Buddy`), not a real animal.

## Questions about a thing's parts

The Knowledge Check can ask a child to touch a part on a drawing ("Which part scoops up the dirt?"). The questions are written by hand in `components/lumina/things/partQuestions.ts`, and the drawing's labels give the key. Only the excavator has them so far. To add a thing, write asks that each fit one of its shown parts and no other.

## Still to do

- **More activities.** Picture Vocabulary, Rhyme Studio, Letter Sound Link, Phoneme Explorer, CVC Speller, Word Sorter and Flashcards ask. Another one calls `useActivityPictures` when showing, and `lessonPictureWords` when writing if its words can follow the pictures.
- **Real photographs as a second source.** For real things a public-domain or CC0 photo is true by definition. The index's `source` has room for `{"kind": "photo", "by", "licence", "from"}`. Each would pass the same check, and the credit would be kept.
- **Canvases and activities that still show emoji.** `node scripts/canvas-drawn.mjs` lists the canvases that can change and the emoji the others have no drawing for.
- **Moving drawings in canvases.** The native activities ask for them. The canvas kit's `Drawn` and `Views` still show only stills.
