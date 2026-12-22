# Breaking a subskill into its parts

A parent asks "how is my daughter doing with this?" A score can't answer. We want the few small parts under a subskill
that a child can have or lack one at a time, so the answer is "she has s, a, t and n but mixes up i and a". Finding that
a subskill does NOT break down is as useful as a good breakdown. Never force one.

A **part** must pass all four:

1. One problem can show it right or wrong on its own.
2. A child can have one part and lack another. If they always come together, it is one part.
3. It will be met again and again, so a tally means something.
4. It changes what you would do next.

Not parts: activities, materials or formats, groups to sort into, a harder version of another part, "understands X",
levels of confidence, things any lesson has.

## Fields

- **shape**, one of:
  - `items`: a closed set learned one by one (letters, shape names, pronouns). Parts = the items.
  - `cases`: one ability that is easy in some situations and hard in others. Parts = the situations that really differ.
  - `steps`: a procedure that fails at a particular step. Parts = the steps.
  - `whole`: no parts worth tallying. `parts` is `[]`. Say in `note` what a grown-up would write down instead.
- **parts**: at most 8, and at least 2, except `items`, where the set is what the subskill names. If the set is open (words, objects),
  do not make up a list: use `cases` or `whole`, or name the shared set in `borrows`. If you had to supply a small standard set, say so in `problem`.
- **borrows**: what this subskill reuses from another skill. A miss there counts there, not here. Use the names in the
  table below. For something important that is missing, write `new: <name>`. `[]` if none.
- **mix_ups**: up to 3 wrong answers that tell you something: `see` is what you would see, `means` is what it shows. No generic ones.
- **check**: one problem that tests one named part, copied exactly from `parts`. `null` for `whole`.
- **evidence**: `tap` (the app sees it in a tap or drag), `say` (the app hears a short answer), `watch` (only a grown-up can judge it).
- **fit**: `clean`, `partly` or `no`: how well the idea of parts worked here. `whole` is always `no`.
- **problem**: one line if the subskill's own wording gets in the way (two skills in one, an activity rather than a skill, a duplicate). `""` if fine.
- **note**: anything a reader needs. `""` if nothing.

The curriculum often has separate subskills for recognizing, saying and writing the same letters. Then the ability is
the subskill, and the parts are only the letters.

## Shared names for `borrows`

| Area | Names |
|---|---|
| Letters | `letter names` · `letter sounds` · `letter writing` · `joining sounds into a word` · `hearing rhymes` · `hearing first and last sounds` |
| Counting | `number words in order` · `touches each thing once` · `last number is how many` · `gives the number asked for` · `reading numerals` |
| Comparing | `more and fewer` · `size words` · `sorting by kind` · `same and different` · `measuring with units` |
| Order and place | `position words` · `first to tenth` · `days and seasons` · `what comes first, next, last` |
| Words | `shape names` · `question words` · `describing words` · `everyday words` |
| Reading | `retelling a story` · `reading a simple chart` |
| Hands | `drag and let go` · `tap or click` |

## Examples

```json
[
{"id":"Letter-Sound Group 1: s, a, t, i, p, n","shape":"items",
 "parts":["s","a","t","i","p","n"],"borrows":[],
 "mix_ups":[{"see":"says the letter's name (\"ess\")","means":"knows the letter, not that it has a sound"},{"see":"i and a swapped","means":"hears the two short vowels as one"}],
 "check":{"part":"p","problem":"Show p. What sound does it make?"},"evidence":"say","fit":"clean","problem":"",
 "note":"Finding the letter and writing it are other subskills in the curriculum, so ability is not a second list here."},
{"id":"Count up to 10 objects in various arrangements","shape":"steps",
 "parts":["says the numbers in order to 10","touches each thing once","keeps track when things are scattered or in a ring","knows the last number said is how many"],"borrows":[],
 "mix_ups":[{"see":"one too many in a ring","means":"lost where the count started"},{"see":"asked how many, counts all over again","means":"does not yet know the last number is the answer"}],
 "check":{"part":"knows the last number said is how many","problem":"After counting 6 ducks: so how many ducks?"},"evidence":"tap","fit":"clean","problem":"","note":"Listing 1 to 10 as parts would be wrong: a child who can count 7 can count 6."},
{"id":"Compare two groups of up to 5 (more than, less than, equal to)","shape":"cases",
 "parts":["which has more","which has fewer","the same","the bigger-looking group has fewer things"],"borrows":["touches each thing once"],
 "mix_ups":[{"see":"picks the longer row","means":"judges by length, not number"},{"see":"picks more when asked for fewer","means":"does not know the word fewer"}],
 "check":{"part":"the bigger-looking group has fewer things","problem":"3 spread-out cars and 5 close together. Which has more?"},"evidence":"tap","fit":"clean","problem":"","note":""},
{"id":"Decode CVC words with short a","shape":"steps",
 "parts":["says each sound in order","joins the sounds into a word","reads the vowel as short a"],"borrows":["letter sounds"],
 "mix_ups":[{"see":"\"c, a, t ... dog\"","means":"knows the sounds, cannot join them yet"},{"see":"reads pan as pin","means":"the vowel is not secure"},{"see":"says a real word with the same first letter","means":"guesses from the first letter"}],
 "check":{"part":"joins the sounds into a word","problem":"Read: map"},"evidence":"say","fit":"clean","problem":"","note":"The words are not parts: reading cat but not map is about m and p, which belong to letter sounds."},
{"id":"Answer \"why\" questions about character actions in read-alouds using evidence","shape":"cases",
 "parts":["the reason is said in the story","the reason has to be worked out from what happened"],"borrows":["question words"],
 "mix_ups":[{"see":"says what happened, not why","means":"answers a what question"},{"see":"gives a reason from their own life","means":"not using the story"}],
 "check":{"part":"the reason has to be worked out from what happened","problem":"Bear shut the door and put on a hat. Why?"},"evidence":"say","fit":"partly","problem":"","note":"Two cases is all there is. The rest depends on the story, so keep the child's own words beside the tally."},
{"id":"Participate in creating and following simple class agreements through group consensus","shape":"whole",
 "parts":[],"borrows":[],"mix_ups":[],"check":null,"evidence":"watch","fit":"no","problem":"An activity, and it needs a group.",
 "note":"A grown-up could note: suggested a rule, kept to it, reminded someone kindly."}
]
```
