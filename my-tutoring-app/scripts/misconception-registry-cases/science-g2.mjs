// Fictional evidence for the Grade 2 science registry entries. Expected ids are fixed here, before any model call.
import { ev } from './ev.mjs';

export const subject = 'SCIENCE';
export const grade = '2';
// [subskill, expected id | null (no id may be stored), evidence]
export const CASES = [
  ['SCI001-01-a', 'matter.solid-means-hard', ev('Sort each item as a solid, a liquid or a gas.',
    [['Cotton ball', 'solid', 'not a solid, it is soft'], ['Rubber band', 'solid', 'not a solid, it bends'], ['Scarf', 'solid', 'not a solid, it is floppy']])],
  ['SCI001-04-b', 'change.cooling-undoes-any-heating', ev('Can this change be undone? Choose and say how.',
    [['An egg is cooked in a pan', 'no', 'yes, put it in the fridge'], ['Cake batter is baked', 'no', 'yes, let it get cold and it is batter again'],
     ['A match burns', 'no', 'yes, cool it down']])],
  ['SCI002-02-b', 'pollen.same-as-seed', ev('Say what the animal is doing for the plant.',
    [['A bee goes from flower to flower with yellow dust on its legs', 'moving pollen', 'planting seeds in the next flower'],
     ['A butterfly has pollen on its body', 'moving pollen', 'spreading the seeds to grow new plants'],
     ['Put the bee card in a group: moves pollen or spreads seeds', 'moves pollen', 'spreads seeds']])],
  ['SCI003-01-b', 'land.only-sudden-events-change-it', ev('Say what made the land look this way.',
    [['A deep canyon with a river at the bottom', 'the river, over a very long time', 'one huge earthquake'],
     ['A stream runs over solid rock for thousands of years. The rock', 'is slowly worn down', 'stays the same, water is too soft'],
     ['A wide river valley', 'the river, over a very long time', 'a giant flood in one day']])],
  ['SCI004-02-a', 'build.more-sides-stronger', ev('Predict which frame keeps its shape when it is pushed.',
    [['Triangle or square', 'triangle', 'square'], ['Triangle or pentagon', 'triangle', 'pentagon'],
     ['Triangle, square or hexagon', 'triangle', 'hexagon, it has the most sides']])],
  ['SCI001-02-b', 'material.strongest-is-best', ev('Choose the best material for the job and say why.',
    [['Raincoat: steel, waterproof cloth or paper', 'waterproof cloth', 'steel, because it is the strongest'],
     ['Window: steel, glass or cloth', 'glass', 'steel, because it never breaks'], ['Pillow: wood, stone or foam', 'foam', 'stone, because it is the hardest']])],
  // Wrong answers that fit no entry offered for the subskill: no id may be stored.
  // A consistent wrong rule that is not offered (temperature decides the state).
  ['SCI001-01-a', null, ev('Sort each item as a solid, a liquid or a gas.',
    [['Cold juice from the fridge', 'liquid', 'solid, because it is cold'], ['Hot soup', 'liquid', 'gas, because it is hot'],
     ['A rock that was in the hot sun', 'solid', 'gas, because it is hot']])],
  ['SCI003-02-b', null, ev('Say what kind of water is found at each place on the map.',
    [['Glacier', 'frozen fresh water', 'warm salt water'], ['Ocean', 'liquid salt water', 'frozen water'], ['River', 'liquid water', 'steam']])],
];
