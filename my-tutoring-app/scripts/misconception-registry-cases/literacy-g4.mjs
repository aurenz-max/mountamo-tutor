// Fictional evidence for the Grade 4 language arts registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'LANGUAGE_ARTS';
export const grade = '4';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['LA001-03-a', 'pov.any-i-means-first-person', ev('Is the passage first person or third person?',
    [['Ravi dropped the map. "I think we are lost," he said.', 'third person', 'first person'],
     ['Nora opened the hatch. "I can fix it," she told the crew.', 'third person', 'first person'],
     ['The twins ran home. They shut the door and hid.', 'third person', 'third person (correct)'],
     ['Grandpa laughed. "I never liked that hat," he said.', 'third person', 'first person']])],
  ['LA002-01-a', 'mainidea.topic-word', ev('Type the main idea of the passage in your own words.',
    [['Passage on how cactuses store water to live through dry months', 'Cactuses have parts that let them live with little water.', 'cactuses'],
     ['Passage on how recycling saves energy', 'Recycling uses less energy than making new things.', 'recycling'],
     ['Passage on how Harriet Tubman led people to freedom', 'Harriet Tubman risked her life to lead people to freedom.', 'Harriet Tubman']])],
  ['LA002-03-a', 'account.facts-mean-firsthand', ev('Is the text a firsthand or a secondhand account?',
    [['Encyclopedia entry: "The fire of 1871 burned 17,000 buildings."', 'secondhand', 'firsthand, "it has the year and the number"'],
     ['Letter: "I could feel the heat as we ran down our street."', 'firsthand', 'secondhand, "there are no facts in it"'],
     ['Textbook: "In 1906 an earthquake struck at 5:12 a.m."', 'secondhand', 'firsthand, "it gives the exact time"']])],
  ['LA005-01-b', 'relative.where-for-any-noun', ev('Choose where, when or why to complete the sentence.',
    [['I remember the summer ___ we moved.', 'when', 'where'], ['That is the reason ___ she called.', 'why', 'where'],
     ['This is the park ___ we met.', 'where', 'where (correct)'], ['It was a time ___ nobody had phones.', 'when', 'where']])],
  ['LA005-06-b', 'homophone.apostrophe-shows-owner', ev("Choose there, their or they're.",
    [['The kids lost ___ kite.', 'their', "they're"], ['My cousins sold ___ boat.', 'their', "they're"], ['I think ___ late again.', "they're", 'their'],
     ['Put the box over ___.', 'there', 'there (correct)']])],
  ['LA006-03-a', 'simile.every-comparison', ev('Is the expression a simile or a metaphor?',
    [['The lake was a mirror.', 'metaphor', 'simile, "it compares the lake to a mirror"'], ['Her voice is velvet.', 'metaphor', 'simile, "it compares two things"'],
     ['The old car was a turtle.', 'metaphor', 'simile, "it compares the car to a turtle"'], ['He is as tall as a tree.', 'simile', 'simile (correct)']])],
  // First written as a no-entry case; the probe then described a real rule, so the entry was added.
  ['LA005-05-a', 'prep.preposition-only', ev('Mark the prepositional phrase in the sentence.',
    [['The cat slept behind the couch.', 'behind the couch', 'behind'], ['We swam across the lake.', 'across the lake', 'across'], ['She hid inside the tent.', 'inside the tent', 'inside']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  ['LA005-01-b', null, ev('Choose where, when or why to complete the sentence.',
    [['This is the park ___ we met.', 'where', 'why'], ['That is the town ___ I was born.', 'where', 'why'], ['I know a shop ___ they fix bikes.', 'where', 'why']])],
  ['LA005-05-a', null, ev('Mark the prepositional phrase in the sentence.',
    [['The cat slept behind the couch.', 'behind the couch', 'The cat'], ['We swam across the lake.', 'across the lake', 'We'], ['She hid inside the tent.', 'inside the tent', 'She']])],
];
