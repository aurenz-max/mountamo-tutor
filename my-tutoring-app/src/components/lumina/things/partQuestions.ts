/**
 * Questions about a thing's parts, answered by touching the part on our drawing of it ("Which part scoops up the dirt?").
 * The drawing's own labels say where each part is, so the key is code's and no model is called.
 *
 * Each ask is written by hand and fits exactly one of the parts it is shown with. A label's own `tells` line is not enough:
 * an excavator's boom and its ram both "lift the arm". Every thing a lesson is likely about has its asks here (2026-12-26);
 * another thing joins by getting its asks here.
 */
import type { PictureView } from '../service/pictures/look';
import { viewedThing, viewedThingIn, type ThingView } from './views';

export type PartView = Exclude<PictureView, 'whole'>;
interface ViewAsks { /** The parts that can be touched, by label name. At most five. */ parts: readonly string[]; /** By answer. `far`: the two wrong parts easiest to rule out. A stuck child may have one greyed out: two, in case the child already touched the other. */ asks: Readonly<Record<string, { ask: string; far: readonly string[] }>> }

const ASKS: Readonly<Record<string, Partial<Record<PartView, ViewAsks>>>> = {
  excavator: {
    parts: {
      parts: ['Cab', 'Boom', 'Arm', 'Bucket', 'Tracks'],
      asks: {
        Bucket: { ask: 'Which part of the excavator scoops up the dirt?', far: ['Cab', 'Tracks'] },
        Tracks: { ask: 'Which part of the excavator rolls it along the ground?', far: ['Boom', 'Arm'] },
        Cab: { ask: 'Which part of the excavator does the driver sit in?', far: ['Bucket', 'Tracks'] },
      },
    },
    inside: {
      parts: ['Engine', 'Pump', 'Hoses', 'Ram'],
      asks: {
        Engine: { ask: 'Look inside the excavator. Which part burns fuel to give it power?', far: ['Ram', 'Hoses'] },
        Pump: { ask: 'Look inside the excavator. Which part pushes the oil out through the hoses?', far: ['Ram', 'Hoses'] },
        Hoses: { ask: 'Look inside the excavator. Which part carries the oil up to the arm?', far: ['Engine', 'Ram'] },
        Ram: { ask: 'Look inside the excavator. Which part gets longer to push the boom up?', far: ['Engine', 'Pump'] },
      },
    },
  },
  // Machines a child loves (2026-12-26: every thing with views a lesson is likely about, not the excavator alone).
  bulldozer: {
    parts: { parts: ['Blade', 'Tracks', 'Cab', 'Ripper', 'Push arms'], asks: {
      Blade: { ask: 'Which part of the bulldozer pushes the dirt along?', far: ['Cab', 'Tracks'] },
      Ripper: { ask: 'Which part of the bulldozer breaks up hard ground at the back?', far: ['Cab', 'Blade'] },
      Tracks: { ask: 'Which part of the bulldozer grips the ground so it does not slip?', far: ['Cab', 'Ripper'] },
    } },
    inside: { parts: ['Engine', 'Gears', 'Oil pump', 'Ram'], asks: {
      Ram: { ask: 'Look inside the bulldozer. Which part gets longer to move the blade?', far: ['Engine', 'Gears'] },
      Engine: { ask: 'Look inside the bulldozer. Which part makes the power?', far: ['Ram', 'Oil pump'] },
    } },
  },
  'dump-truck': {
    parts: { parts: ['Cab', 'Box', 'Tailgate', 'Hoist', 'Wheels'], asks: {
      Box: { ask: 'Which part of the dump truck holds the rocks and dirt?', far: ['Cab', 'Wheels'] },
      Tailgate: { ask: 'Which part of the dump truck swings open to let the rocks out?', far: ['Cab', 'Wheels'] },
      Hoist: { ask: 'Which part of the dump truck pushes the box up to tip it?', far: ['Cab', 'Wheels'] },
    } },
  },
  'fire-truck': {
    parts: { parts: ['Cab', 'Lockers', 'Ladder', 'Turntable', 'Lamps'], asks: {
      Ladder: { ask: 'Which part of the fire truck reaches up very high?', far: ['Cab', 'Lockers'] },
      Lockers: { ask: 'Which part of the fire truck holds the fire tools?', far: ['Ladder', 'Lamps'] },
      Lamps: { ask: 'Which part of the fire truck flashes so everyone moves out of the way?', far: ['Ladder', 'Lockers'] },
    } },
    inside: { parts: ['Engine', 'Pump', 'Water tank', 'Nozzle'], asks: {
      'Water tank': { ask: 'Look inside the fire truck. Which part holds lots of water?', far: ['Engine', 'Nozzle'] },
      Nozzle: { ask: 'Look inside the fire truck. Which part sprays the water on the fire?', far: ['Engine', 'Water tank'] },
    } },
  },
  tractor: {
    parts: { parts: ['Big wheels', 'Small wheels', 'Hood', 'Cab', 'Exhaust pipe'], asks: {
      'Small wheels': { ask: 'Which part of the tractor turns to steer it?', far: ['Hood', 'Exhaust pipe'] },
      'Exhaust pipe': { ask: 'Which part of the tractor lets the engine smoke out?', far: ['Big wheels', 'Small wheels'] },
      Cab: { ask: 'Which part of the tractor does the farmer sit in?', far: ['Big wheels', 'Exhaust pipe'] },
    } },
  },
  'crane-truck': {
    parts: { parts: ['Boom', 'Hook', 'Legs', 'Weight', 'Truck cab'], asks: {
      Hook: { ask: 'Which part of the crane holds the heavy load?', far: ['Legs', 'Truck cab'] },
      Legs: { ask: 'Which part of the crane holds it steady on the ground?', far: ['Hook', 'Boom'] },
      Weight: { ask: 'Which part of the crane stops it tipping over?', far: ['Hook', 'Truck cab'] },
    } },
  },
  'cement-mixer': {
    parts: { parts: ['Cab', 'Water tank', 'Drum', 'Chute', 'Wheels'], asks: {
      Drum: { ask: 'Which part of the cement mixer turns and turns to mix the concrete?', far: ['Cab', 'Wheels'] },
      Chute: { ask: 'Which part of the cement mixer is a slide for the concrete?', far: ['Cab', 'Water tank'] },
    } },
  },
  'wheel-loader': {
    parts: { parts: ['Bucket', 'Arms', 'Cab', 'Wheels'], asks: {
      Bucket: { ask: 'Which part of the loader scoops up stones and dirt?', far: ['Cab', 'Wheels'] },
      Arms: { ask: 'Which part of the loader lifts the bucket up high?', far: ['Cab', 'Wheels'] },
    } },
  },
  backhoe: {
    parts: { parts: ['Front bucket', 'Cab', 'Wheels', 'Stabilizers', 'Back bucket'], asks: {
      'Front bucket': { ask: 'Which part of the backhoe scoops up a big, wide load at the front?', far: ['Cab', 'Wheels'] },
      'Back bucket': { ask: 'Which part of the backhoe digs a deep hole with the long arm?', far: ['Cab', 'Wheels'] },
      Stabilizers: { ask: 'Which part of the backhoe holds it still while it digs?', far: ['Cab', 'Front bucket'] },
    } },
    inside: { parts: ['Engine', 'Oil pump', 'Hoses', 'Ram', 'Axles'], asks: {
      Engine: { ask: 'Look inside the backhoe. Which part burns fuel to give it power?', far: ['Hoses', 'Ram'] },
      Ram: { ask: 'Look inside the backhoe. Which part gets longer to push the arms?', far: ['Engine', 'Axles'] },
      Axles: { ask: 'Look inside the backhoe. Which part turns the wheels?', far: ['Hoses', 'Ram'] },
    } },
  },
  car: {
    parts: { parts: ['Cabin', 'Wheels', 'Lights', 'Mirror'], asks: {
      Mirror: { ask: 'Which part of the car shows what is behind?', far: ['Wheels', 'Cabin'] },
      Lights: { ask: 'Which part of the car shines on the road at night?', far: ['Wheels', 'Cabin'] },
    } },
    inside: { parts: ['Engine', 'Gears', 'Steering wheel', 'Fuel tank'], asks: {
      'Fuel tank': { ask: 'Look inside the car. Which part holds the fuel?', far: ['Gears', 'Steering wheel'] },
      'Steering wheel': { ask: 'Look inside the car. Which part points it left or right?', far: ['Fuel tank', 'Engine'] },
    } },
  },
  bike: {
    parts: { parts: ['Wheels', 'Handlebars', 'Seat', 'Chain', 'Pedals'], asks: {
      Pedals: { ask: 'Which part of the bike do your feet push?', far: ['Seat', 'Handlebars'] },
      Handlebars: { ask: 'Which part of the bike turns the front wheel?', far: ['Seat', 'Pedals'] },
      Chain: { ask: 'Which part of the bike joins the pedals to the back wheel?', far: ['Seat', 'Handlebars'] },
    } },
  },
  helicopter: {
    parts: { parts: ['Rotor', 'Tail rotor', 'Body', 'Skids'], asks: {
      Rotor: { ask: 'Which part of the helicopter spins on top to lift it up?', far: ['Skids', 'Body'] },
      Skids: { ask: 'Which part of the helicopter does it land on?', far: ['Rotor', 'Tail rotor'] },
      'Tail rotor': { ask: 'Which part of the helicopter keeps it pointing straight?', far: ['Skids', 'Body'] },
    } },
  },
  rocket: {
    parts: { parts: ['Nose', 'Windows', 'Fins', 'Flame'], asks: {
      Fins: { ask: 'Which part of the rocket keeps it flying straight?', far: ['Windows', 'Flame'] },
      Windows: { ask: 'Which part of the rocket lets the astronauts see out?', far: ['Fins', 'Flame'] },
      Flame: { ask: 'Which part of the rocket pushes it up into the sky?', far: ['Windows', 'Nose'] },
    } },
  },
  submarine: {
    parts: { parts: ['Tower', 'Periscope', 'Fins', 'Propeller'], asks: {
      Periscope: { ask: 'Which part of the submarine lets the crew look above the water?', far: ['Propeller', 'Fins'] },
      Propeller: { ask: 'Which part of the submarine spins to push it along?', far: ['Tower', 'Periscope'] },
    } },
  },
  'steam-train': {
    parts: { parts: ['Chimney', 'Boiler', 'Cab', 'Coal', 'Wheels'], asks: {
      Chimney: { ask: 'Which part of the steam train lets out the smoke and steam?', far: ['Wheels', 'Coal'] },
      Coal: { ask: 'Which part of the steam train is the fuel for its fire?', far: ['Chimney', 'Wheels'] },
      Cab: { ask: 'Which part of the steam train does the driver stand in?', far: ['Chimney', 'Coal'] },
    } },
  },
  jet: {
    parts: { parts: ['Wings', 'Engine', 'Body', 'Tail', 'Wheels'], asks: {
      Wings: { ask: 'Which part of the plane lifts it into the air?', far: ['Wheels', 'Body'] },
      Body: { ask: 'Which part of the plane do the people sit in?', far: ['Wings', 'Wheels'] },
      Wheels: { ask: 'Which part of the plane folds away when it flies?', far: ['Body', 'Tail'] },
    } },
  },
  // Animals.
  bird: {
    parts: { parts: ['Beak', 'Wing', 'Tail', 'Legs', 'Head'], asks: {
      Beak: { ask: 'Which part of the bird picks up bugs and seeds?', far: ['Tail', 'Wing'] },
      Wing: { ask: 'Which part of the bird flaps to fly?', far: ['Beak', 'Legs'] },
      Tail: { ask: 'Which part of the bird helps it steer?', far: ['Beak', 'Head'] },
    } },
  },
  bee: {
    parts: { parts: ['Feelers', 'Wings', 'Pollen', 'Legs', 'Back part'], asks: {
      Feelers: { ask: 'Which part of the bee smells the flowers?', far: ['Back part', 'Pollen'] },
      'Back part': { ask: 'Which part of the bee has stripes and a sting?', far: ['Feelers', 'Wings'] },
      Pollen: { ask: 'Which part is powder the bee brings home from the flowers?', far: ['Wings', 'Feelers'] },
    } },
  },
  butterfly: {
    parts: { parts: ['Front wing', 'Back wing', 'Feelers', 'Head', 'Body'], asks: {
      Feelers: { ask: 'Which part of the butterfly smells the flowers?', far: ['Front wing', 'Back wing'] },
      'Front wing': { ask: 'Which is the biggest wing of the butterfly?', far: ['Feelers', 'Head'] },
    } },
    inside: { parts: ['Brain', 'Heart', 'Wing muscles', 'Drinking tube'], asks: {
      'Drinking tube': { ask: 'Look inside the butterfly. Which part works like a straw?', far: ['Brain', 'Heart'] },
      'Wing muscles': { ask: 'Look inside the butterfly. Which part pulls to flap the wings?', far: ['Brain', 'Drinking tube'] },
    } },
  },
  frog: {
    parts: { parts: ['Eyes', 'Back leg', 'Webbed feet', 'Front leg', 'Throat'], asks: {
      'Back leg': { ask: 'Which part of the frog pushes off for a big jump?', far: ['Eyes', 'Throat'] },
      Throat: { ask: 'Which part of the frog puffs up when it croaks?', far: ['Back leg', 'Webbed feet'] },
      'Webbed feet': { ask: 'Which part of the frog pushes the water when it swims?', far: ['Eyes', 'Throat'] },
    } },
    inside: { parts: ['Heart', 'Tummy', 'Lungs', 'Tongue'], asks: {
      Tongue: { ask: 'Look inside the frog. Which part flips out to catch bugs?', far: ['Heart', 'Lungs'] },
      Lungs: { ask: 'Look inside the frog. Which part fills up with air?', far: ['Tongue', 'Tummy'] },
    } },
  },
  fish: {
    parts: { parts: ['Tail', 'Top fin', 'Fins', 'Body'], asks: {
      Tail: { ask: 'Which part of the fish pushes it along?', far: ['Body', 'Top fin'] },
      'Top fin': { ask: 'Which part of the fish on its back stops it tipping over?', far: ['Tail', 'Body'] },
    } },
    inside: { parts: ['Gills', 'Air bag', 'Backbone', 'Tummy'], asks: {
      Gills: { ask: 'Look inside the fish. Which part breathes under the water?', far: ['Backbone', 'Tummy'] },
      'Air bag': { ask: 'Look inside the fish. Which part helps it float?', far: ['Backbone', 'Tummy'] },
    } },
  },
  owl: {
    parts: { parts: ['Eyes', 'Beak', 'Wing', 'Claws', 'Head'], asks: {
      Eyes: { ask: 'Which part of the owl sees in the dark?', far: ['Claws', 'Wing'] },
      Claws: { ask: 'Which part of the owl holds on tight?', far: ['Eyes', 'Head'] },
      Head: { ask: 'Which part of the owl turns almost all the way round?', far: ['Claws', 'Wing'] },
    } },
  },
  turtle: {
    parts: { parts: ['Shell', 'Head', 'Neck', 'Legs'], asks: {
      Shell: { ask: 'Which part of the turtle keeps it safe?', far: ['Legs', 'Neck'] },
      Neck: { ask: 'Which part of the turtle stretches out and pulls back in?', far: ['Shell', 'Legs'] },
    } },
  },
  elephant: {
    parts: { parts: ['Ear', 'Trunk', 'Tail', 'Legs', 'Tusk'], asks: {
      Trunk: { ask: 'Which part of the elephant breathes, drinks and picks things up?', far: ['Tail', 'Legs'] },
      Ear: { ask: 'Which part of the elephant flaps to keep it cool?', far: ['Tusk', 'Legs'] },
      Tusk: { ask: 'Which part of the elephant is a very long tooth?', far: ['Ear', 'Tail'] },
    } },
  },
  // Plants.
  tree: {
    parts: { parts: ['Leaves', 'Branches', 'Trunk'], asks: {
      Leaves: { ask: 'Which part of the tree makes food from sunlight?', far: ['Trunk', 'Branches'] },
      Trunk: { ask: 'Which part of the tree is the strong wood it stands on?', far: ['Leaves', 'Branches'] },
    } },
    inside: { parts: ['Water tubes', 'Old wood', 'Roots'], asks: {
      Roots: { ask: 'Look under the tree. Which part drinks water from the soil?', far: ['Old wood', 'Water tubes'] },
      'Water tubes': { ask: 'Look inside the tree. Which part carries water up to the leaves?', far: ['Roots', 'Old wood'] },
    } },
  },
  sunflower: {
    parts: { parts: ['Petals', 'Middle', 'Leaves', 'Stem'], asks: {
      Petals: { ask: 'Which part of the sunflower calls the bees?', far: ['Stem', 'Leaves'] },
      Stem: { ask: 'Which part of the sunflower holds it up, strong and tall?', far: ['Petals', 'Middle'] },
    } },
    inside: { parts: ['Seeds', 'Water tubes', 'Roots'], asks: {
      Seeds: { ask: 'Look inside the sunflower. Which part can you and the birds eat?', far: ['Roots', 'Water tubes'] },
      Roots: { ask: 'Look inside the sunflower. Which part drinks water from the soil?', far: ['Seeds', 'Water tubes'] },
    } },
  },
  apple: {
    inside: { parts: ['Seeds', 'Seed rooms', 'Food tubes', 'Stem'], asks: {
      Seeds: { ask: 'Look inside the apple. Which part can grow into a new apple tree?', far: ['Stem', 'Food tubes'] },
      Stem: { ask: 'Look inside the apple. Which part held it on the tree?', far: ['Seeds', 'Seed rooms'] },
    } },
  },
  // Places and the body.
  volcano: {
    parts: { parts: ['Ash cloud', 'Lava', 'Crater', 'Cone'], asks: {
      Crater: { ask: 'Which part of the volcano is the hole at the top?', far: ['Ash cloud', 'Cone'] },
      Lava: { ask: 'Which part of the volcano is rock so hot that it runs?', far: ['Crater', 'Cone'] },
      'Ash cloud': { ask: 'Which part of the volcano is tiny bits of rock and gas in the sky?', far: ['Cone', 'Crater'] },
    } },
    inside: { parts: ['Lava', 'Pipe', 'Magma', 'Old layers'], asks: {
      Magma: { ask: 'Look inside the volcano. Which part is hot, melted rock under the ground?', far: ['Old layers', 'Pipe'] },
      Pipe: { ask: 'Look inside the volcano. Which part is the way up to the top?', far: ['Old layers', 'Magma'] },
    } },
  },
  lighthouse: {
    parts: { parts: ['Roof', 'Light', 'Balcony', 'Tower', 'Door'], asks: {
      Light: { ask: 'Which part of the lighthouse shines out over the sea?', far: ['Door', 'Tower'] },
      Balcony: { ask: 'Which part of the lighthouse do you stand on to clean the windows?', far: ['Door', 'Roof'] },
    } },
  },
  house: {
    parts: { parts: ['Roof', 'Chimney', 'Windows', 'Door', 'Walls'], asks: {
      Chimney: { ask: 'Which part of the house lets the smoke out?', far: ['Door', 'Walls'] },
      Windows: { ask: 'Which part of the house lets the light in?', far: ['Chimney', 'Roof'] },
      Roof: { ask: 'Which part of the house keeps the rain out from above?', far: ['Door', 'Windows'] },
    } },
  },
};

export interface PartQuestion { thing: string; view: PartView; ask: string; answer: string; far: readonly string[]; parts: readonly string[] }

/** The labels of the parts a question shows, in its order. Empty when the drawing has no such view or lacks one of them. */
export function partSpots(thing: string, view: PartView, parts: readonly string[]): ThingView['labels'] {
  const labels = viewedThing(thing)?.views[view]?.labels ?? [];
  const found = parts.flatMap(name => labels.filter(l => l.name === name).slice(0, 1));
  return found.length === parts.length ? found : [];
}

export const partQuestions = (thing: string): PartQuestion[] =>
  (['parts', 'inside'] as const).flatMap(view => {
    const v = ASKS[thing]?.[view];
    return v && partSpots(thing, view, v.parts).length
      ? Object.entries(v.asks).map(([answer, a]) => ({ thing, view, ...a, answer, parts: v.parts })) : [];
  });

/** Every thing that has part questions. */
export const askableThings = (): string[] => Object.keys(ASKS);

/** The thing a text is about, when it has part questions. */
export const askableThingIn = (text: string): string | undefined => {
  const thing = viewedThingIn(text);
  return thing && Object.hasOwn(ASKS, thing) ? thing : undefined;
};
