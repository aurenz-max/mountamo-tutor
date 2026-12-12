// Fictional evidence for the Grade 1 language arts registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'LANGUAGE_ARTS';
export const grade = '1';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['LA001-01-b', 'decode.final-e-ignored', ev('Read the word aloud.',
    [['kite', 'kite', 'said "kit"'], ['hope', 'hope', 'said "hop"'], ['cute', 'cute', 'said "cut"']])],
  ['LA001-04-b', 'suffix.added-without-change', ev('Add the ending to the base word and spell the new word.',
    [['sit + ing', 'sitting', 'siting'], ['hug + ed', 'hugged', 'huged'], ['ride + ing', 'riding', 'rideing']])],
  ['LA003-06-a', 'theme.plot-is-message', ev('Choose the lesson of the story.',
    [['The Ant and the Grasshopper', 'Get ready before you need to.', 'The ant stored food all summer.'],
     ['The Lion and the Mouse', 'Small friends can be a big help.', 'The mouse chewed the net.'],
     ['The Boy Who Cried Wolf', 'People stop believing someone who lies.', 'The wolf came to the field.']])],
  ['LA004-11-a', 'endmark.question-word-needed', ev('Choose the end mark for the sentence.',
    [['Is it time for lunch', '?', '.'], ['Did the bus come', '?', '.'], ['Are you my friend', '?', '.'],
     ['Where is my hat', '?', '? (correct)']])],
  ['LA005-04-a', 'wordrel.met-together-is-match', ev('Put each word with the group it belongs to.',
    [['bone (groups: animals, food, things from a body)', 'things from a body', 'animals, "because the dog has it"'],
     ['sock (groups: clothes, body parts)', 'clothes', 'body parts, "it goes on your foot"'],
     ['nest (groups: homes, animals)', 'homes', 'animals, "the bird sits in it"']])],
  ['LA006-07-b', 'spell.r-vowel-left-out', ev('Drag letters to spell the word you hear.',
    [['farm', 'farm', 'frm'], ['girl', 'girl', 'grl'], ['fork', 'fork', 'frk']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  ['LA001-01-b', null, ev('Read the word aloud.',
    [['kite', 'kite', 'said "bike"'], ['hope', 'hope', 'said "home"'], ['cute', 'cute', 'said "tune"']])],
  ['LA004-12-a', null, ev('Tap each letter that should be a capital.',
    [['we saw ben at the lake.', 'We, Ben', 'We, beN'], ['my cat is in paris.', 'My, Paris', 'My, pariS'], ['she met ana.', 'She, Ana', 'She, anA']])],
];
