// Fictional evidence for the Grade 5 language arts registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'LANGUAGE_ARTS';
export const grade = '5';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['LA001-01-a', 'theme.topic-is-message', ev('State the theme of the story.',
    [['Two rivals must share one boat to get home', 'Working together can turn rivals into friends.', 'boats'],
     ['A girl hides a broken vase and then owns up', 'Telling the truth brings relief.', 'a vase'],
     ['A runner keeps training after losing', 'Not giving up leads to growth.', 'running']])],
  ['LA005-01-a', 'perfect.past-form-after-have', ev('Type the verb form that completes the sentence.',
    [['They have ___ the whole song. (sing)', 'sung', 'sang'], ['He had ___ to school that day. (go)', 'gone', 'went'],
     ['I have ___ that letter already. (write)', 'written', 'wrote'], ['She has ___ the dog. (walk)', 'walked', 'walked (correct)']])],
  ['LA005-03-a', 'interjection.word-before-exclamation-mark', ev('Tap the interjection in the sentence.',
    [['Oops, I dropped the cake!', 'Oops', 'cake'], ['Hey, that is my seat!', 'Hey', 'seat'], ['Yikes, the bridge is moving!', 'Yikes', 'moving']])],
  ['LA005-05-a', 'comma.after-linking-word', ev('Place the comma in the sentence.',
    [['Although it was late we kept reading.', 'after "late"', 'after "Although"'], ['When the rain stopped we went out.', 'after "stopped"', 'after "When"'],
     ['Since the store was closed we walked home.', 'after "closed"', 'after "Since"']])],
  ['LA002-03-a', 'account.one-must-be-wrong', ev('Explain how the two accounts of the event differ.',
    [['A sailor and a reporter on the same storm', 'The sailor tells how it felt on board; the reporter gives the damage in town.', '"The reporter is right and the sailor is lying, because they do not match."'],
     ['Two articles on the same moon landing', 'One is about the crew; the other is about the engineers.', '"The second one is false, because the first one does not say that."'],
     ['Two accounts of a flood', 'One is about families; the other is about the river.', '"Only one can be true. I pick the first."']])],
  ['LA006-02-a', 'root.familiar-word-meaning', ev('Use the root to say what the word means.',
    [['export (port)', 'to carry goods out of a country', 'to leave a harbor'], ['spectator (spect)', 'a person who watches', 'a person with specks on them'],
     ['audible (aud)', 'able to be heard', 'something odd']])],
  // First written as a no-entry case, wrongly: one style on every title is this rule, whatever the style.
  ['LA005-05-b', 'title.one-style-for-all', ev('Choose how to write the title.',
    [['a song: Blue River', 'quotation marks', 'all capital letters'], ['a book: The Iron Gate', 'italics or underline', 'all capital letters'], ['a poem: First Snow', 'quotation marks', 'all capital letters']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  ['LA005-01-a', null, ev('Type the verb form that completes the sentence.',
    [['They have ___ the whole song. (sing)', 'sung', 'singing'], ['He had ___ to school that day. (go)', 'gone', 'going'], ['I have ___ that letter already. (write)', 'written', 'writing']])],
  ['LA005-05-b', null, ev('Choose how to write the title.',
    [['a song: Blue River', 'quotation marks', 'italics'], ['a book: The Iron Gate', 'italics or underline', 'quotation marks'], ['a poem: First Snow', 'quotation marks', 'italics'], ['a movie: Star Road', 'italics or underline', 'quotation marks']])],
];
