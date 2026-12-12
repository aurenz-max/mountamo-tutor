// Fictional evidence for the Grade 3 language arts registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'LANGUAGE_ARTS';
export const grade = '3';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['LA002-01-a', 'mainidea.first-sentence', ev('Choose the sentence that gives the main idea of the paragraph.',
    [['Paragraph on why bees matter (opens "Have you ever been stung by a bee?")', 'Bees help plants make fruit.', '"Have you ever been stung by a bee?" (sentence 1)'],
     ['Paragraph on how bridges carry weight (opens "One foggy day a truck drove onto a bridge.")', 'The shape of a bridge spreads the weight.', '"One foggy day a truck drove onto a bridge." (sentence 1)'],
     ['Paragraph on sleep (opens "My uncle snores.")', 'Sleep helps the body repair itself.', '"My uncle snores." (sentence 1)']])],
  ['LA002-04-b', 'feature.index-glossary-swapped', ev('Choose the part of the book to open.',
    [['You want to know what "pupa" means', 'glossary', 'index'], ['You want the pages that mention wasps', 'index', 'glossary'], ['You want to know what "nectar" means', 'glossary', 'index']])],
  ['LA005-02-c', 'agree.s-on-verb-means-many', ev('Choose the verb that matches the subject.',
    [['The cats ___ (sleep / sleeps)', 'sleep', 'sleeps'], ['My brother ___ (play / plays)', 'plays', 'play'], ['The trees ___ (grow / grows)', 'grow', 'grows']])],
  ['LA005-03-a', 'degree.more-with-er', ev('Type the form that completes the comparison.',
    [['This box is ___ than that one. (heavy)', 'heavier', 'more heavier'], ['My kite flew ___ than yours. (high)', 'higher', 'more higher'], ['That was the ___ day of all. (cold)', 'coldest', 'most coldest']])],
  ['LA005-05-c', 'apostrophe.irregular-plural-after-s', ev('Type the possessive.',
    [['the coats of the men', "the men's coats", "the mens' coats"], ['the toys of the children', "the children's toys", "the childrens' toys"],
     ['the tails of the mice', "the mice's tails", "the mices' tails"], ['the bowls of the dogs', "the dogs' bowls", "the dogs' bowls (correct)"]])],
  ['LA006-01-b', 'context.contrast-read-as-same', ev('Choose the meaning of the word in capitals.',
    [['The old rope was FRAYED, unlike the neat new one.', 'worn and ragged', 'neat and new'], ['Ana was TALKATIVE, but her brother was silent.', 'speaks a lot', 'silent'],
     ['The path was STEEP, not flat like the road.', 'rising sharply', 'flat']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  ['LA005-03-a', null, ev('Type the form that completes the comparison.',
    [['This box is ___ than that one. (heavy)', 'heavier', 'heavy'], ['My kite flew ___ than yours. (high)', 'higher', 'high'], ['That was the ___ day of all. (cold)', 'coldest', 'cold']])],
  ['LA006-02-a', null, ev('Choose what the word means.',
    [['unpack', 'take out of a bag', 'pack again'], ['dislike', 'not like', 'like again'], ['unfair', 'not fair', 'fair again']])],
];
