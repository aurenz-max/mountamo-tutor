# The picture library

One checked picture per thing, kept once and reused by every activity. Decided with Chris on 2026-12-22.

## The look

There is no house style. Three were tried (outlined, painted, clay) and Chris turned all three down as too cartoonish: the pictures his son loves are of real trains and excavators. So each picture has a spec, and the spec decides how it looks.

- **Real things look real.** Machines, animals, food, tools and places are photographs or look like them.
- **Exact things are drawn by code.** Clocks, rulers, number lines, shapes and graphs never come from an image model.
- **People are undecided.** Made photographs of children are not used. Until Chris chooses, action words such as "jump" keep what they have today.
- **Drawn characters are undecided.** A story character may be drawn, with a look of its own in its spec.

## Writing a spec

Specs are in `backend/scripts/picture_specs/`. What makes a picture look generic is a spec that only names the thing. Say which one it is and what it is doing.

| Field | What to write | From the dump truck |
|---|---|---|
| `subject` | the exact type, size, colour and material | a heavy three-axle road dump truck with a red cab and a bare grey steel box |
| `moment` | one real thing happening, which shows what it is for | the box is raised and gravel is sliding out of the back |
| `view` | where the child is standing | its left rear quarter, the whole truck in the frame |
| `parts` | 2 to 8 facts someone who knows the thing would check, each one visible from that view | a tailgate hinged at its top edge, swung open at the bottom |
| `setting` | a plain place where it really works | a road-building site of flat packed dirt |

- `words` are the words it may stand for. `emoji` lists the emoji activities use for it today.
- `two_meanings: true` goes on every picture whose word means two things. "bat" is found only when the emoji says which bat.
- `look: "photo"` is a scene of its own. Add `cutout: true` for the same thing cut out, to count, drag or put on a canvas.
- `look: "object"` is a small everyday thing, cut out. Six share a sheet, so each costs a sixth as much.
- No brand names, logos, writing or real people, and nothing about any child.

The camera, light and wear rules shared by every photo are in `scripts/make_pictures.py`: child's standing height, plain daylight, dust and scuffs where use leaves them.

## The check

Every picture is checked by GPT-6 Luna before it is kept.

1. **Named without being told.** The checker says what it sees, and one of its names has to be the word.
2. **Part by part.** It says what it sees at each of the spec's `parts` and marks it right, wrong or out of sight.
3. **Made badly.** Not like a photograph, readable writing, a face on an object, or a part that could not work.

A picture that fails is checked once more, because the check sometimes misreads a good one, and is then made again once. On 13 trial pictures it turned down all four cartoon excavators and both trucks held against the other truck's spec. It also turned down three good photographs over scenery running out of the frame, and later cut-outs of two machines that were fine; the wording was changed for both. It is a filter and not a judge of facts: a person should look over each batch.

## How an activity gets one

1. The activity calls `usePictureSet(words)` (`utils/pictures.ts`) and draws each with `LuminaPicture`.
2. `POST /api/pictures/find` looks up each word, and its emoji where the word has two meanings. Only an exact word or a listed other name matches. There is no "closest" match, because the picture is often the question.
3. The files come from `/api/pictures/file/...`. Each name is a hash of its file, so browsers keep them for good.
4. A word with no picture is counted in `logs/pictures-wanted.json` (lower-case words only, and nothing about who asked). `make_pictures.py --wanted` lists them for the next batch. Nothing is made while a child waits, and nothing is spent without someone running the script.

What a child sees follows three rules. Pictures show only when every card in the set has one, since one photo among three emoji is a hint. An item never changes once it has been seen. After 0.9 seconds without an answer, the emoji stay.

`PictureVocabulary` is the first activity on it.

## Cost

Measured on 2026-12-22, at full price:

| | Each |
|---|---|
| Photo | 4.3 cents |
| Photo and its cut-out | 9 cents |
| Everyday object, six to a sheet | 0.6 cents |
| Checking | under 0.1 cents |

150 photos with cut-outs and 500 objects would be about $17, or about $22 if three in ten have to be made again. OpenAI's Batch API is half price, but has not been tried here.

## Still to do

- **Let lesson writers use it.** Picture Vocabulary's generator allows only single words that have an emoji, so it cannot write "dump truck" yet. It should be offered the library's words.
- **Real photographs as a second source.** For real things a public-domain or CC0 photo is true by definition. The index's `source` has room for `{"kind": "photo", "by", "licence", "from"}`. Each would pass the same check, and the credit would be kept.
- **A storage bucket before a large batch.** Files are in this public repo now (1 MB). At 150 photos and 500 objects they would be about 45 MB.
- **Canvases.** Their frame has no network, so the host has to pass pictures in with the page.
- **Movement and vector files.** OpenAI makes GIFs of 2 to 16 frames and SVG files. A six-frame jump cost 2 cents and looped well. An SVG excavator cost 7 cents with GPT-6.1 Sol and is a drawing, so it suits diagrams and not this look.
