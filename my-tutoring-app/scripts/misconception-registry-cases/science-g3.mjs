// Fictional evidence for the Grade 3 science registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'SCIENCE';
export const grade = '3';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['SCI001-01-a', 'force.motion-needs-forward-force', ev('Decide if the forces on the object are balanced or unbalanced.',
    [['A car goes along a straight road at a steady 60', 'balanced', 'unbalanced, it is moving'],
     ['A plane flies level at a steady speed', 'balanced', 'unbalanced, the push forward is bigger'],
     ['A puck slides in a straight line at a steady speed', 'balanced', 'unbalanced, something must still push it']])],
  ['SCI001-05-a', 'magnet.all-metals', ev('Sort each object as magnetic or not magnetic.',
    [['Aluminum foil', 'not magnetic', 'magnetic'], ['Copper penny', 'not magnetic', 'magnetic'], ['Brass key', 'not magnetic', 'magnetic, it is metal']])],
  ['SCI003-01-c', 'chain.arrow-points-to-food', ev('Draw the arrow that shows which way energy moves.',
    [['Rabbit and fox', 'rabbit to fox', 'fox to rabbit'], ['Mouse and snake', 'mouse to snake', 'snake to mouse'], ['Flower and bee', 'flower to bee', 'bee to flower']])],
  ['SCI003-04-c', 'adapt.body-changes-on-need', ev('Predict what happens to the animals and say why.',
    [['Green beetles live on brown bark and birds eat the ones they see', 'more brown beetles are left over time', 'each green beetle turns itself brown to hide'],
     ['Short-furred foxes are moved to the snow', 'the ones with more fur survive best', 'each fox grows a thick coat because it needs one'],
     ['The seeds on an island become harder', 'birds with stronger beaks survive best', 'each bird makes its own beak bigger']])],
  ['SCI004-02-a', 'season.summer-is-closer', ev('Use the model to show why the season changes.',
    [['Make it summer in the north', 'tilt the north toward the sun', 'moved the Earth closer to the sun'],
     ['Make it winter in the north', 'tilt the north away from the sun', 'moved the Earth farther from the sun'],
     ['Why is summer hot?', 'the sunlight is more direct', 'the Earth is nearest to the sun']])],
  ['SCI005-04-a', 'test.change-many-at-once', ev('Plan a test to find out if ramp height changes how far the car goes.',
    [['What will you change in the second run?', 'only the ramp height', 'the height, the car and the floor'],
     ['What will you keep the same?', 'the car and the floor', 'nothing, changing more tells me more'],
     ['Plan a test of which material is strongest', 'change only the material', 'change the material, the size and the weight']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  // A consistent wrong rule that is not offered (weight decides what is magnetic).
  ['SCI001-05-a', null, ev('Sort each object as magnetic or not magnetic.',
    [['Brick', 'not magnetic', 'magnetic, because it is heavy'], ['Steel pin', 'magnetic', 'not magnetic, because it is light'],
     ['Big wooden log', 'not magnetic', 'magnetic, because it is heavy']])],
  ['SCI002-01-b', null, ev('Put the next stage of the butterfly in the line.',
    [['Egg, then', 'caterpillar', 'adult butterfly laying eggs'], ['Caterpillar, then', 'chrysalis', 'egg'], ['Chrysalis, then', 'adult butterfly', 'caterpillar']])],
];
