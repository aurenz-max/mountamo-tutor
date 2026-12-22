/**
 * The small steps of letters, sounds and first reading, from age 4 to the end of kindergarten (USER 2026-12-22: "don't
 * put too much range into 1 canvas, break down as needed into separate canvases for large skill leaps"). Each canvas
 * teaches one new idea, and names here the canvases that taught everything else it asks for. `playDays.test.ts` holds
 * the play days and their sessions to it: a canvas comes only on a later day than every canvas it needs.
 *
 * The order of the letters (s a t, i p n, m d c, k e h, r g o, u l f, b j w, v y z, x q) lets a child read short words
 * early. x and q have names here and no sound canvas: neither has one clean sound to say alone.
 */
export const LITERACY_NEEDS: Record<string, readonly string[]> = {
  // Age 4: tell letters apart, then twelve capital letters by name, three at a time.
  'letter-twins': ['letter-cookies'],
  'letter-maker': ['letter-twins'],
  'is-it-writing': ['letter-twins'],
  'letter-names-sat': ['letter-twins'],
  'letter-names-ipn': ['letter-names-sat'],
  'letter-names-mdc': ['letter-names-ipn'],
  'letter-names-keh': ['letter-names-mdc'],
  // Listening: beats, then words that end the same.
  'echo-drums': [],
  'sound-boxes': [],
  'clap-the-word': ['echo-drums'],
  'do-they-rhyme': ['clap-the-word'],
  'finish-the-rhyme': ['do-they-rhyme'],

  // Ready for kindergarten: the other letters by name.
  'letter-hunt': ['letter-names-mdc'],
  'letter-names-rgo': ['letter-names-keh'],
  'letter-names-ulf': ['letter-names-rgo'],
  'letter-names-bjw': ['letter-names-ulf'],
  'letter-names-vyz': ['letter-names-bjw'],
  'letter-names-xqs': ['letter-names-vyz'],
  'key-letters': ['letter-names-mdc'],
  'name-tag': ['letter-names-keh'],
  'mend-the-letter': ['letter-maker', 'letter-names-keh'],
  // Small letters: the same shape as the big one first, then a little different, then very different.
  'partners-look-alikes': ['letter-names-sat'],
  'partners-look-alikes-2': ['partners-look-alikes'],
  'big-and-little-letters': ['partners-look-alikes'],
  'partners-small-tfijy': ['partners-look-alikes-2'],
  'say-the-names-satip': ['letter-names-ipn', 'partners-small-tfijy'],
  'abc-a-to-g': ['letter-names-rgo'],
  'abc-h-to-n': ['abc-a-to-g', 'letter-names-ulf', 'letter-names-bjw'],
  // Listening: words in a sentence, beats and words joined and taken apart, first sounds.
  'rhyme-pairs': ['finish-the-rhyme'],
  'let-go-the-odd-one': ['rhyme-pairs'],
  'word-steps': [],
  'robot-talk': ['clap-the-word'],
  'rain-and-bow': ['robot-talk'],
  'drive-a-word-away': ['rain-and-bow'],
  'first-sound-basket': ['clap-the-word'],
  'sound-spy': ['first-sound-basket'],
  'first-sound-hold': ['sound-spy'],
  'word-in-two-pieces': ['robot-talk', 'first-sound-hold'],
  // The sound a letter stands for, once its name and a first sound are known.
  'letter-sounds-sat': ['letter-names-sat', 'sound-spy'],
  'letter-sounds-ipn': ['letter-sounds-sat', 'letter-names-ipn'],
  'letter-sounds-mdc': ['letter-sounds-ipn', 'letter-names-mdc'],
  'say-the-sounds-satip': ['letter-sounds-ipn', 'first-sound-hold'],
  'first-letter': ['letter-sounds-mdc'],
  'letter-board': ['letter-sounds-mdc'],
  'finish-the-word': ['first-letter', 'word-in-two-pieces'],

  // Kindergarten: the other letter sounds, three at a time, each group then said from memory.
  'letter-sounds-keh': ['letter-sounds-mdc', 'letter-names-keh'],
  'letter-sounds-rgo': ['letter-sounds-keh', 'letter-names-rgo'],
  'letter-sounds-ulf': ['letter-sounds-rgo', 'letter-names-ulf'],
  'letter-sounds-bjw': ['letter-sounds-ulf', 'letter-names-bjw'],
  'letter-sounds-vyz': ['letter-sounds-bjw', 'letter-names-vyz'],
  'say-the-sounds-nmdch': ['say-the-sounds-satip', 'letter-sounds-keh'],
  'say-the-sounds-erogk': ['say-the-sounds-nmdch', 'letter-sounds-rgo'],
  'say-the-sounds-ulfbj': ['say-the-sounds-erogk', 'letter-sounds-bjw'],
  'say-the-sounds-wvyzn': ['say-the-sounds-ulfbj', 'letter-sounds-vyz'],
  'letter-post': ['letter-sounds-bjw'],
  'all-letter-post': ['letter-post', 'letter-sounds-vyz'],
  // The small letters that look different, and every small letter by name.
  'partners-small-mnhl': ['partners-small-tfijy'],
  'partners-small-aerdg': ['partners-small-mnhl', 'big-and-little-letters'],
  'say-the-names-nmdck': ['say-the-names-satip', 'partners-small-mnhl'],
  'say-the-names-ehrgo': ['say-the-names-nmdck', 'partners-small-aerdg'],
  'say-the-names-ulfbj': ['say-the-names-ehrgo'],
  'say-the-names-wvyzx': ['say-the-names-ulfbj', 'letter-names-xqs'],
  'case-jars': ['partners-small-aerdg', 'letter-names-xqs'],
  'abc-o-to-u': ['abc-h-to-n'],
  'abc-v-to-z': ['abc-o-to-u'],
  'alphabet-bug': ['abc-v-to-z'],
  // Sounds alone: the other places in a word, sounds joined, counted and taken off.
  'rhyme-house': ['let-go-the-odd-one'],
  'first-sound-quick': ['first-sound-hold'],
  'last-sound': ['first-sound-quick'],
  'middle-sound': ['last-sound', 'three-sounds-one-word'],
  'two-sounds-one-word': ['word-in-two-pieces'],
  'three-sounds-one-word': ['two-sounds-one-word'],
  'count-the-sounds': ['three-sounds-one-word'],
  'drive-a-sound-away': ['drive-a-word-away', 'first-sound-quick'],
  // Reading: letters joined into a word, one vowel at a time, then vowels mixed, then a few words.
  'slide-and-read': ['three-sounds-one-word', 'letter-sounds-rgo', 'finish-the-word'],
  'read-short-a': ['slide-and-read', 'say-the-sounds-nmdch'],
  'read-short-i': ['read-short-a'],
  'read-short-o': ['read-short-i', 'letter-sounds-rgo'],
  'read-short-u': ['read-short-o', 'letter-sounds-bjw'],
  'read-short-e': ['read-short-u', 'letter-sounds-bjw'],
  'read-mixed-short-words': ['read-short-e'],
  'sight-words-i-see-the': ['say-the-names-satip'],
  'sight-words-my-go-to': ['sight-words-i-see-the'],
  'sight-words-can-we-like': ['sight-words-my-go-to'],
  'sight-words-is-it-in': ['sight-words-can-we-like'],
  'sight-words-you-and-a': ['sight-words-is-it-in'],
  'read-a-few-words': ['read-mixed-short-words', 'sight-words-is-it-in'],
  'peg-the-sentence': ['read-a-few-words', 'sight-words-can-we-like'],
  'book-pig-and-cat': ['read-a-few-words', 'sight-words-you-and-a'],
  'book-fox-and-hen': ['book-pig-and-cat', 'peg-the-sentence'],
  'label-it': ['read-mixed-short-words'],
  // Writing the small letters, one kind of stroke at a time.
  'trace-straight': ['letter-trails'],
  'trace-round': ['trace-straight'],
  'trace-humps': ['trace-round'],
  'trace-slants': ['trace-humps'],
  'trace-tails': ['trace-slants'],
  'trace-curves': ['trace-tails'],
};
