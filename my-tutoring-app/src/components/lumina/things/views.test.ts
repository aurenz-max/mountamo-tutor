import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import index from '../../../../../backend/assets/pictures-drawn/index.json';
import list from './views.json';
import { partLine, viewedThing, viewedThingIn } from './views';

describe('the things with three views', () => {
  it('have every view the library has drawn, made from the drawing as it is now', () => {
    const drawn = index.pictures.filter(p => 'says' in p);
    expect(Object.keys(list)).toEqual(drawn.map(p => p.id.replace(/-drawing$/, '')));
    for (const p of drawn) {
      const { views } = viewedThing(p.id.replace(/-drawing$/, ''))!, forms = p.forms as unknown as Record<string, { file: string }>;
      for (const [way, form] of [['whole', 'drawing'], ['parts', 'parts'], ['inside', 'inside']] as const) {
        const v = views[way];
        if (!forms[form]) { expect(v).toBeUndefined(); continue; }
        expect(`${(v as unknown as { from: string }).from}.svg`, `${p.id} changed: run node scripts/drawing-views.mjs`).toBe(forms[form].file);
        expect(existsSync(join(process.cwd(), 'public/views', v!.file)), v!.file).toBe(true);
        expect(v!.says.trim()).not.toBe('');
        // Every name points into the picture, and the first view gives no names away.
        expect(v!.labels.length > 0).toBe(way !== 'whole');
        for (const l of v!.labels) for (const at of [l.x, l.y]) { expect(at, l.name).toBeGreaterThan(2); expect(at, l.name).toBeLessThan(98); }
      }
    }
  });

  it('give every part a shape to touch and one short sentence to hear, for a child who cannot read', () => {
    for (const [id, thing] of Object.entries(list)) {
      const touch = JSON.parse(readFileSync(join(process.cwd(), 'public/views', `${id}.json`), 'utf8')) as { views: Record<string, { file: string; labels: { name: string; area?: string }[] }> };
      for (const [way, v] of Object.entries(thing.views)) {
        expect(touch.views[way].file, `${id}: run node scripts/drawing-views.mjs`).toBe(v.file);
        for (const l of touch.views[way].labels) expect(l.area, `${id} ${way}: "${l.name}" cannot be seen, so it cannot be tapped`).toMatch(/^M[-\d. LMZ]+Z$/);
        for (const l of v.labels as { name: string; tells?: string }[]) {
          expect(l.name.split(' ').length, l.name).toBeLessThan(4);
          expect(l.tells, `${id}: "${l.name}" needs \`tells\` in its model.mjs`).toMatch(/^[A-Z].+\.$/);
          expect(l.tells!.split(' ').length, l.tells).toBeLessThan(11);
        }
      }
    }
    expect(partLine('excavator', 'Bucket')).toBe('Bucket. It scoops up the dirt.');
    expect(partLine('excavator', 'Say something else')).toBeNull();
    expect(partLine('nothing', 'Bucket')).toBeNull();
    // An apple's stem is one thing outside and another inside: the view the child sees decides.
    expect(partLine('apple', 'Stem', 'parts')).not.toBe(partLine('apple', 'Stem', 'inside'));
  });

  it('are found only when a topic is about one of them', () => {
    expect(viewedThingIn('How an excavator digs')).toBe('excavator');
    expect(viewedThingIn('How do Diggers work?')).toBe('excavator');
    expect(viewedThingIn('How digger wasps build a nest')).toBeUndefined();
    expect(viewedThingIn('How a fire truck sprays water')).toBe('fire-truck');
    expect(viewedThingIn('How plants drink water')).toBe('seedling');
    expect(viewedThingIn('How a flashlight works')).toBe('flashlight');
    expect(viewedThingIn('How a power plant makes electricity')).toBeUndefined();
    expect(viewedThingIn('How glaciers move')).toBeUndefined();
    expect(viewedThing('constructor')).toBeNull();
    // Everyday words often mean something else as well.
    for (const [topic, id] of [
      ['How a pencil makes a mark', 'pencil'], ['How the Moon changes shape', 'moon'], ['How a lock opens with a key', 'lock'],
      ['How birds build a nest', 'nest'], ['How spider webs catch flies', 'web'], ['Food webs in a pond', undefined],
      ['Baking a cake', 'cake'], ['Pizza fractions', undefined], ['Making pizza', 'pizza'],
      ['What animals can do', undefined], ['How canned food stays good', 'can'], ['Rocks and minerals', 'rock'], ['Reading a book', undefined],
      ['The water cycle', undefined], ['Ring a bell', 'bell'], ['Sorting letters into sound boxes', undefined], ['A planet with the most moons', undefined], ['How to top a number line', undefined], ['Faces, edges and vertices', 'cube'],
      ['How volcanoes erupt', 'volcano'], ['How a light bulb works', 'light-bulb'], ['Layers of the Earth', 'earth'], ['How dams make electricity', 'dam'], ['How a bridge stays up', 'bridge'],
    ] as const) expect(viewedThingIn(topic), topic).toBe(id);
  });

  it('are told apart when one name holds another', () => {
    const about: Record<string, string | undefined> = {
      'How dump trucks work': 'dump-truck', 'How does an airplane fly?': 'jet', 'How a freight train works': 'freight-train', 'How do trains work?': 'locomotive',
      'How a rocket ship gets to space': 'rocket', 'How do buses work?': 'school-bus', 'Inside a car': 'car', 'How an alarm clock works': 'clock', 'How a bicycle works': 'bike',
      'How a steam train works': 'steam-train', 'How do steam locomotives work?': 'steam-train', 'How a submarine dives': 'submarine', 'How a wind turbine works': 'wind-turbine', 'How a motorcycle works': 'motorcycle', 'How a race car goes so fast': 'race-car', 'Inside a semi truck': 'semi-truck', 'How radio waves travel': undefined,
      'How excavators and dump trucks work': undefined, 'How to read a clock': undefined, 'How to train a dog': undefined, 'How an inclined plane helps': undefined, 'How cable cars climb': undefined, 'How computer programs work': undefined, 'How a tow truck works': undefined,
    };
    for (const [topic, id] of Object.entries(about)) expect(viewedThingIn(topic), topic).toBe(id);
  });

  it('are the living thing, not another thing with its name', () => {
    const about: Record<string, string | undefined> = {
      'What can an elephant trunk do?': 'elephant', 'How do bats fly in the dark?': 'bat', 'Life of a honeybee': 'bee', 'How your ears hear sounds': 'ear', 'Why do we have teeth?': 'tooth', 'How trees drink': 'tree', 'Why leaves change color': 'leaf', 'How do birds fly?': 'bird',
      'Inside an egg': 'egg', 'How your hand moves': 'hand', 'How does a cactus store water?': 'cactus', 'What is inside a bone?': 'bone', 'How do fish breathe?': 'fish', 'How a caterpillar eats': 'caterpillar', 'How your feet hold you up': 'foot',
      'How your heart pumps blood': 'heart-organ', 'Why does the heart beat?': 'heart-organ', 'How your eyes see': 'eyeball', 'Bones in your body': 'skeleton', 'The human skeleton': 'skeleton', 'How the brain works': 'brain', 'How your lungs work': 'lungs', 'How you breathe': 'lungs', 'How an owl uses its eyes': 'owl', 'The skeleton of a bird': 'bird',
      'Learn a poem by heart': undefined, 'The heart of the story': undefined, 'Draw a heart shape': undefined, 'The eye of a hurricane': undefined, 'Brain teasers for kids': undefined, 'Making eye contact': undefined,
      'How to hit with a baseball bat': undefined, 'Clock hands and what they tell': undefined, 'Teddy bears through history': undefined, 'How spider webs catch flies': 'web', 'How a computer mouse works': undefined, 'Finding a bug in your code': undefined,
      'Measuring in feet and inches': undefined, 'Area in square feet': undefined, 'Legs of a right triangle': undefined, 'Make a family tree': undefined, 'Why the sun rose late': undefined, 'How gear teeth fit': undefined, 'Seal the envelope': undefined, 'The three little pigs': undefined,
      'How polar bears stay warm': undefined, 'How sea turtles swim': undefined, 'Cats and dogs': undefined, 'How seahorses swim': undefined, 'Lemonade stand math': undefined, 'Spelling bee words': undefined,
    };
    for (const [topic, id] of Object.entries(about)) expect(viewedThingIn(topic), topic).toBe(id);
  });
});
