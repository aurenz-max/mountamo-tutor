/** The Language Arts subskills with long generated ids, named once for the link tables. Kindergarten, live 2026-12-26. */
export const LA = {
  /** Recognize if two spoken words rhyme (e.g., "Do 'cat' and 'hat' rhyme?") */
  rhymeYesNo: 'LANGUAGE_ARTS-U1759890612122-ura6j995z-1759890862269-wi7duwcds-1759891079384-1c0fmvdz0',
  /** Identify the rhyming word from a spoken set of three (e.g., "Which word rhymes with 'cat': */
  rhymeOfThree: 'LANGUAGE_ARTS-U1759890612122-ura6j995z-1759890862269-wi7duwcds-1759891391758-d81wh1iyj',
  /** Blend two or three spoken syllables to form a word (e.g., "What word is 'cow'...'boy'?") */
  joinSyllables: 'LANGUAGE_ARTS-U1759890612122-ura6j995z-1759892796584-kahj6kjfp-1759892949714-mjs5r6soc',
  /** Segment a spoken two or three-syllable word into its parts (e.g., "How many parts in 'butt */
  countSyllables: 'LANGUAGE_ARTS-U1759890612122-ura6j995z-1759892796584-kahj6kjfp-1759893001368-0fkezo1j7',
  /** Blend onset and rime (/c/ + /at/ -> cat) */
  joinOnsetRime: 'LANGUAGE_ARTS-U1759890612122-ura6j995z-1759893531512-mruutzaat-1759893580666-q4j0gp4z1',
  /** Identify the beginning sound in a word (/c/ in cat) */
  firstSound: 'LANGUAGE_ARTS-U1759890612122-ura6j995z-1759893648419-uaxot7g1e-1759893773042-dsvn8cf78',
  /** Identify the medial sound in a word (/a/ in cat) */
  middleSound: 'LANGUAGE_ARTS-U1759890612122-ura6j995z-1759893648419-uaxot7g1e-1759893982742-qjrqi2rzn',
  /** Identify the ending sound in a word (/t/ in cat) */
  lastSound: 'LANGUAGE_ARTS-U1759890612122-ura6j995z-1759893648419-uaxot7g1e-1759893962696-r8o64k057',
  /** Blend three phonemes into a CVC word (/d/ /o/ /g/ -> dog). */
  joinSounds: 'LANGUAGE_ARTS-U1759890612122-ura6j995z-1759894056254-8j978mv9m-1759894166754-vpuuyo6oo',
  /** Segment a CVC word into three phonemes (dog -> /d/ /o/ /g/). */
  splitSounds: 'LANGUAGE_ARTS-U1759890612122-ura6j995z-1759894056254-8j978mv9m-1759894202976-bjxozxpf2',
  /** Delete a phoneme from a word. */
  takeSoundAway: 'LANGUAGE_ARTS-U1759890612122-ura6j995z-1759894251607-206ii0872-1759894315151-dxcrrc3re',
  /** Read CVC Words in Decodable Phrases & Sentences Focus: To transition the student from deco */
  readSentence: 'LANGUAGE_ARTS-U1760822592346-2hk0tywwd-1760824244843-pxqtvibjx-1760824451950-wyqvgah7n',
} as const;

/** Reading and building a three-letter word, by its short vowel. */
export const READ_VOWEL: Readonly<Record<string, string>> = {
  a: 'LANGUAGE_ARTS-U1760822592346-2hk0tywwd-1760822839482-19crw91ok-1760823003565-cd4fvgbub',
  e: 'LANGUAGE_ARTS-U1760822592346-2hk0tywwd-1760822839482-19crw91ok-1760823236853-3r5jzhwge',
  i: 'LANGUAGE_ARTS-U1760822592346-2hk0tywwd-1760822839482-19crw91ok-1760823626266-e42ywekcw',
  o: 'LANGUAGE_ARTS-U1760822592346-2hk0tywwd-1760822839482-19crw91ok-1760823888146-yw9p4scyi',
  u: 'LANGUAGE_ARTS-U1760822592346-2hk0tywwd-1760822839482-19crw91ok-1760823938634-a5k7iz5hs',
};
export const BUILD_VOWEL: Readonly<Record<string, string>> = {
  a: 'LANGUAGE_ARTS-U1760822592346-2hk0tywwd-1760823322284-unz76uio0-1760823512648-v409wkeud',
  e: 'LANGUAGE_ARTS-U1760822592346-2hk0tywwd-1760823322284-unz76uio0-1760824038874-zmdv6z9zk',
  i: 'LANGUAGE_ARTS-U1760822592346-2hk0tywwd-1760823322284-unz76uio0-1760823729451-bbdsv1vew',
  o: 'LANGUAGE_ARTS-U1760822592346-2hk0tywwd-1760823322284-unz76uio0-1760824110585-svywqtmer',
  u: 'LANGUAGE_ARTS-U1760822592346-2hk0tywwd-1760823322284-unz76uio0-1760824164207-ev93fnk9j',
};

/** Letter recognition, letter sounds and letter formation: one subskill for each group of new letters (`literacy/letterGroups.ts`). */
export const LETTER_GROUP = {
  name: [
    'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1759981508842-oqxxd334r-1760799101964-1722qk9rw',
    'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1759981508842-oqxxd334r-1759981601103-mom86mx2s',
    'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1759981508842-oqxxd334r-1759981636116-uef9lnfjv',
    'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1759981508842-oqxxd334r-1759981695758-qaft5lhrx',
  ],
  sound: [
    'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1760799187620-rng2mqi5w-1760799526213-qiw0u6nh9',
    'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1760799187620-rng2mqi5w-1760800254700-4p435buil',
    'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1760799187620-rng2mqi5w-1760800328901-57eoonn7e',
    'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1760799187620-rng2mqi5w-1760800444663-9kwcg9gy1',
  ],
  trace: [
    'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1760800643043-wbpkouvg5-1760800702280-4ydx8kdjo',
    'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1760800643043-wbpkouvg5-1760800722776-oukhhpfgf',
    'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1760800643043-wbpkouvg5-1760800754456-0gn2dt6jx',
    'LANGUAGE_ARTS-U1759978911500-uis7sy0k2-1760800643043-wbpkouvg5-1760800776650-y2fm5tl6a',
  ],
} as const;
