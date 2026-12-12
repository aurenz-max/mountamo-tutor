/**
 * Named language arts misconceptions. Same contract as mathMisconceptions.ts:
 * a stable id, the wrong rule (`idea`) and what it looks like in the child's
 * reading, spelling, choice or answer (`wrongAction`). Ids are not tied to a
 * grade: the same wrong rule is listed under subskills in several grades.
 *
 * Written in Lumina's own words. The Marble Skill Taxonomy
 * (github.com/withmarbleapp/os-taxonomy) was a reference for which errors to
 * cover; none of its text is copied here.
 */
import { M, type KnownMisconception } from './types';

export const LITERACY_MISCONCEPTIONS: readonly KnownMisconception[] = [
  // ── Reading words ─────────────────────────────────────────────────────────────
  M('decode.vowel-says-name',
    'A single vowel letter always says its own name.',
    'Reads cat as "Kate" and bed as "bead"; picks the long-vowel picture for a three-letter word.'),
  M('decode.final-e-sounded',
    'An e at the end of a word is sounded like any other letter.',
    'Reads robe as "robby" and tune as "tunny", with an extra beat at the end.'),
  M('decode.final-e-ignored',
    'An e at the end of a word does nothing, so the vowel before it keeps its short sound.',
    'Reads cape as "cap" and pine as "pin"; says the two words of such a pair sound the same.'),
  M('decode.cluster-one-sound',
    'Two consonants side by side make one sound, so only one of them is read.',
    'Reads flag as "fag" or "lag", and sand as "sad".'),
  M('decode.irregular-sounded-out',
    'Every word can be read by giving each letter its usual sound.',
    'Reads said to rhyme with paid, come to rhyme with home, and was to rhyme with gas.'),
  M('decode.first-letter-is-enough',
    'The first letter is enough to tell what a word is.',
    'Reads went as "want" and there as "then": the start is right, the rest is not, and the word may not fit the sentence.'),
  M('decode.context-guess',
    'Any word that makes sense in the sentence is the right word, whatever its letters are.',
    'Reads "pony" as "horse" or "big" as "large": the sentence still makes sense but the letters do not match.'),
  M('read.sense-not-checked',
    'Reading is saying a word for each printed word; the sentence does not have to make sense.',
    'Reads "The cows went to the born" and carries on; says a sentence that makes no sense was read correctly.'),

  // ── Spelling ──────────────────────────────────────────────────────────────────
  M('spell.vowel-left-out',
    'Only the consonants in a word need a letter.',
    'Writes pg for pig and bd for bed.'),
  M('spell.long-vowel-single-letter',
    'A long vowel is written with one letter, the letter whose name is heard.',
    'Writes cak for cake, bot for boat and tran for train.'),
  M('spell.r-vowel-left-out',
    'The letter r already says the vowel sound in front of it, so no vowel letter is needed.',
    'Writes brd for bird, cr for car and trn for turn.'),
  M('suffix.ed-by-sound',
    'The past ending is written the way it sounds.',
    'Writes jumpt for jumped, playd for played and wantid for wanted.'),
  M('suffix.added-without-change',
    'An ending is joined on and the base word never changes.',
    'Writes runing, hoped for hopped, bakeing and smileed.'),
  M('suffix.always-double',
    'The last consonant is always doubled before an ending.',
    'Writes jumpping, bakking and lookked.'),
  M('plural.always-just-s',
    'Every noun is made plural by writing an s after it and changing nothing else.',
    'Writes boxs, babys, foots and mouses.'),

  // ── Capital letters ───────────────────────────────────────────────────────────
  M('capital.mixed-anywhere',
    'Capital and small letters are two ways to write the same letter and can be mixed anywhere in a word.',
    'Writes mIa, saM or beN: the letters are right and the capitals fall in the middle or at the end.'),
  M('capital.sentence-start-only',
    'A capital letter is only for the first word of a sentence.',
    'Fixes the first word and leaves names, places and the word i in small letters later in the sentence.'),
  M('capital.people-names-only',
    'Only the names of people are proper nouns and get a capital.',
    'Gives Sam a capital but leaves france, monday and rover in small letters, or sorts London as a common noun.'),
  M('capital.important-common-noun',
    'A word for an important person or place is a name, so it gets a capital.',
    'Writes Teacher, City and School in the middle of a sentence, or sorts teacher and city as proper nouns.'),

  // ── End marks and sentences ───────────────────────────────────────────────────
  M('endmark.only-period',
    'Every sentence ends with a period.',
    'Puts a period after questions and shouts as well as statements, even after "Who is there".'),
  M('endmark.question-word-needed',
    'A sentence is a question only when it starts with a word such as who, what or where.',
    'Puts a question mark on "Where is it" but a period on "Do you like pie" and "Can we go".'),
  M('endmark.exclamation-for-nice',
    'An exclamation mark goes on any sentence about something good.',
    'Puts an exclamation mark on calm statements such as "I have a cat" or "We had cake", but not on "Watch out".'),
  M('sentence.fragment-is-enough',
    'A group of words that names something is a sentence.',
    'Writes or accepts "The big brown dog." or "In the park." as a whole sentence, with a capital and a period.'),

  // ── Commas ────────────────────────────────────────────────────────────────────
  M('comma.after-every-part',
    'A comma goes after each word or part, including the last joining word.',
    'Writes "milk, eggs, and, bread" or "14, Oak, Street, Denver, CO".'),
  M('comma.date-after-month',
    'In a date the comma separates the month from the day.',
    'Writes "May, 12 2023" and leaves no comma before the year.'),

  // ── Nouns and pronouns ────────────────────────────────────────────────────────
  M('pronoun.object-form-as-subject',
    'Him, her, me and them can do the same job as he, she, I and they.',
    'Writes or picks "Him runs fast" and "Her cooks".'),

  // ── Verbs ─────────────────────────────────────────────────────────────────────
  M('verb.only-visible-movement',
    'A verb is something you can see a body move to do.',
    'Finds run and jump but says there is no verb, or picks a noun, in "The baby sleeps" or "I like soup".'),

  // ── Word meaning ──────────────────────────────────────────────────────────────
  M('wordrel.met-together-is-match',
    'Words that are often met together belong together, whatever link was asked for.',
    'Matches happy with smile for "same meaning", fast with car for "opposite", or dog with bone for "same kind".'),
  M('wordrel.same-and-opposite-swapped',
    'When words are matched by meaning, "same" and "opposite" are taken the wrong way round.',
    'Picks cold when asked for the same as hot, or quick when asked for the opposite of fast.'),
  M('sort.by-look-or-letter',
    'Things belong together when they share a color, a shape or a first letter.',
    'Groups apple with a red car, or bus with banana, and explains it by the color or the letter.'),

  // ── Main idea and details ─────────────────────────────────────────────────────
  M('detail.any-true-fact-supports',
    'Any true statement about the subject supports the point.',
    'Picks a fact from the text that is on the same subject but does nothing for the main idea, lesson or claim.'),
  M('detail.interesting-is-important',
    'The most surprising or fun fact is the most important one.',
    'Picks the odd or funny fact and leaves out the plain one the text depends on.'),
  M('text.own-knowledge-as-answer',
    'What the reader already knows counts as what the text says.',
    'Answers from home or from other books, against or outside what the passage said.'),

  // ── Order, cause and structure ────────────────────────────────────────────────
  M('sequence.order-of-mention',
    'Things happened in the order the text tells them.',
    'From "Before he ate, he washed his hands" puts eating first.'),

  // ── Stories ───────────────────────────────────────────────────────────────────
  M('story.object-as-character',
    'Anything named in a story is a character.',
    'Lists the mitten, the boat or the tree as characters although they do and say nothing.'),
  M('story.first-named-is-main',
    'The main character is whoever is named first.',
    'Picks the person in the opening line although the story follows someone else.'),
  M('retell.favorite-part',
    'Retelling a story means telling its best part.',
    'Tells the most exciting event and stops, with no beginning and no ending.'),
  M('predict.what-i-want',
    'A prediction is what the reader would like to happen.',
    'Picks a happy or funny next event that goes against the clues.'),
  M('theme.topic-is-message',
    'The message of a story is the thing it is about.',
    'Answers "a race", "a lion" or "friendship" and makes no statement about it.'),
  M('theme.plot-is-message',
    'The message of a story is what happened in it.',
    'Answers "The tortoise won the race" or "The boy lost his sheep".'),
  M('theme.any-good-advice',
    'Any good advice is the lesson of any story.',
    'Picks "be kind" or "always share" for a story about something else, such as planning ahead.'),

  // ── Questions ─────────────────────────────────────────────────────────────────
  M('question.telling-is-asking',
    'Saying something about the subject is asking a question.',
    'Says "I have a dog" or "The moon is big" when told to ask a question.'),
];
