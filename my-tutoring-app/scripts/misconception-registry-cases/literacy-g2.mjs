// Fictional evidence for the Grade 2 language arts registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'LANGUAGE_ARTS';
export const grade = '2';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['LA001-01-a', 'spell.silent-e-for-every-long-vowel', ev('Drag letters to spell the word you hear.',
    [['train', 'train', 'trane'], ['soap', 'soap', 'sope'], ['sleep', 'sleep', 'slepe']])],
  ['LA004-01-b', 'plural.irregular-plus-s', ev('Type the plural noun that completes the sentence.',
    [['I brushed all my ___ (tooth)', 'teeth', 'teeths'], ['Three ___ swam by (goose)', 'geese', 'geeses'], ['The ___ are talking (man)', 'men', 'mens']])],
  ['LA004-03-a', 'adverb.ends-in-ly', ev('Is the underlined word an adjective or an adverb?',
    [['The runner jumped HIGH.', 'adverb', 'adjective'], ['She has a SILLY hat.', 'adjective', 'adverb'],
     ['We worked HARD.', 'adverb', 'adjective'], ['He is a FRIENDLY man.', 'adjective', 'adverb']])],
  ['LA005-02-b', 'prefix.any-means-not', ev('Choose what the word means.',
    [['rebuild', 'build again', 'not build'], ['prepay', 'pay before', 'not pay'], ['refill', 'fill again', 'not fill'], ['unkind', 'not kind', 'not kind (correct)']])],
  ['LA006-04-c', 'plot.climax-is-ending', ev('Drag the event card that is the climax to the top of the plot diagram.',
    [['A girl climbs a cliff in a storm to reach her lost dog', 'She grabs the dog as the rock slips', 'They eat supper at home'],
     ['Two teams race homemade boats', 'The boats are side by side and one starts to sink', 'Everyone walks back to school'],
     ['A boy faces the giant', 'He stands up to the giant at the gate', 'The village has a party the next day']])],
  ['LA007-04-b', 'compare.fact-stays-where-read', ev('Sort each fact: only Text A, only Text B, or both.',
    [['Owls hunt at night (stated in A and in B)', 'both', 'only Text A'], ['Owls have soft feathers (stated in A and in B)', 'both', 'only Text B'],
     ['Owls eat mice (stated in A and in B)', 'both', 'only Text A']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  ['LA004-01-b', null, ev('Type the plural noun that completes the sentence.',
    [['I brushed all my ___ (tooth)', 'teeth', 'tooth'], ['Three ___ swam by (goose)', 'geese', 'goose'], ['The ___ are talking (man)', 'men', 'man']])],
  ['LA004-04-b', null, ev('Type the contraction.',
    [['do + not', "don't", 'dont'], ['is + not', "isn't", 'isnt'], ['we + have', "we've", 'weve']])],
];
