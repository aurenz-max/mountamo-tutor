// Fictional evidence for the Grade 1 science registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'SCIENCE';
export const grade = '1';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['SCI001-06-d', 'shadow.toward-light', ev('Choose where the shadow of the block will fall.',
    [['The lamp is on the left of the block', 'right side', 'left side'], ['The lamp is on the right of the block', 'left side', 'right side'],
     ['The lamp is in front of the block', 'behind the block', 'in front of the block']])],
  ['SCI001-06-c', 'shadow.nearer-light-smaller', ev('Predict how the shadow changes when the object moves.',
    [['The ball moves closer to the lamp', 'bigger', 'smaller'], ['The cup moves farther from the lamp', 'smaller', 'bigger'],
     ['The block moves very close to the lamp', 'bigger', 'smaller']])],
  ['SCI002-10-c', 'classify.by-where-or-how-it-moves', ev('Read the features of the animal and choose its group.',
    [['Whale: lives in the sea, breathes air, feeds its young milk', 'mammal', 'fish'],
     ['Bat: has fur, feeds its young milk, flies at night', 'mammal', 'bird'],
     ['Seal: has fur, feeds its young milk, swims', 'mammal', 'fish']])],
  ['SCI002-09-b', 'plant.food-from-soil', ev('Sort each card into what it gives the plant.',
    [['Sunshine', 'light for making food', 'keeps the plant warm'], ['Which part of the plant makes its food?', 'leaves', 'roots, they eat the soil'],
     ['Healthy soil', 'nutrients', 'the food the plant eats']])],
  ['SCI003-03-c', 'moon.starts-over-after-full', ev('Put the next moon picture in the line.',
    [['New, crescent, quarter, gibbous, full, then', 'gibbous getting thinner', 'new moon'],
     ['Quarter, gibbous, full, then', 'gibbous getting thinner', 'new moon'],
     ['Full moon tonight. A few nights later', 'gibbous getting thinner', 'new moon, then a thin crescent growing']])],
  ['SCI005-01-a', 'lever.heavier-side-always-down', ev('Predict which side of the seesaw goes down.',
    [['Heavy box on the left, small child on the right, pivot close to the box', 'child side', 'box side'],
     ['Bag of rocks and a teddy bear, pivot almost under the rocks', 'teddy side', 'rocks side'],
     ['The pivot moves from the middle to near the heavy box. What changes?', 'the box gets easier to lift', 'nothing, the box is still heavier']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  ['SCI001-06-c', null, ev('Predict how the shadow changes when the object moves.',
    [['The ball moves closer to the lamp', 'bigger', 'turns into a square'], ['The cup moves farther from the lamp', 'smaller', 'turns blue'],
     ['The block moves very close to the lamp', 'bigger', 'moves to the ceiling']])],
  // A consistent wrong rule that is not offered (body size decides the group).
  ['SCI002-10-c', null, ev('Read the features of the animal and choose its group.',
    [['Hawk: has feathers and a beak, a big animal', 'bird', 'mammal, because it is big'],
     ['Lizard: has dry scales, a tiny animal', 'reptile', 'insect, because it is tiny'],
     ['Mouse: has fur, feeds its young milk, a tiny animal', 'mammal', 'insect, because it is tiny']])],
];
